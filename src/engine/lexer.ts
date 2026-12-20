import { AlgoError } from './errors';
import { KEYWORDS, normalizeWord, type Token, type TokenType } from './tokens';

function isAlpha(ch: string): boolean {
  return /[a-zA-ZÀ-ÿ_]/.test(ch);
}

function isAlphaNum(ch: string): boolean {
  return /[a-zA-ZÀ-ÿ0-9_]/.test(ch);
}

function isDigit(ch: string): boolean {
  return ch >= '0' && ch <= '9';
}

export function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  let line = 1;
  let col = 1;

  const advance = (): string => {
    const ch = source[i++];
    if (ch === '\n') {
      line++;
      col = 1;
    } else {
      col++;
    }
    return ch;
  };

  const peek = (offset = 0): string => source[i + offset] ?? '';

  const push = (type: TokenType, value: string, startLine: number, startCol: number) => {
    tokens.push({ type, value, line: startLine, col: startCol });
  };

  while (i < source.length) {
    const ch = peek();

    // Ignore carriage return, spaces, tabs
    if (ch === '\r' || ch === ' ' || ch === '\t') {
      advance();
      continue;
    }

    // Newline (collapse consecutive newlines)
    if (ch === '\n') {
      const startLine = line;
      const startCol = col;
      advance();
      if (tokens.length > 0 && tokens[tokens.length - 1].type !== 'NEWLINE') {
        push('NEWLINE', '\n', startLine, startCol);
      }
      continue;
    }

    // Comments: // or /* ... */
    if (ch === '/' && peek(1) === '/') {
      while (i < source.length && peek() !== '\n') advance();
      continue;
    }
    if (ch === '/' && peek(1) === '*') {
      const startLine = line;
      const startCol = col;
      advance();
      advance();
      while (i < source.length && !(peek() === '*' && peek(1) === '/')) {
        advance();
      }
      if (i >= source.length) {
        throw new AlgoError('Lexical', 'Commentaire /* non fermé.', startLine, startCol);
      }
      advance();
      advance();
      continue;
    }

    const startLine = line;
    const startCol = col;

    // Strings: "..."
    if (ch === '"') {
      advance();
      let str = '';
      while (i < source.length && peek() !== '"') {
        if (peek() === '\\') {
          advance();
          const esc = advance();
          if (esc === 'n') str += '\n';
          else if (esc === 't') str += '\t';
          else if (esc === '"') str += '"';
          else if (esc === '\\') str += '\\';
          else str += esc;
        } else if (peek() === '\n') {
          throw new AlgoError('Lexical', 'Chaîne de caractères non fermée.', startLine, startCol);
        } else {
          str += advance();
        }
      }
      if (peek() !== '"') {
        throw new AlgoError('Lexical', 'Chaîne de caractères non fermée.', startLine, startCol);
      }
      advance();
      push('STRING', str, startLine, startCol);
      continue;
    }

    // Char literal: 'a'
    if (ch === "'") {
      advance();
      let charVal = '';
      if (peek() === '\\') {
        advance();
        const esc = advance();
        if (esc === 'n') charVal = '\n';
        else if (esc === 't') charVal = '\t';
        else charVal = esc;
      } else if (peek() !== "'" && peek() !== '\n' && i < source.length) {
        charVal = advance();
      }
      if (peek() !== "'") {
        throw new AlgoError('Lexical', "Caractère littéral non fermé (utilisez des guillemets doubles \"...\" pour les chaînes).", startLine, startCol);
      }
      advance();
      push('CHAR', charVal, startLine, startCol);
      continue;
    }

    // Numbers: integer or float
    if (isDigit(ch)) {
      let num = '';
      while (isDigit(peek())) num += advance();
      if (peek() === '.' && isDigit(peek(1))) {
        num += advance(); // '.'
        while (isDigit(peek())) num += advance();
      }
      push('NUMBER', num, startLine, startCol);
      continue;
    }

    // Identifiers and keywords (including "jusqu'à" / "jusqu'a")
    if (isAlpha(ch)) {
      let word = '';
      while (isAlphaNum(peek())) word += advance();

      const norm = normalizeWord(word);

      // Handle jusqu'à / jusqu'a
      if (norm === 'jusqu' && peek() === "'") {
        const savedI = i;
        const savedLine = line;
        const savedCol = col;
        advance(); // '
        if (normalizeWord(peek()) === 'a' && !isAlphaNum(peek(1))) {
          const next = advance();
          push('JUSQUA', word + "'" + next, startLine, startCol);
          continue;
        }
        i = savedI;
        line = savedLine;
        col = savedCol;
      }

      const kw = KEYWORDS[norm];
      if (kw) {
        push(kw, word, startLine, startCol);
      } else {
        push('IDENT', word, startLine, startCol);
      }
      continue;
    }

    // Multi-char & unicode operators
    if (ch === '←') {
      advance();
      push('ASSIGN', '←', startLine, startCol);
      continue;
    }
    if (ch === '≤') {
      advance();
      push('LTE', '≤', startLine, startCol);
      continue;
    }
    if (ch === '≥') {
      advance();
      push('GTE', '≥', startLine, startCol);
      continue;
    }
    if (ch === '≠') {
      advance();
      push('NEQ', '≠', startLine, startCol);
      continue;
    }
    if (ch === '<') {
      advance();
      if (peek() === '-') {
        advance();
        push('ASSIGN', '<-', startLine, startCol);
      } else if (peek() === '=') {
        advance();
        push('LTE', '<=', startLine, startCol);
      } else if (peek() === '>') {
        advance();
        push('NEQ', '<>', startLine, startCol);
      } else {
        push('LT', '<', startLine, startCol);
      }
      continue;
    }
    if (ch === '>') {
      advance();
      if (peek() === '=') {
        advance();
        push('GTE', '>=', startLine, startCol);
      } else {
        push('GT', '>', startLine, startCol);
      }
      continue;
    }
    if (ch === '!' && peek(1) === '=') {
      advance();
      advance();
      push('NEQ', '!=', startLine, startCol);
      continue;
    }
    if (ch === ':' && peek(1) === '=') {
      advance();
      advance();
      push('ASSIGN', ':=', startLine, startCol);
      continue;
    }
    if (ch === '.' && peek(1) === '.') {
      advance();
      advance();
      push('DOTDOT', '..', startLine, startCol);
      continue;
    }

    // Single-char tokens
    advance();
    switch (ch) {
      case '+': push('PLUS', '+', startLine, startCol); break;
      case '-': push('MINUS', '-', startLine, startCol); break;
      case '*': push('STAR', '*', startLine, startCol); break;
      case '/': push('SLASH', '/', startLine, startCol); break;
      case '^': push('CARET', '^', startLine, startCol); break;
      case '%': push('PERCENT', '%', startLine, startCol); break;
      case '=': push('EQ', '=', startLine, startCol); break;
      case '(': push('LPAREN', '(', startLine, startCol); break;
      case ')': push('RPAREN', ')', startLine, startCol); break;
      case '[': push('LBRACKET', '[', startLine, startCol); break;
      case ']': push('RBRACKET', ']', startLine, startCol); break;
      case ',': push('COMMA', ',', startLine, startCol); break;
      case ':': push('COLON', ':', startLine, startCol); break;
      case ';': push('SEMICOLON', ';', startLine, startCol); break;
      case '.': push('DOT', '.', startLine, startCol); break;
      default:
        throw new AlgoError('Lexical', `Caractère inattendu '${ch}'.`, startLine, startCol);
    }
  }

  push('EOF', '', line, col);
  return tokens;
}
