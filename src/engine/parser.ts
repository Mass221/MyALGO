import type {
  ArrayRange,
  ConstDecl,
  Expr,
  FieldDecl,
  LValue,
  ParamDecl,
  Program,
  RecordDef,
  Stmt,
  SubprogramDef,
  TypeSpec,
  VarDecl,
} from './ast';
import { AlgoError } from './errors';
import { normalizeWord, type Token, type TokenType } from './tokens';

export class Parser {
  private readonly tokens: Token[];
  private pos = 0;

  constructor(tokens: Token[]) {
    this.tokens = tokens;
  }

  private peek(offset = 0): Token {
    return this.tokens[this.pos + offset] ?? this.tokens[this.tokens.length - 1];
  }

  private advance(): Token {
    return this.tokens[this.pos++] ?? this.tokens[this.tokens.length - 1];
  }

  private check(type: TokenType, offset = 0): boolean {
    return this.peek(offset).type === type;
  }

  private match(...types: TokenType[]): Token | null {
    if (types.includes(this.peek().type)) {
      return this.advance();
    }
    return null;
  }

  private expect(type: TokenType, message: string): Token {
    if (this.check(type)) return this.advance();
    const tok = this.peek();
    throw new AlgoError('Syntaxe', message, tok.line, tok.col);
  }

  private skipNewlines(): void {
    while (this.check('NEWLINE') || this.check('SEMICOLON')) {
      this.advance();
    }
  }

  private consumeEndOfStatement(): void {
    while (this.check('NEWLINE') || this.check('SEMICOLON')) {
      this.advance();
    }
  }

  // Matches combined keyword like FinSi OR two words "Fin Si"
  private isCompoundEnd(combined: TokenType, secondNorm: string): boolean {
    if (this.check(combined)) return true;
    if (this.check('FIN')) {
      const next = this.peek(1);
      if (next.type !== 'EOF' && normalizeWord(next.value) === secondNorm) {
        return true;
      }
    }
    return false;
  }

  private consumeCompoundEnd(combined: TokenType, secondNorm: string, label: string): void {
    if (this.check(combined)) {
      this.advance();
      return;
    }
    if (this.check('FIN') && normalizeWord(this.peek(1).value) === secondNorm) {
      this.advance();
      this.advance();
      return;
    }
    const tok = this.peek();
    throw new AlgoError('Syntaxe', `Attendu '${label}'.`, tok.line, tok.col);
  }

  private isElseIf(): boolean {
    if (this.check('SINONSI')) return true;
    return this.check('SINON') && this.peek(1).type === 'SI';
  }

  private consumeElseIf(): void {
    if (this.check('SINONSI')) {
      this.advance();
      return;
    }
    if (this.check('SINON') && this.peek(1).type === 'SI') {
      this.advance();
      this.advance();
    }
  }

  private isIdentLike(offset = 0): boolean {
    const t = this.peek(offset).type;
    return t === 'IDENT' || t === 'A';
  }

  private expectIdent(message: string): Token {
    if (this.isIdentLike()) return this.advance();
    const tok = this.peek();
    throw new AlgoError('Syntaxe', message, tok.line, tok.col);
  }

  parse(): Program {
    this.skipNewlines();
    let name = 'SansNom';
    const types: RecordDef[] = [];
    const constants: ConstDecl[] = [];
    const variables: VarDecl[] = [];
    const subprograms: SubprogramDef[] = [];

    if (this.match('ALGORITHME')) {
      const nameTok = this.expectIdent("Nom de l'algorithme attendu après 'Algorithme'.");
      name = nameTok.value;
      this.consumeEndOfStatement();
    }

    while (!this.check('DEBUT') && !this.check('EOF')) {
      this.skipNewlines();
      if (this.check('DEBUT') || this.check('EOF')) break;

      if (this.match('TYPES')) {
        this.skipNewlines();
        while (this.isIdentLike() && !this.check('DEBUT')) {
          types.push(this.parseRecordDef());
          this.skipNewlines();
        }
      } else if (this.match('CONSTANTES')) {
        this.skipNewlines();
        while (this.isIdentLike() && this.peek(1).type === 'EQ') {
          const id = this.advance();
          this.advance(); // '='
          const val = this.parseExpr();
          constants.push({ name: id.value, value: val, line: id.line });
          this.consumeEndOfStatement();
        }
      } else if (this.match('VARIABLES')) {
        this.skipNewlines();
        while (this.isIdentLike()) {
          variables.push(this.parseVarDecl());
          this.consumeEndOfStatement();
        }
      } else if (this.check('FONCTION')) {
        subprograms.push(this.parseSubprogram('fonction'));
      } else if (this.check('PROCEDURE')) {
        subprograms.push(this.parseSubprogram('procedure'));
      } else {
        // Allow writing statements directly without Début for convenience
        break;
      }
    }

    let body: Stmt[];
    if (this.match('DEBUT')) {
      this.skipNewlines();
      body = this.parseBlock(() => this.check('FIN') || this.check('EOF'));
      this.expect('FIN', "Mot-clé 'Fin' attendu à la fin de l'algorithme.");
    } else {
      body = this.parseBlock(() => this.check('FIN') || this.check('EOF'));
      this.match('FIN');
    }

    this.skipNewlines();
    return { name, types, constants, variables, subprograms, body };
  }

