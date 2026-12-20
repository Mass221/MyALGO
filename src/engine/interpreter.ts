import type { Expr, LValue, Program, RecordDef, Stmt, SubprogramDef } from './ast';
import { findBuiltin } from './builtins';
import { Environment, type VariableSnapshot } from './environment';
import { AlgoAbortError, AlgoError, AlgoReturnSignal } from './errors';
import { tokenize } from './lexer';
import { parseProgram } from './parser';
import {
  type AlgoValue,
  cloneValue,
  defaultValueForType,
  formatValue,
  isAlgoArray,
  isAlgoRecord,
} from './values';

export interface StepSnapshot {
  line: number;
  callStack: string[];
  variables: VariableSnapshot[];
  stepCount: number;
}

export interface InterpreterOptions {
  onOutput?: (text: string, newline: boolean) => void;
  onInput?: (prompt: string) => Promise<string>;
  onStep?: (snapshot: StepSnapshot) => Promise<void> | void;
  signal?: AbortSignal;
  maxSteps?: number;
}

export class Interpreter {
  private readonly program: Program;
  private readonly opts: InterpreterOptions;
  private readonly records = new Map<string, RecordDef>();
  private readonly subprograms = new Map<string, SubprogramDef>();
  private readonly globalEnv = new Environment('Global');
  private readonly callStack: string[] = [];
  private stepCount = 0;
  private readonly maxSteps: number;

  constructor(program: Program, opts: InterpreterOptions = {}) {
    this.program = program;
    this.opts = opts;
    this.maxSteps = opts.maxSteps ?? 200_000;

    for (const r of program.types) {
      this.records.set(r.name.toLowerCase(), r);
    }
    for (const s of program.subprograms) {
      this.subprograms.set(s.name.toLowerCase(), s);
    }
  }

  async run(): Promise<{ variables: VariableSnapshot[]; steps: number }> {
    this.callStack.push(this.program.name);

    // 1. Evaluate constants
    for (const c of this.program.constants) {
      this.checkAbort();
      const val = await this.evalExpr(c.value, this.globalEnv);
      this.globalEnv.define(c.name, val, true);
    }

    // 2. Declare global variables
    for (const v of this.program.variables) {
      this.checkAbort();
      const evalConstNum = (expr: unknown): number => this.evalStaticNumber(expr as Expr, this.globalEnv);
      for (const name of v.names) {
        const initial = defaultValueForType(v.type, this.records, evalConstNum, v.line);
        this.globalEnv.define(name, initial, false);
      }
    }

    // 3. Execute main body
    await this.execBlock(this.program.body, this.globalEnv);

    return { variables: this.collectVariables(this.globalEnv), steps: this.stepCount };
  }

  private checkAbort(): void {
    if (this.opts.signal?.aborted) {
      throw new AlgoAbortError();
    }
  }

  private collectVariables(env: Environment): VariableSnapshot[] {
    const out: VariableSnapshot[] = [];
    let current: Environment | undefined = env;
    while (current) {
      out.push(...current.snapshot());
      current = current.parent;
    }
    return out;
  }

  private async beforeStep(line: number, env: Environment): Promise<void> {
    this.checkAbort();
    this.stepCount++;
    if (this.stepCount > this.maxSteps) {
      throw new AlgoError(
        'Exécution',
        `Nombre maximal d'instructions atteint (${this.maxSteps}). Boucle infinie possible ?`,
        line
      );
    }
    if (this.opts.onStep) {
      await this.opts.onStep({
        line,
        callStack: [...this.callStack],
        variables: this.collectVariables(env),
        stepCount: this.stepCount,
      });
      this.checkAbort();
    }
  }

