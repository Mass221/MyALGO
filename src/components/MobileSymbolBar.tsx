interface MobileSymbolBarProps {
  onInsert: (text: string) => void;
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

export function MobileSymbolBar({ onInsert }: MobileSymbolBarProps) {
  return (
    <div className="symbol-bar" role="toolbar" aria-label="Symboles rapides">
      {SYMBOLS.map((s) => (
        <button
          key={s.label}
          type="button"
          className="symbol-btn"
          onMouseDown={(e) => {
            e.preventDefault(); // Keep keyboard / editor focus on mobile
            onInsert(s.insert);
          }}
        >
          {s.label}
        </button>
      ))}
    </div>
  );
}
