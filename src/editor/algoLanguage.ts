import {
  autocompletion,
  type Completion,
  type CompletionContext,
} from '@codemirror/autocomplete';
import { StreamLanguage, type StringStream } from '@codemirror/language';
import { KEYWORDS, normalizeWord } from '../engine/tokens';

const TYPE_KEYWORDS = new Set(['entier', 'reel', 'chaine', 'caractere', 'booleen', 'tableau']);
const IO_BUILTINS = new Set([
  'ecrire',
  'ecrireln',
  'afficher',
  'lire',
  'saisir',
  'abs',
  'racine',
  'arrondi',
  'ent',
  'puissance',
  'alea',
  'sin',
  'cos',
  'tan',
  'min',
  'max',
  'longueur',
  'souschaine',
  'majuscule',
  'minuscule',
  'concat',
  'enchaine',
  'enentier',
  'enreel',
  'estnumerique',
  'ord',
  'chr',
]);

interface AlgoState {
  inBlockComment: boolean;
}

export const algoStreamLanguage = StreamLanguage.define<AlgoState>({
  name: 'myalgo',
  startState: () => ({ inBlockComment: false }),
  token(stream: StringStream, state: AlgoState) {
    if (state.inBlockComment) {
      if (stream.match('*/')) {
        state.inBlockComment = false;
      } else {
        stream.next();
      }
      return 'comment';
    }

    if (stream.eatSpace()) return null;

    if (stream.match('//')) {
      stream.skipToEnd();
      return 'comment';
    }
    if (stream.match('/*')) {
      state.inBlockComment = true;
      return 'comment';
    }

    if (stream.match(/"([^"\\]|\\.)*"?/)) {
      return 'string';
    }
    if (stream.match(/'([^'\\]|\\.)*'?/)) {
      return 'string';
    }

    if (stream.match(/^[0-9]+(\.[0-9]+)?/)) {
      return 'number';
    }

    if (stream.match(/^(<-|←|:=|<=|≥|>=|≤|<>|!=|≠|\.\.|[+\-*/^%<>:=])/)) {
      return 'operator';
    }

    if (stream.match(/^[a-zA-ZÀ-ÿ_][a-zA-ZÀ-ÿ0-9_']*/)) {
      const word = stream.current();
      const norm = normalizeWord(word).replace("'", '');
      if (norm === 'vrai' || norm === 'faux') return 'bool';
      if (TYPE_KEYWORDS.has(norm)) return 'typeName';
      if (IO_BUILTINS.has(norm)) return 'function';
      if (KEYWORDS[norm]) return 'keyword';
      return 'variableName';
    }

    stream.next();
    return null;
  },
  languageData: {
    commentTokens: { line: '//', block: { open: '/*', close: '*/' } },
  },
});

const ALGO_COMPLETIONS: Completion[] = [
  { label: 'Algorithme', type: 'keyword', info: 'Déclaration du nom' },
  { label: 'Constantes', type: 'keyword' },
  { label: 'Variables', type: 'keyword' },
  { label: 'Types', type: 'keyword' },
  { label: 'Enregistrement', type: 'keyword' },
  { label: 'FinEnregistrement', type: 'keyword' },
  { label: 'Début', type: 'keyword' },
  { label: 'Fin', type: 'keyword' },
  { label: 'Entier', type: 'type' },
  { label: 'Réel', type: 'type' },
  { label: 'Chaîne', type: 'type' },
  { label: 'Caractère', type: 'type' },
  { label: 'Booléen', type: 'type' },
  { label: 'Tableau[1..10] de Entier', type: 'type' },
  { label: 'Ecrire()', type: 'function', apply: 'Ecrire()' },
  { label: 'Lire()', type: 'function', apply: 'Lire()' },
  { label: 'Si ... Alors', type: 'keyword', apply: 'Si  Alors\n  \nFinSi' },
  { label: 'SinonSi', type: 'keyword' },
  { label: 'Sinon', type: 'keyword' },
  { label: 'FinSi', type: 'keyword' },
  { label: 'Selon', type: 'keyword' },
  { label: 'FinSelon', type: 'keyword' },
  { label: 'Pour i De 1 A N Faire', type: 'keyword', apply: 'Pour i De 1 A 10 Faire\n  \nFinPour' },
  { label: 'FinPour', type: 'keyword' },
  { label: 'TantQue', type: 'keyword', apply: 'TantQue  Faire\n  \nFinTantQue' },
  { label: 'FinTantQue', type: 'keyword' },
  { label: 'Répéter', type: 'keyword', apply: "Répéter\n  \nJusqu'à " },
  { label: "Jusqu'à", type: 'keyword' },
  { label: 'Fonction', type: 'keyword' },
  { label: 'FinFonction', type: 'keyword' },
  { label: 'Procédure', type: 'keyword' },
  { label: 'FinProcédure', type: 'keyword' },
  { label: 'Retourner', type: 'keyword' },
  { label: 'Vrai', type: 'constant' },
  { label: 'Faux', type: 'constant' },
  { label: 'Racine()', type: 'function', apply: 'Racine()' },
  { label: 'Abs()', type: 'function', apply: 'Abs()' },
  { label: 'Arrondi()', type: 'function', apply: 'Arrondi()' },
  { label: 'Longueur()', type: 'function', apply: 'Longueur()' },
  { label: 'Majuscule()', type: 'function', apply: 'Majuscule()' },
  { label: 'Minuscule()', type: 'function', apply: 'Minuscule()' },
  { label: 'Alea()', type: 'function', apply: 'Alea(1, 100)' },
];

function algoCompletionSource(context: CompletionContext) {
  const word = context.matchBefore(/[a-zA-ZÀ-ÿ_]+/);
  if (!word || (word.from === word.to && !context.explicit)) return null;
  return {
    from: word.from,
    options: ALGO_COMPLETIONS,
    validFor: /^[a-zA-ZÀ-ÿ_]*$/,
  };
}

export const algoAutocomplete = autocompletion({
  override: [algoCompletionSource],
});