  private evalStaticNumber(expr: Expr, env: Environment): number {
    switch (expr.kind) {
      case 'number':
        return expr.value;
      case 'ident': {
        const v = env.get(expr.name, expr.line);
        if (typeof v !== 'number') {
          throw new AlgoError('Exécution', `La constante '${expr.name}' doit être numérique.`, expr.line);
        }
        return v;
      }
      case 'unary':
        if (expr.op === '-') return -this.evalStaticNumber(expr.expr, env);
        if (expr.op === '+') return this.evalStaticNumber(expr.expr, env);
        break;
      case 'binary': {
        const l = this.evalStaticNumber(expr.left, env);
        const r = this.evalStaticNumber(expr.right, env);
        if (expr.op === '+') return l + r;
        if (expr.op === '-') return l - r;
        if (expr.op === '*') return l * r;
        if (expr.op === 'DIV') return Math.trunc(l / r);
        if (expr.op === 'MOD') return l % r;
        break;
      }
    }
    throw new AlgoError('Exécution', 'Borne de tableau non constante ou invalide.', expr.line);
  }

  private async execBlock(stmts: Stmt[], env: Environment): Promise<void> {
    for (const stmt of stmts) {
      await this.execStmt(stmt, env);
    }
  }

  private async execStmt(stmt: Stmt, env: Environment): Promise<void> {
    await this.beforeStep(stmt.line, env);

    switch (stmt.kind) {
      case 'assign': {
        const val = await this.evalExpr(stmt.value, env);
        await this.assignLValue(stmt.target, val, env);
        return;
      }

      case 'write': {
        const parts: string[] = [];
        for (const arg of stmt.args) {
          parts.push(formatValue(await this.evalExpr(arg, env), false));
        }
        this.opts.onOutput?.(parts.join(''), stmt.newline);
        return;
      }

      case 'read': {
        for (const target of stmt.targets) {
          const targetLabel = this.formatLValueLabel(target);
          const raw = this.opts.onInput
            ? await this.opts.onInput(`Saisir ${targetLabel} :`)
            : '';
          this.checkAbort();
          const current = await this.tryGetLValue(target, env);
          const parsed = this.parseInputValue(raw, current);
          await this.assignLValue(target, parsed, env);
        }
        return;
      }

      case 'if': {
        for (const branch of stmt.branches) {
          const cond = await this.evalExpr(branch.cond, env);
          if (this.toBoolean(cond, branch.line)) {
            await this.execBlock(branch.body, env);
            return;
          }
        }
        if (stmt.elseBody.length > 0) {
          await this.execBlock(stmt.elseBody, env);
        }
        return;
      }

      case 'switch': {
        const exprVal = await this.evalExpr(stmt.expr, env);
        for (const c of stmt.cases) {
          for (const vExpr of c.values) {
            const v = await this.evalExpr(vExpr, env);
            if (exprVal === v) {
              await this.execBlock(c.body, env);
              return;
            }
          }
        }
        if (stmt.elseBody.length > 0) {
          await this.execBlock(stmt.elseBody, env);
        }
        return;
      }

      case 'for': {
        const start = this.toNumber(await this.evalExpr(stmt.start, env), stmt.line);
        const end = this.toNumber(await this.evalExpr(stmt.end, env), stmt.line);
        const step = stmt.step
          ? this.toNumber(await this.evalExpr(stmt.step, env), stmt.line)
          : start <= end
            ? 1
            : 1;
        if (step === 0) {
          throw new AlgoError('Exécution', 'Le pas de la boucle Pour ne peut pas être 0.', stmt.line);
        }

        if (!env.getBinding(stmt.varName)) {
          // Allow loop index without pre-declaration for beginner convenience
          env.define(stmt.varName, start, false);
        } else {
          env.set(stmt.varName, start, stmt.line);
        }

        let i = start;
        while (step > 0 ? i <= end : i >= end) {
          this.checkAbort();
          env.set(stmt.varName, i, stmt.line);
          await this.execBlock(stmt.body, env);
          i += step;
        }
        return;
      }

      case 'while': {
        while (this.toBoolean(await this.evalExpr(stmt.cond, env), stmt.line)) {
          this.checkAbort();
          await this.execBlock(stmt.body, env);
        }
        return;
      }

      case 'repeat': {
        do {
          this.checkAbort();
          await this.execBlock(stmt.body, env);
        } while (!this.toBoolean(await this.evalExpr(stmt.cond, env), stmt.line));
        return;
      }

      case 'call': {
        await this.invokeSubprogram(stmt.name, stmt.args, env, stmt.line, false);
        return;
      }

      case 'return': {
        const val = stmt.value ? await this.evalExpr(stmt.value, env) : undefined;
        throw new AlgoReturnSignal(val);
      }
    }
  }

