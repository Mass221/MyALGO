import type { CursorDirection } from '../editor/AlgoEditor';

interface MobileSymbolBarProps {
  onInsert: (text: string) => void;
  onIndent: () => void;
  onMoveCursor: (dir: CursorDirection) => void;
}

const SYMBOLS = [
  { label: '←', insert: ' <- ' },
  { label: '≤', insert: ' <= ' },
  { label: '≥', insert: ' >= ' },
  { label: '≠', insert: ' <> ' },
  { label: '(', insert: '(' },
  { label: ')', insert: ')' },
  { label: '[', insert: '[' },
  { label: ']', insert: ']' },
  { label: '"', insert: '"' },
  { label: ':', insert: ' : ' },
  { label: 'Ecrire', insert: 'Ecrire(' },
  { label: 'Lire', insert: 'Lire(' },
  { label: 'Si', insert: 'Si  Alors\n  \nFinSi' },
  { label: 'Sinon', insert: 'Sinon\n  ' },
  { label: 'Pour', insert: 'Pour i De 1 A 10 Faire\n  \nFinPour' },
  { label: 'TantQue', insert: 'TantQue  Faire\n  \nFinTantQue' },
  { label: 'Répéter', insert: "Répéter\n  \nJusqu'à " },
];

export function MobileSymbolBar({ onInsert, onIndent, onMoveCursor }: MobileSymbolBarProps) {
  return (
    <div className="symbol-bar" role="toolbar" aria-label="Symboles rapides et navigation">
      <button
        type="button"
        className="symbol-btn symbol-btn-nav"
        title="Tabulation"
        onMouseDown={(e) => {
          e.preventDefault();
          onIndent();
        }}
      >
        ⇥
      </button>
      <button
        type="button"
        className="symbol-btn symbol-btn-nav"
        title="Curseur à gauche"
        onMouseDown={(e) => {
          e.preventDefault();
          onMoveCursor('left');
        }}
      >
        ◀
      </button>
      <button
        type="button"
        className="symbol-btn symbol-btn-nav"
        title="Curseur en haut"
        onMouseDown={(e) => {
          e.preventDefault();
          onMoveCursor('up');
        }}
      >
        ▲
      </button>
      <button
        type="button"
        className="symbol-btn symbol-btn-nav"
        title="Curseur en bas"
        onMouseDown={(e) => {
          e.preventDefault();
          onMoveCursor('down');
        }}
      >
        ▼
      </button>
      <button
        type="button"
        className="symbol-btn symbol-btn-nav"
        title="Curseur à droite"
        onMouseDown={(e) => {
          e.preventDefault();
          onMoveCursor('right');
        }}
      >
        ▶
      </button>
      <span className="symbol-sep" aria-hidden="true" />
      {SYMBOLS.map((s) => (
        <button
          key={s.label}
          type="button"
          className="symbol-btn"
          onMouseDown={(e) => {
            e.preventDefault();
            onInsert(s.insert);
          }}
        >
          {s.label}
        </button>
      ))}
    </div>
  );
}
