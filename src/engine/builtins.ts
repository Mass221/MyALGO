import { AlgoError } from './errors';
import { normalizeWord } from './tokens';
import { type AlgoValue, formatValue, isAlgoArray } from './values';

type BuiltinFn = (args: AlgoValue[], line: number) => AlgoValue;

function expectArgs(name: string, args: AlgoValue[], count: number, line: number): void {
  if (args.length !== count) {
    throw new AlgoError(
      'Exécution',
      `La fonction '${name}' attend ${count} argument(s), reçu ${args.length}.`,
      line
    );
  }
}

function asNumber(name: string, v: AlgoValue, line: number): number {
  if (typeof v !== 'number' || Number.isNaN(v)) {
    throw new AlgoError('Exécution', `Argument numérique attendu pour '${name}'.`, line);
  }
  return v;
}

function asString(v: AlgoValue): string {
  return formatValue(v, false);
}

export const BUILTINS: Record<string, BuiltinFn> = {
  abs: (args, line) => {
    expectArgs('Abs', args, 1, line);
    return Math.abs(asNumber('Abs', args[0], line));
  },
  racine: (args, line) => {
    expectArgs('Racine', args, 1, line);
    const n = asNumber('Racine', args[0], line);
    if (n < 0) throw new AlgoError('Exécution', 'Racine carrée d’un nombre négatif.', line);
    return Math.sqrt(n);
  },
  sqrt: (args, line) => BUILTINS.racine(args, line),
  arrondi: (args, line) => {
    if (args.length === 1) return Math.round(asNumber('Arrondi', args[0], line));
    expectArgs('Arrondi', args, 2, line);
    const n = asNumber('Arrondi', args[0], line);
    const d = Math.trunc(asNumber('Arrondi', args[1], line));
    const factor = Math.pow(10, d);
    return Math.round(n * factor) / factor;
  },
  ent: (args, line) => {
    expectArgs('Ent', args, 1, line);
    return Math.trunc(asNumber('Ent', args[0], line));
  },
  puissance: (args, line) => {
    expectArgs('Puissance', args, 2, line);
    return Math.pow(asNumber('Puissance', args[0], line), asNumber('Puissance', args[1], line));
  },
  alea: (args, line) => {
    if (args.length === 0) return Math.random();
    if (args.length === 1) {
      const max = Math.trunc(asNumber('Alea', args[0], line));
      return Math.floor(Math.random() * (max + 1));
    }
    expectArgs('Alea', args, 2, line);
    const min = Math.trunc(asNumber('Alea', args[0], line));
    const max = Math.trunc(asNumber('Alea', args[1], line));
    if (max < min) throw new AlgoError('Exécution', 'Bornes invalides pour Alea(min, max).', line);
    return Math.floor(Math.random() * (max - min + 1)) + min;
  },
  sin: (args, line) => {
    expectArgs('Sin', args, 1, line);
    return Math.sin(asNumber('Sin', args[0], line));
  },
  cos: (args, line) => {
    expectArgs('Cos', args, 1, line);
    return Math.cos(asNumber('Cos', args[0], line));
  },
  tan: (args, line) => {
    expectArgs('Tan', args, 1, line);
    return Math.tan(asNumber('Tan', args[0], line));
  },
  min: (args, line) => {
    if (args.length < 2) throw new AlgoError('Exécution', 'Min attend au moins 2 arguments.', line);
    return Math.min(...args.map((a) => asNumber('Min', a, line)));
  },
  max: (args, line) => {
    if (args.length < 2) throw new AlgoError('Exécution', 'Max attend au moins 2 arguments.', line);
    return Math.max(...args.map((a) => asNumber('Max', a, line)));
  },
  longueur: (args, line) => {
    expectArgs('Longueur', args, 1, line);
    if (isAlgoArray(args[0])) return args[0].data.length;
    return asString(args[0]).length;
  },
  souschaine: (args, line) => {
    expectArgs('SousChaine', args, 3, line);
    const s = asString(args[0]);
    const start = Math.trunc(asNumber('SousChaine', args[1], line));
    const len = Math.trunc(asNumber('SousChaine', args[2], line));
    return s.substring(Math.max(0, start - 1), Math.max(0, start - 1) + Math.max(0, len));
  },
  majuscule: (args, line) => {
    expectArgs('Majuscule', args, 1, line);
    return asString(args[0]).toUpperCase();
  },
  minuscule: (args, line) => {
    expectArgs('Minuscule', args, 1, line);
    return asString(args[0]).toLowerCase();
  },
  concat: (args) => args.map(asString).join(''),
  enchaine: (args, line) => {
    expectArgs('EnChaine', args, 1, line);
    return asString(args[0]);
  },
  enentier: (args, line) => {
    expectArgs('EnEntier', args, 1, line);
    const n = parseInt(asString(args[0]).trim(), 10);
    if (Number.isNaN(n)) {
      throw new AlgoError('Exécution', `Impossible de convertir '${asString(args[0])}' en entier.`, line);
    }
    return n;
  },
  enreel: (args, line) => {
    expectArgs('EnReel', args, 1, line);
    const n = parseFloat(asString(args[0]).trim().replace(',', '.'));
    if (Number.isNaN(n)) {
      throw new AlgoError('Exécution', `Impossible de convertir '${asString(args[0])}' en réel.`, line);
    }
    return n;
  },
  estnumerique: (args, line) => {
    expectArgs('EstNumerique', args, 1, line);
    const s = asString(args[0]).trim().replace(',', '.');
    return s.length > 0 && !Number.isNaN(Number(s));
  },
  ord: (args, line) => {
    expectArgs('Ord', args, 1, line);
    const s = asString(args[0]);
    if (s.length === 0) throw new AlgoError('Exécution', 'Chaîne vide pour Ord.', line);
    return s.charCodeAt(0);
  },
  chr: (args, line) => {
    expectArgs('Chr', args, 1, line);
    return String.fromCharCode(Math.trunc(asNumber('Chr', args[0], line)));
  },
};

export function findBuiltin(name: string): BuiltinFn | undefined {
  return BUILTINS[normalizeWord(name)];
}
