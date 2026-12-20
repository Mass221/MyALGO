export type TokenType =
  | 'EOF'
  | 'NEWLINE'
  | 'IDENT'
  | 'NUMBER'
  | 'STRING'
  | 'CHAR'
  // Keywords - structure
  | 'ALGORITHME'
  | 'CONSTANTES'
  | 'VARIABLES'
  | 'TYPES'
  | 'ENREGISTREMENT'
  | 'FINENREGISTREMENT'
  | 'DEBUT'
  | 'FIN'
  | 'FONCTION'
  | 'FINFONCTION'
  | 'PROCEDURE'
  | 'FINPROCEDURE'
  | 'RETOURNER'
  // Types
  | 'T_ENTIER'
  | 'T_REEL'
  | 'T_CHAINE'
  | 'T_CARACTERE'
  | 'T_BOOLEEN'
  | 'TABLEAU'
  | 'DE'
  // Control flow
  | 'SI'
  | 'ALORS'
  | 'SINON'
  | 'SINONSI'
  | 'FINSI'
  | 'SELON'
  | 'CAS'
  | 'FINSELON'
  | 'POUR'
  | 'A'
  | 'PAS'
  | 'FAIRE'
  | 'FINPOUR'
  | 'TANTQUE'
  | 'FINTANTQUE'
  | 'REPETER'
  | 'JUSQUA'
  // Booleans / logic
  | 'VRAI'
  | 'FAUX'
  | 'ET'
  | 'OU'
  | 'NON'
  // Arithmetic keywords
  | 'DIV'
  | 'MOD'
  // Operators
  | 'ASSIGN'    // <- ← :=
  | 'PLUS'
  | 'MINUS'
  | 'STAR'
  | 'SLASH'
  | 'CARET'
  | 'PERCENT'
  | 'EQ'
  | 'NEQ'
  | 'LT'
  | 'LTE'
  | 'GT'
  | 'GTE'
  // Punctuation
  | 'LPAREN'
  | 'RPAREN'
  | 'LBRACKET'
  | 'RBRACKET'
  | 'COMMA'
  | 'COLON'
  | 'SEMICOLON'
  | 'DOT'
  | 'DOTDOT';

export interface Token {
  type: TokenType;
  value: string;
  line: number;
  col: number;
}

export function normalizeWord(word: string): string {
  return word
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export const KEYWORDS: Record<string, TokenType> = {
  algorithme: 'ALGORITHME',
  algo: 'ALGORITHME',
  constantes: 'CONSTANTES',
  constante: 'CONSTANTES',
  const: 'CONSTANTES',
  variables: 'VARIABLES',
  variable: 'VARIABLES',
  var: 'VARIABLES',
  types: 'TYPES',
  type: 'TYPES',
  enregistrement: 'ENREGISTREMENT',
  structure: 'ENREGISTREMENT',
  finenregistrement: 'FINENREGISTREMENT',
  finstructure: 'FINENREGISTREMENT',
  debut: 'DEBUT',
  fin: 'FIN',
  fonction: 'FONCTION',
  finfonction: 'FINFONCTION',
  procedure: 'PROCEDURE',
  finprocedure: 'FINPROCEDURE',
  retourner: 'RETOURNER',
  retourne: 'RETOURNER',

  entier: 'T_ENTIER',
  reel: 'T_REEL',
  chaine: 'T_CHAINE',
  caractere: 'T_CARACTERE',
  booleen: 'T_BOOLEEN',
  tableau: 'TABLEAU',
  de: 'DE',

  si: 'SI',
  alors: 'ALORS',
  sinon: 'SINON',
  sinonsi: 'SINONSI',
  finsi: 'FINSI',
  selon: 'SELON',
  cas: 'CAS',
  finselon: 'FINSELON',
  pour: 'POUR',
  a: 'A',
  pas: 'PAS',
  faire: 'FAIRE',
  finpour: 'FINPOUR',
  tantque: 'TANTQUE',
  fintantque: 'FINTANTQUE',
  repeter: 'REPETER',
  jusqua: 'JUSQUA',

  vrai: 'VRAI',
  faux: 'FAUX',
  et: 'ET',
  ou: 'OU',
  non: 'NON',
  div: 'DIV',
  mod: 'MOD',
};