  private parseRecordDef(): RecordDef {
    const nameTok = this.expect('IDENT', 'Nom du type attendu.');
    this.match('EQ');
    this.expect('ENREGISTREMENT', "Mot-clé 'Enregistrement' attendu.");
    this.skipNewlines();
    const fields: FieldDecl[] = [];
    while (!this.isCompoundEnd('FINENREGISTREMENT', 'enregistrement') && !this.isCompoundEnd('FINENREGISTREMENT', 'structure') && !this.check('EOF')) {
      const fName = this.expectIdent('Nom du champ attendu.');
      this.expect('COLON', "Deux-points ':' attendus après le nom du champ.");
      const fType = this.parseTypeSpec();
      fields.push({ name: fName.value, type: fType, line: fName.line });
      this.consumeEndOfStatement();
    }
    if (this.check('FINENREGISTREMENT')) this.advance();
    else if (this.check('FIN')) {
      this.advance();
      this.advance();
    } else {
      throw new AlgoError('Syntaxe', "Attendu 'FinEnregistrement'.", this.peek().line);
    }
    return { name: nameTok.value, fields, line: nameTok.line };
  }

  private parseVarDecl(): VarDecl {
    const names: string[] = [];
    const first = this.expectIdent('Nom de variable attendu.');
    names.push(first.value);
    while (this.match('COMMA')) {
      const next = this.expectIdent("Nom de variable attendu après ','.");
      names.push(next.value);
    }
    this.expect('COLON', "Deux-points ':' attendus avant le type de variable.");
    const type = this.parseTypeSpec();
    return { names, type, line: first.line };
  }

  private parseTypeSpec(): TypeSpec {
    const tok = this.peek();
    if (this.match('T_ENTIER')) return { kind: 'primitive', name: 'entier' };
    if (this.match('T_REEL')) return { kind: 'primitive', name: 'reel' };
    if (this.match('T_CHAINE')) return { kind: 'primitive', name: 'chaine' };
    if (this.match('T_CARACTERE')) return { kind: 'primitive', name: 'caractere' };
    if (this.match('T_BOOLEEN')) return { kind: 'primitive', name: 'booleen' };

    if (this.match('TABLEAU')) {
      this.expect('LBRACKET', "Crochet '[' attendu après 'Tableau'.");
      const ranges: ArrayRange[] = [];
      do {
        const first = this.parseExpr();
        if (this.match('DOTDOT')) {
          const high = this.parseExpr();
          ranges.push({ low: first, high });
        } else {
          // Tableau[N] -> shorthand for 1..N
          ranges.push({ low: { kind: 'number', value: 1, isFloat: false, line: tok.line }, high: first });
        }
      } while (this.match('COMMA'));
      this.expect('RBRACKET', "Crochet ']' attendu après les bornes du tableau.");
      this.expect('DE', "Mot-clé 'de' attendu après les bornes du tableau.");
      const elementType = this.parseTypeSpec();
      return { kind: 'array', ranges, elementType };
    }

    if (this.match('IDENT')) {
      return { kind: 'named', name: tok.value };
    }

    throw new AlgoError('Syntaxe', `Type invalide '${tok.value}'.`, tok.line, tok.col);
  }