  private parseInputValue(raw: string, existing: AlgoValue | undefined): AlgoValue {
    const trimmed = raw.trim();
    if (typeof existing === 'number') {
      const n = Number(trimmed.replace(',', '.'));
      if (trimmed.length > 0 && !Number.isNaN(n)) return n;
      return 0;
    }
    if (typeof existing === 'boolean') {
      const low = trimmed.toLowerCase();
      return low === 'vrai' || low === 'true' || low === '1' || low === 'oui';
    }
    if (typeof existing === 'string') {
      return raw;
    }
    // Auto-detect when unknown
    if (trimmed.toLowerCase() === 'vrai') return true;
    if (trimmed.toLowerCase() === 'faux') return false;
    const asNum = Number(trimmed.replace(',', '.'));
    if (trimmed.length > 0 && !Number.isNaN(asNum)) return asNum;
    return raw;
  }

  private formatLValueLabel(lv: LValue): string {
    if (lv.kind === 'ident') return lv.name;
    if (lv.kind === 'member') return `${this.formatLValueLabel(lv.target)}.${lv.field}`;
    return `${this.formatLValueLabel(lv.target)}[...]`;
  }

  private async tryGetLValue(lv: LValue, env: Environment): Promise<AlgoValue | undefined> {
    try {
      return await this.getLValue(lv, env);
    } catch {
      return undefined;
    }
  }

  private async getLValue(lv: LValue, env: Environment): Promise<AlgoValue> {
    if (lv.kind === 'ident') return env.get(lv.name, lv.line);
    if (lv.kind === 'member') {
      const rec = await this.getLValue(lv.target, env);
      if (!isAlgoRecord(rec)) {
        throw new AlgoError('Exécution', `La variable n'est pas un enregistrement.`, lv.line);
      }
      const key = lv.field.toLowerCase();
      if (!rec.fields.has(key)) {
        throw new AlgoError('Exécution', `Champ '${lv.field}' inconnu sur '${rec.typeName}'.`, lv.line);
      }
      return rec.fields.get(key)!;
    }
    let current = await this.getLValue(lv.target, env);
    for (const idxExpr of lv.indices) {
      if (!isAlgoArray(current)) {
        throw new AlgoError('Exécution', "Indexation d'une variable qui n'est pas un tableau.", lv.line);
      }
      const idx = Math.trunc(this.toNumber(await this.evalExpr(idxExpr, env), lv.line));
      if (idx < current.low || idx > current.high) {
        throw new AlgoError(
          'Exécution',
          `Indice ${idx} hors bornes [${current.low}..${current.high}].`,
          lv.line
        );
      }
      current = current.data[idx - current.low];
    }
    return current;
  }

  private async assignLValue(lv: LValue, value: AlgoValue, env: Environment): Promise<void> {
    if (lv.kind === 'ident') {
      if (!env.getBinding(lv.name)) {
        throw new AlgoError('Exécution', `Variable '${lv.name}' non déclarée.`, lv.line);
      }
      env.set(lv.name, cloneValue(value), lv.line);
      return;
    }
    if (lv.kind === 'member') {
      const rec = await this.getLValue(lv.target, env);
      if (!isAlgoRecord(rec)) {
        throw new AlgoError('Exécution', "Accès à un champ sur une variable qui n'est pas un enregistrement.", lv.line);
      }
      const key = lv.field.toLowerCase();
      if (!rec.fields.has(key)) {
        throw new AlgoError('Exécution', `Champ '${lv.field}' inconnu sur '${rec.typeName}'.`, lv.line);
      }
      rec.fields.set(key, cloneValue(value));
      return;
    }
    // Index assignment (supports multi-dimensional indices)
    let current = await this.getLValue(lv.target, env);
    for (let k = 0; k < lv.indices.length; k++) {
      if (!isAlgoArray(current)) {
        throw new AlgoError('Exécution', "Indexation d'une variable qui n'est pas un tableau.", lv.line);
      }
      const idx = Math.trunc(this.toNumber(await this.evalExpr(lv.indices[k], env), lv.line));
      if (idx < current.low || idx > current.high) {
        throw new AlgoError(
          'Exécution',
          `Indice ${idx} hors bornes [${current.low}..${current.high}].`,
          lv.line
        );
      }
      if (k === lv.indices.length - 1) {
        current.data[idx - current.low] = cloneValue(value);
      } else {
        current = current.data[idx - current.low];
      }
    }
  }

