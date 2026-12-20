import type { RecordDef, TypeSpec } from './ast';
import { AlgoError } from './errors';

export interface AlgoArray {
  kind: 'array';
  low: number;
  high: number;
  data: AlgoValue[];
  elementType: TypeSpec;
}

export interface AlgoRecord {
  kind: 'record';
  typeName: string;
  fields: Map<string, AlgoValue>;
}

export type AlgoValue = number | string | boolean | AlgoArray | AlgoRecord;

export function isAlgoArray(v: unknown): v is AlgoArray {
  return typeof v === 'object' && v !== null && (v as AlgoArray).kind === 'array';
}

export function isAlgoRecord(v: unknown): v is AlgoRecord {
  return typeof v === 'object' && v !== null && (v as AlgoRecord).kind === 'record';
}

export function defaultValueForType(
  type: TypeSpec,
  records: Map<string, RecordDef>,
  evalExprSync: (expr: unknown) => number,
  line: number
): AlgoValue {
  if (type.kind === 'primitive') {
    switch (type.name) {
      case 'entier':
      case 'reel':
        return 0;
      case 'chaine':
      case 'caractere':
        return '';
      case 'booleen':
        return false;
    }
  }
  if (type.kind === 'named') {
    const def = records.get(type.name.toLowerCase());
    if (!def) {
      throw new AlgoError('Exécution', `Type inconnu '${type.name}'.`, line);
    }
    const fields = new Map<string, AlgoValue>();
    for (const f of def.fields) {
      fields.set(f.name.toLowerCase(), defaultValueForType(f.type, records, evalExprSync, f.line));
    }
    return { kind: 'record', typeName: def.name, fields };
  }
  // Array (possibly multi-dimensional via nested arrays)
  const buildArray = (rangeIdx: number): AlgoArray => {
    const r = type.ranges[rangeIdx];
    const low = Math.trunc(evalExprSync(r.low));
    const high = Math.trunc(evalExprSync(r.high));
    if (high < low) {
      throw new AlgoError('Exécution', `Bornes de tableau invalides [${low}..${high}].`, line);
    }
    const size = high - low + 1;
    if (size > 100_000) {
      throw new AlgoError('Exécution', `Taille de tableau trop grande (${size} éléments).`, line);
    }
    const data: AlgoValue[] = new Array(size);
    for (let idx = 0; idx < size; idx++) {
      data[idx] =
        rangeIdx + 1 < type.ranges.length
          ? buildArray(rangeIdx + 1)
          : defaultValueForType(type.elementType, records, evalExprSync, line);
    }
    return { kind: 'array', low, high, data, elementType: type.elementType };
  };
  return buildArray(0);
}

export function cloneValue(v: AlgoValue): AlgoValue {
  if (isAlgoArray(v)) {
    return {
      kind: 'array',
      low: v.low,
      high: v.high,
      elementType: v.elementType,
      data: v.data.map(cloneValue),
    };
  }
  if (isAlgoRecord(v)) {
    const copy = new Map<string, AlgoValue>();
    for (const [k, fv] of v.fields.entries()) {
      copy.set(k, cloneValue(fv));
    }
    return { kind: 'record', typeName: v.typeName, fields: copy };
  }
  return v;
}

export function formatValue(v: AlgoValue, forInspector = false): string {
  if (typeof v === 'boolean') return v ? 'Vrai' : 'Faux';
  if (typeof v === 'number') {
    if (Number.isInteger(v)) return String(v);
    return String(Number(v.toPrecision(12)));
  }
  if (typeof v === 'string') return forInspector ? `"${v}"` : v;
  if (isAlgoArray(v)) {
    const preview = v.data.slice(0, 12).map((item) => formatValue(item, forInspector)).join(', ');
    const suffix = v.data.length > 12 ? ', …' : '';
    return `[${preview}${suffix}]`;
  }
  if (isAlgoRecord(v)) {
    const entries: string[] = [];
    for (const [k, fv] of v.fields.entries()) {
      entries.push(`${k}: ${formatValue(fv, forInspector)}`);
    }
    return `{${entries.join(', ')}}`;
  }
  return String(v);
}

export function describeType(v: AlgoValue): string {
  if (typeof v === 'boolean') return 'Booléen';
  if (typeof v === 'number') return Number.isInteger(v) ? 'Entier' : 'Réel';
  if (typeof v === 'string') return v.length === 1 ? 'Caractère' : 'Chaîne';
  if (isAlgoArray(v)) return `Tableau[${v.low}..${v.high}]`;
  if (isAlgoRecord(v)) return v.typeName;
  return 'Inconnu';
}