  private parseSubprogram(kind: 'fonction' | 'procedure'): SubprogramDef {
    const startTok = this.advance(); // FONCTION / PROCEDURE
    const nameTok = this.expect('IDENT', `Nom attendu après '${startTok.value}'.`);
    const params: ParamDecl[] = [];

    if (this.match('LPAREN')) {
      if (!this.check('RPAREN')) {
        do {
          const byRef = Boolean(this.match('VARIABLES'));
          const pNames: string[] = [];
          const pFirst = this.expectIdent('Nom de paramètre attendu.');
          pNames.push(pFirst.value);
          while (this.match('COMMA')) {
            if (this.peek(1).type === 'COLON') {
              pNames.push(this.expectIdent('Nom de paramètre attendu.').value);
            } else {
              break;
            }
          }
          this.expect('COLON', "Deux-points ':' attendus après le nom du paramètre.");
          const pType = this.parseTypeSpec();
          for (const pn of pNames) {
            params.push({ name: pn, type: pType, byRef, line: pFirst.line });
          }
        } while (this.match('COMMA'));
      }
      this.expect('RPAREN', "Parenthèse ')' attendue.");
    }

    let returnType: TypeSpec | undefined;
    if (kind === 'fonction') {
      this.expect('COLON', "Type de retour ': Type' attendu pour la fonction.");
      returnType = this.parseTypeSpec();
    }

    this.consumeEndOfStatement();

    const variables: VarDecl[] = [];
    while (this.match('VARIABLES')) {
      this.skipNewlines();
      while (this.isIdentLike()) {
        variables.push(this.parseVarDecl());
        this.consumeEndOfStatement();
      }
    }

    this.expect('DEBUT', `Mot-clé 'Début' attendu dans '${nameTok.value}'.`);
    this.skipNewlines();

    const body = this.parseBlock(() =>
      kind === 'fonction'
        ? this.isCompoundEnd('FINFONCTION', 'fonction') || this.check('FIN') || this.check('EOF')
        : this.isCompoundEnd('FINPROCEDURE', 'procedure') || this.check('FIN') || this.check('EOF')
    );

    if (kind === 'fonction') {
      if (this.isCompoundEnd('FINFONCTION', 'fonction')) {
        this.consumeCompoundEnd('FINFONCTION', 'fonction', 'FinFonction');
      } else {
        this.expect('FIN', "Attendu 'Fin' ou 'FinFonction'.");
      }
    } else {
      if (this.isCompoundEnd('FINPROCEDURE', 'procedure')) {
        this.consumeCompoundEnd('FINPROCEDURE', 'procedure', 'FinProcédure');
      } else {
        this.expect('FIN', "Attendu 'Fin' ou 'FinProcédure'.");
      }
    }
    this.consumeEndOfStatement();

    return { kind, name: nameTok.value, params, returnType, variables, body, line: startTok.line };
  }

  private parseBlock(stopCondition: () => boolean): Stmt[] {
    const stmts: Stmt[] = [];
    this.skipNewlines();
    while (!stopCondition() && !this.check('EOF')) {
      stmts.push(this.parseStmt());
      this.skipNewlines();
    }
    return stmts;
  }

  private parseStmt(): Stmt {
    const tok = this.peek();

    if (this.check('SI')) return this.parseIf();
    if (this.check('SELON')) return this.parseSwitch();
    if (this.check('POUR')) return this.parseFor();
    if (this.check('TANTQUE')) return this.parseWhile();
    if (this.check('REPETER')) return this.parseRepeat();
    if (this.match('RETOURNER')) {
      const value = this.check('NEWLINE') || this.check('SEMICOLON') || this.check('EOF') || this.check('FIN') || this.check('FINFONCTION')
        ? undefined
        : this.parseExpr();
      this.consumeEndOfStatement();
      return { kind: 'return', value, line: tok.line };
    }

    if (this.isIdentLike()) {
      const norm = normalizeWord(tok.value);

      // Ecrire / EcrireLN / Afficher
      if ((norm === 'ecrire' || norm === 'ecrireln' || norm === 'afficher') && this.peek(1).type === 'LPAREN') {
        const newline = norm === 'ecrireln' || norm === 'afficher' || norm === 'ecrire';
        // Note: Ecrire adds a newline in classic French Algo apps unless empty? Keep newline=true for Ecrire/EcrireLN/Afficher
        this.advance(); // name
        this.advance(); // '('
        const args: Expr[] = [];
        if (!this.check('RPAREN')) {
          do {
            args.push(this.parseExpr());
          } while (this.match('COMMA'));
        }
        this.expect('RPAREN', "Parenthèse ')' attendue après Ecrire(...).");
        this.consumeEndOfStatement();
        return { kind: 'write', args, newline, line: tok.line };
      }

      // Lire / Saisir
      if ((norm === 'lire' || norm === 'saisir') && this.peek(1).type === 'LPAREN') {
        this.advance();
        this.advance();
        const targets: LValue[] = [];
        if (!this.check('RPAREN')) {
          do {
            targets.push(this.parseLValue());
          } while (this.match('COMMA'));
        }
        this.expect('RPAREN', "Parenthèse ')' attendue après Lire(...).");
        this.consumeEndOfStatement();
        return { kind: 'read', targets, line: tok.line };
      }

      // Procedure call: foo(...)
      if (this.peek(1).type === 'LPAREN') {
        const nameTok = this.advance();
        this.advance(); // '('
        const args: Expr[] = [];
        if (!this.check('RPAREN')) {
          do {
            args.push(this.parseExpr());
          } while (this.match('COMMA'));
        }
        this.expect('RPAREN', "Parenthèse ')' attendue.");
        this.consumeEndOfStatement();
        return { kind: 'call', name: nameTok.value, args, line: nameTok.line };
      }

      // Assignment: x <- expr, tab[i] <- expr, p.champ <- expr
      const target = this.parseLValue();
      this.expect('ASSIGN', "Opérateur d'affectation '<-' (ou '←') attendu.");
      const value = this.parseExpr();
      this.consumeEndOfStatement();
      return { kind: 'assign', target, value, line: tok.line };
    }

    throw new AlgoError('Syntaxe', `Instruction inattendue '${tok.value}'.`, tok.line, tok.col);
  }