  private async evalExpr(expr: Expr, env: Environment): Promise<AlgoValue> {
    this.checkAbort();
    switch (expr.kind) {
      case 'number':
      case 'string':
      case 'char':
      case 'bool':
        return expr.value;

      case 'ident':
        return env.get(expr.name, expr.line);

      case 'index': {
        let current = await this.evalExpr(expr.target, env);
        for (const idxExpr of expr.indices) {
          if (!isAlgoArray(current)) {
            throw new AlgoError('Exécution', "Indexation d'une valeur qui n'est pas un tableau.", expr.line);
          }
          const idx = Math.trunc(this.toNumber(await this.evalExpr(idxExpr, env), expr.line));
          if (idx < current.low || idx > current.high) {
            throw new AlgoError(
              'Exécution',
              `Indice ${idx} hors bornes [${current.low}..${current.high}].`,
              expr.line
            );
          }
          current = current.data[idx - current.low];
        }
        return current;
      }

      case 'member': {
        const target = await this.evalExpr(expr.target, env);
        if (!isAlgoRecord(target)) {
          throw new AlgoError('Exécution', "Accès à un champ sur une valeur qui n'est pas un enregistrement.", expr.line);
        }
        const key = expr.field.toLowerCase();
        if (!target.fields.has(key)) {
          throw new AlgoError('Exécution', `Champ '${expr.field}' inconnu sur '${target.typeName}'.`, expr.line);
        }
        return target.fields.get(key)!;
      }

      case 'unary': {
        const val = await this.evalExpr(expr.expr, env);
        if (expr.op === '-') return -this.toNumber(val, expr.line);
        if (expr.op === '+') return +this.toNumber(val, expr.line);
        return !this.toBoolean(val, expr.line);
      }

      case 'binary': {
        if (expr.op === 'ET') {
          const l = this.toBoolean(await this.evalExpr(expr.left, env), expr.line);
          if (!l) return false;
          return this.toBoolean(await this.evalExpr(expr.right, env), expr.line);
        }
        if (expr.op === 'OU') {
          const l = this.toBoolean(await this.evalExpr(expr.left, env), expr.line);
          if (l) return true;
          return this.toBoolean(await this.evalExpr(expr.right, env), expr.line);
        }

        const l = await this.evalExpr(expr.left, env);
        const r = await this.evalExpr(expr.right, env);

        switch (expr.op) {
          case '+':
            if (typeof l === 'string' || typeof r === 'string') {
              return formatValue(l, false) + formatValue(r, false);
            }
            return this.toNumber(l, expr.line) + this.toNumber(r, expr.line);
          case '-':
            return this.toNumber(l, expr.line) - this.toNumber(r, expr.line);
          case '*':
            return this.toNumber(l, expr.line) * this.toNumber(r, expr.line);
          case '/': {
            const rv = this.toNumber(r, expr.line);
            if (rv === 0) throw new AlgoError('Exécution', 'Division par zéro.', expr.line);
            return this.toNumber(l, expr.line) / rv;
          }
          case 'DIV': {
            const rv = this.toNumber(r, expr.line);
            if (rv === 0) throw new AlgoError('Exécution', 'Division entière par zéro.', expr.line);
            return Math.trunc(this.toNumber(l, expr.line) / rv);
          }
          case 'MOD': {
            const rv = this.toNumber(r, expr.line);
            if (rv === 0) throw new AlgoError('Exécution', 'Modulo par zéro.', expr.line);
            return this.toNumber(l, expr.line) % rv;
          }
          case '^':
            return Math.pow(this.toNumber(l, expr.line), this.toNumber(r, expr.line));
          case '=':
            return l === r;
          case '<>':
            return l !== r;
          case '<':
            return (l as number | string) < (r as number | string);
          case '<=':
            return (l as number | string) <= (r as number | string);
          case '>':
            return (l as number | string) > (r as number | string);
          case '>=':
            return (l as number | string) >= (r as number | string);
        }
        return false;
      }

      case 'call':
        return this.invokeSubprogram(expr.name, expr.args, env, expr.line, true);
    }
  }

