export type PrimitiveType = 'entier' | 'reel' | 'chaine' | 'caractere' | 'booleen';

export interface ArrayRange {
  low: Expr;
  high: Expr;
}

export type TypeSpec =
  | { kind: 'primitive'; name: PrimitiveType }
  | { kind: 'named'; name: string }
  | { kind: 'array'; ranges: ArrayRange[]; elementType: TypeSpec };

export interface FieldDecl {
  name: string;
  type: TypeSpec;
  line: number;
}

export interface RecordDef {
  name: string;
  fields: FieldDecl[];
  line: number;
}

export interface ConstDecl {
  name: string;
  value: Expr;
  line: number;
}

export interface VarDecl {
  names: string[];
  type: TypeSpec;
  line: number;
}

export interface ParamDecl {
  name: string;
  type: TypeSpec;
  byRef: boolean;
  line: number;
}

export interface SubprogramDef {
  kind: 'fonction' | 'procedure';
  name: string;
  params: ParamDecl[];
  returnType?: TypeSpec;
  variables: VarDecl[];
  body: Stmt[];
  line: number;
}

export interface Program {
  name: string;
  types: RecordDef[];
  constants: ConstDecl[];
  variables: VarDecl[];
  subprograms: SubprogramDef[];
  body: Stmt[];
}

export type Stmt =
  | { kind: 'assign'; target: LValue; value: Expr; line: number }
  | { kind: 'write'; args: Expr[]; newline: boolean; line: number }
  | { kind: 'read'; targets: LValue[]; line: number }
  | {
      kind: 'if';
      branches: { cond: Expr; body: Stmt[]; line: number }[];
      elseBody: Stmt[];
      line: number;
    }
  | {
      kind: 'switch';
      expr: Expr;
      cases: { values: Expr[]; body: Stmt[]; line: number }[];
      elseBody: Stmt[];
      line: number;
    }
  | {
      kind: 'for';
      varName: string;
      start: Expr;
      end: Expr;
      step?: Expr;
      body: Stmt[];
      line: number;
    }
  | { kind: 'while'; cond: Expr; body: Stmt[]; line: number }
  | { kind: 'repeat'; body: Stmt[]; cond: Expr; line: number }
  | { kind: 'call'; name: string; args: Expr[]; line: number }
  | { kind: 'return'; value?: Expr; line: number };

export type LValue =
  | { kind: 'ident'; name: string; line: number }
  | { kind: 'index'; target: LValue; indices: Expr[]; line: number }
  | { kind: 'member'; target: LValue; field: string; line: number };

export type Expr =
  | { kind: 'number'; value: number; isFloat: boolean; line: number }
  | { kind: 'string'; value: string; line: number }
  | { kind: 'char'; value: string; line: number }
  | { kind: 'bool'; value: boolean; line: number }
  | { kind: 'ident'; name: string; line: number }
  | { kind: 'index'; target: Expr; indices: Expr[]; line: number }
  | { kind: 'member'; target: Expr; field: string; line: number }
  | { kind: 'unary'; op: '-' | '+' | 'NON'; expr: Expr; line: number }
  | {
      kind: 'binary';
      op:
        | '+'
        | '-'
        | '*'
        | '/'
        | 'DIV'
        | 'MOD'
        | '^'
        | '='
        | '<>'
        | '<'
        | '<='
        | '>'
        | '>='
        | 'ET'
        | 'OU';
      left: Expr;
      right: Expr;
      line: number;
    }
  | { kind: 'call'; name: string; args: Expr[]; line: number };