  private parseLValue(): LValue {
    const id = this.expectIdent('Nom de variable attendu.');
    let target: LValue = { kind: 'ident', name: id.value, line: id.line };
    while (true) {
      if (this.match('LBRACKET')) {
        const indices: Expr[] = [];
        do {
          indices.push(this.parseExpr());
        } while (this.match('COMMA'));
        this.expect('RBRACKET', "Crochet ']' attendu.");
        target = { kind: 'index', target, indices, line: id.line };
      } else if (this.match('DOT')) {
        const field = this.expect('IDENT', "Nom de champ attendu après '.'.");
        target = { kind: 'member', target, field: field.value, line: field.line };
      } else {
        break;
      }
    }
    return target;
  }

  private parseIf(): Stmt {
    const startTok = this.expect('SI', "Attendu 'Si'.");
    const cond = this.parseExpr();
    this.expect('ALORS', "Mot-clé 'Alors' attendu après la condition du 'Si'.");
    this.skipNewlines();

    const branches: { cond: Expr; body: Stmt[]; line: number }[] = [];
    const firstBody = this.parseBlock(
      () => this.isElseIf() || this.check('SINON') || this.isCompoundEnd('FINSI', 'si') || this.check('EOF')
    );
    branches.push({ cond, body: firstBody, line: startTok.line });

    while (this.isElseIf()) {
      const elseIfLine = this.peek().line;
      this.consumeElseIf();
      const c = this.parseExpr();
      this.expect('ALORS', "Mot-clé 'Alors' attendu après 'SinonSi'.");
      this.skipNewlines();
      const b = this.parseBlock(
        () => this.isElseIf() || this.check('SINON') || this.isCompoundEnd('FINSI', 'si') || this.check('EOF')
      );
      branches.push({ cond: c, body: b, line: elseIfLine });
    }

    let elseBody: Stmt[] = [];
    if (this.match('SINON')) {
      this.skipNewlines();
      elseBody = this.parseBlock(() => this.isCompoundEnd('FINSI', 'si') || this.check('EOF'));
    }

    this.consumeCompoundEnd('FINSI', 'si', 'FinSi');
    this.consumeEndOfStatement();
    return { kind: 'if', branches, elseBody, line: startTok.line };
  }