  private async invokeSubprogram(
    name: string,
    argExprs: Expr[],
    callerEnv: Environment,
    line: number,
    expectValue: boolean
  ): Promise<AlgoValue> {
    const builtin = findBuiltin(name);
    if (builtin) {
      const vals: AlgoValue[] = [];
      for (const a of argExprs) vals.push(await this.evalExpr(a, callerEnv));
      return builtin(vals, line);
    }

    const def = this.subprograms.get(name.toLowerCase());
    if (!def) {
      throw new AlgoError('Exécution', `Fonction ou procédure '${name}' inconnue.`, line);
    }
    if (argExprs.length !== def.params.length) {
      throw new AlgoError(
        'Exécution',
        `'${def.name}' attend ${def.params.length} argument(s), reçu ${argExprs.length}.`,
        line
      );
    }
    if (expectValue && def.kind === 'procedure') {
      throw new AlgoError('Exécution', `La procédure '${def.name}' ne retourne pas de valeur.`, line);
    }
    if (this.callStack.length >= 200) {
      throw new AlgoError('Exécution', 'Débordement de pile (récursivité trop profonde).', line);
    }

    const fnEnv = new Environment(def.name, this.globalEnv);

    for (let i = 0; i < def.params.length; i++) {
      const param = def.params[i];
      const argExpr = argExprs[i];
      if (param.byRef && argExpr.kind === 'ident') {
        const refName = argExpr.name;
        fnEnv.defineRef(
          param.name,
          () => callerEnv.get(refName, line),
          (v) => callerEnv.set(refName, v, line)
        );
      } else {
        const val = await this.evalExpr(argExpr, callerEnv);
        fnEnv.define(param.name, cloneValue(val), false);
      }
    }

    const evalConstNum = (e: unknown): number => this.evalStaticNumber(e as Expr, fnEnv);
    for (const v of def.variables) {
      for (const vn of v.names) {
        const initial = defaultValueForType(v.type, this.records, evalConstNum, v.line);
        fnEnv.define(vn, initial, false);
      }
    }

    this.callStack.push(def.name);
    try {
      await this.execBlock(def.body, fnEnv);
    } catch (e) {
      if (e instanceof AlgoReturnSignal) {
        return (e.value as AlgoValue) ?? 0;
      }
      throw e;
    } finally {
      this.callStack.pop();
    }

    if (def.kind === 'fonction') {
      throw new AlgoError('Exécution', `La fonction '${def.name}' n'a pas retourné de valeur.`, def.line);
    }
    return 0;
  }

  private toNumber(v: AlgoValue, line: number): number {
    if (typeof v === 'number') return v;
    if (typeof v === 'boolean') return v ? 1 : 0;
    if (typeof v === 'string') {
      const n = Number(v.replace(',', '.'));
      if (!Number.isNaN(n) && v.trim().length > 0) return n;
    }
    throw new AlgoError('Exécution', `Valeur numérique attendue, reçu '${formatValue(v, true)}'.`, line);
  }

  private toBoolean(v: AlgoValue, line: number): boolean {
    if (typeof v === 'boolean') return v;
    if (typeof v === 'number') return v !== 0;
    throw new AlgoError('Exécution', `Valeur booléenne attendue, reçu '${formatValue(v, true)}'.`, line);
  }
}

export function compileAlgo(source: string): Program {
  const tokens = tokenize(source);
  return parseProgram(tokens);
}

export async function runAlgo(source: string, opts: InterpreterOptions = {}) {
  const program = compileAlgo(source);
  const interpreter = new Interpreter(program, opts);
  return interpreter.run();
}
