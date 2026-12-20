export type AlgoErrorKind = 'Lexical' | 'Syntaxe' | 'Exécution';

export class AlgoError extends Error {
  public readonly kind: AlgoErrorKind;
  public readonly line: number;
  public readonly col: number;

  constructor(kind: AlgoErrorKind, message: string, line: number, col = 1) {
    super(`Ligne ${line} (${kind}) : ${message}`);
    this.name = 'AlgoError';
    this.kind = kind;
    this.line = line;
    this.col = col;
  }
}

export class AlgoAbortError extends Error {
  constructor(message = 'Exécution interrompue.') {
    super(message);
    this.name = 'AlgoAbortError';
  }
}

export class AlgoReturnSignal {
  public readonly value: unknown;
  constructor(value: unknown) {
    this.value = value;
  }
}