  private parseSwitch(): Stmt {
    const startTok = this.expect('SELON', "Attendu 'Selon'.");
    const expr = this.parseExpr();
    this.expect('FAIRE', "Mot-clé 'Faire' attendu après 'Selon'.");
    this.skipNewlines();

    const cases: { values: Expr[]; body: Stmt[]; line: number }[] = [];
    let elseBody: Stmt[] = [];

    while (!this.isCompoundEnd('FINSELON', 'selon') && !this.check('EOF')) {
      if (this.match('CAS')) {
        const caseLine = this.peek().line;
        const values: Expr[] = [];
        do {
          values.push(this.parseExpr());
        } while (this.match('COMMA'));
        this.expect('COLON', "Deux-points ':' attendus après la valeur du cas.");
        this.skipNewlines();
        const body = this.parseBlock(
          () => this.check('CAS') || this.check('SINON') || this.isCompoundEnd('FINSELON', 'selon') || this.check('EOF')
        );
        cases.push({ values, body, line: caseLine });
      } else if (this.match('SINON')) {
        this.match('COLON');
        this.skipNewlines();
        elseBody = this.parseBlock(() => this.isCompoundEnd('FINSELON', 'selon') || this.check('EOF'));
      } else {
        throw new AlgoError('Syntaxe', "Attendu 'Cas', 'Sinon' ou 'FinSelon'.", this.peek().line);
      }
      this.skipNewlines();
    }

    this.consumeCompoundEnd('FINSELON', 'selon', 'FinSelon');
    this.consumeEndOfStatement();
    return { kind: 'switch', expr, cases, elseBody, line: startTok.line };
  }

  private parseFor(): Stmt {
    const startTok = this.expect('POUR', "Attendu 'Pour'.");
    const varTok = this.expectIdent("Variable de boucle attendue après 'Pour'.");
    if (!this.match('DE') && !this.match('ASSIGN')) {
      throw new AlgoError('Syntaxe', "Attendu 'de' ou '<-' dans la boucle 'Pour'.", this.peek().line);
    }
    const start = this.parseExpr();
    this.expect('A', "Mot-clé 'à' (ou 'a') attendu dans la boucle 'Pour'.");
    const end = this.parseExpr();
    let step: Expr | undefined;
    if (this.match('PAS')) {
      step = this.parseExpr();
    }
    this.expect('FAIRE', "Mot-clé 'Faire' attendu dans la boucle 'Pour'.");
    this.skipNewlines();
    const body = this.parseBlock(() => this.isCompoundEnd('FINPOUR', 'pour') || this.check('EOF'));
    this.consumeCompoundEnd('FINPOUR', 'pour', 'FinPour');
    this.consumeEndOfStatement();
    return { kind: 'for', varName: varTok.value, start, end, step, body, line: startTok.line };
  }

  private parseWhile(): Stmt {
    const startTok = this.expect('TANTQUE', "Attendu 'TantQue'.");
    const cond = this.parseExpr();
    this.expect('FAIRE', "Mot-clé 'Faire' attendu après la condition du 'TantQue'.");
    this.skipNewlines();
    const body = this.parseBlock(() => this.isCompoundEnd('FINTANTQUE', 'tantque') || this.check('EOF'));
    this.consumeCompoundEnd('FINTANTQUE', 'tantque', 'FinTantQue');
    this.consumeEndOfStatement();
    return { kind: 'while', cond, body, line: startTok.line };
  }

  private parseRepeat(): Stmt {
    const startTok = this.expect('REPETER', "Attendu 'Répéter'.");
    this.skipNewlines();
    const body = this.parseBlock(() => this.check('JUSQUA') || this.check('EOF'));
    this.expect('JUSQUA', "Mot-clé 'Jusqu'à' attendu pour fermer 'Répéter'.");
    const cond = this.parseExpr();
    this.consumeEndOfStatement();
    return { kind: 'repeat', body, cond, line: startTok.line };
  }

  // Expressions with standard precedence
  private parseExpr(): Expr {
    return this.parseOr();
  }

  private parseOr(): Expr {
    let left = this.parseAnd();
    while (this.match('OU')) {
      const right = this.parseAnd();
      left = { kind: 'binary', op: 'OU', left, right, line: left.line };
    }
    return left;
  }

  private parseAnd(): Expr {
    let left = this.parseNot();
    while (this.match('ET')) {
      const right = this.parseNot();
      left = { kind: 'binary', op: 'ET', left, right, line: left.line };
    }
    return left;
  }

  private parseNot(): Expr {
    if (this.match('NON')) {
      const line = this.peek().line;
      return { kind: 'unary', op: 'NON', expr: this.parseNot(), line };
    }
    return this.parseComparison();
  }

  private parseComparison(): Expr {
    let left = this.parseAdditive();
    while (true) {
      const tok = this.peek();
      if (this.match('EQ')) left = { kind: 'binary', op: '=', left, right: this.parseAdditive(), line: tok.line };
      else if (this.match('NEQ')) left = { kind: 'binary', op: '<>', left, right: this.parseAdditive(), line: tok.line };
      else if (this.match('LT')) left = { kind: 'binary', op: '<', left, right: this.parseAdditive(), line: tok.line };
      else if (this.match('LTE')) left = { kind: 'binary', op: '<=', left, right: this.parseAdditive(), line: tok.line };
      else if (this.match('GT')) left = { kind: 'binary', op: '>', left, right: this.parseAdditive(), line: tok.line };
      else if (this.match('GTE')) left = { kind: 'binary', op: '>=', left, right: this.parseAdditive(), line: tok.line };
      else break;
    }
    return left;
  }

  private parseAdditive(): Expr {
    let left = this.parseMultiplicative();
    while (true) {
      const tok = this.peek();
      if (this.match('PLUS')) left = { kind: 'binary', op: '+', left, right: this.parseMultiplicative(), line: tok.line };
      else if (this.match('MINUS')) left = { kind: 'binary', op: '-', left, right: this.parseMultiplicative(), line: tok.line };
      else break;
    }
    return left;
  }

  private parseMultiplicative(): Expr {
    let left = this.parsePower();
    while (true) {
      const tok = this.peek();
      if (this.match('STAR')) left = { kind: 'binary', op: '*', left, right: this.parsePower(), line: tok.line };
      else if (this.match('SLASH')) left = { kind: 'binary', op: '/', left, right: this.parsePower(), line: tok.line };
      else if (this.match('DIV')) left = { kind: 'binary', op: 'DIV', left, right: this.parsePower(), line: tok.line };
      else if (this.match('MOD') || this.match('PERCENT')) left = { kind: 'binary', op: 'MOD', left, right: this.parsePower(), line: tok.line };
      else break;
    }
    return left;
  }

  private parsePower(): Expr {
    let left = this.parseUnary();
    if (this.match('CARET')) {
      const right = this.parsePower();
      left = { kind: 'binary', op: '^', left, right, line: left.line };
    }
    return left;
  }

  private parseUnary(): Expr {
    const tok = this.peek();
    if (this.match('MINUS')) return { kind: 'unary', op: '-', expr: this.parseUnary(), line: tok.line };
    if (this.match('PLUS')) return { kind: 'unary', op: '+', expr: this.parseUnary(), line: tok.line };
    return this.parsePostfix();
  }

  private parsePostfix(): Expr {
    let expr = this.parsePrimary();
    while (true) {
      if (this.match('LBRACKET')) {
        const indices: Expr[] = [];
        do {
          indices.push(this.parseExpr());
        } while (this.match('COMMA'));
        this.expect('RBRACKET', "Crochet ']' attendu.");
        expr = { kind: 'index', target: expr, indices, line: expr.line };
      } else if (this.match('DOT')) {
        const field = this.expect('IDENT', "Nom de champ attendu après '.'.");
        expr = { kind: 'member', target: expr, field: field.value, line: field.line };
      } else {
        break;
      }
    }
    return expr;
  }

  private parsePrimary(): Expr {
    const tok = this.peek();

    if (this.match('NUMBER')) {
      const isFloat = tok.value.includes('.');
      return { kind: 'number', value: Number(tok.value), isFloat, line: tok.line };
    }
    if (this.match('STRING')) {
      return { kind: 'string', value: tok.value, line: tok.line };
    }
    if (this.match('CHAR')) {
      return { kind: 'char', value: tok.value, line: tok.line };
    }
    if (this.match('VRAI')) return { kind: 'bool', value: true, line: tok.line };
    if (this.match('FAUX')) return { kind: 'bool', value: false, line: tok.line };

    if (this.match('LPAREN')) {
      const inner = this.parseExpr();
      this.expect('RPAREN', "Parenthèse ')' attendue.");
      return inner;
    }

    if (this.match('IDENT') || this.match('A')) {
      if (this.match('LPAREN')) {
        const args: Expr[] = [];
        if (!this.check('RPAREN')) {
          do {
            args.push(this.parseExpr());
          } while (this.match('COMMA'));
        }
        this.expect('RPAREN', "Parenthèse ')' attendue après l'appel de fonction.");
        return { kind: 'call', name: tok.value, args, line: tok.line };
      }
      return { kind: 'ident', name: tok.value, line: tok.line };
    }

    throw new AlgoError('Syntaxe', `Expression inattendue '${tok.value || 'fin de fichier'}'.`, tok.line, tok.col);
  }
}

export function parseProgram(tokens: Token[]): Program {
  return new Parser(tokens).parse();
}
