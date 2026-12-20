import { useEffect, useRef, useState } from 'react';
import { CornerDownLeft, Trash2 } from 'lucide-react';

export interface ConsoleEntry {
  id: number;
  kind: 'output' | 'input' | 'error' | 'system';
  text: string;
}

interface ConsolePanelProps {
  entries: ConsoleEntry[];
  pendingPrompt: string | null;
  onSubmitInput: (value: string) => void;
  onClear: () => void;
}

export function ConsolePanel({
  entries,
  pendingPrompt,
  onSubmitInput,
  onClear,
}: ConsolePanelProps) {
  const [inputValue, setInputValue] = useState('');
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [entries, pendingPrompt]);

  useEffect(() => {
    if (pendingPrompt !== null) {
      inputRef.current?.focus();
    }
  }, [pendingPrompt]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pendingPrompt === null) return;
    onSubmitInput(inputValue);
    setInputValue('');
  };

  return (
    <div className="panel console-panel">
      <div className="panel-header">
        <span>Console</span>
        <button className="icon-btn" onClick={onClear} title="Effacer la console" type="button">
          <Trash2 size={15} />
        </button>
      </div>
      <div className="console-body">
        {entries.length === 0 && pendingPrompt === null && (
          <div className="console-empty">
            Appuyez sur <strong>Exécuter</strong> (ou <code>F5</code>) pour lancer votre algorithme.
          </div>
        )}
        {entries.map((entry) => (
          <div key={entry.id} className={`console-line console-${entry.kind}`}>
            {entry.text}
          </div>
        ))}
        {pendingPrompt !== null && (
          <form className="console-input-row" onSubmit={handleSubmit}>
            <span className="console-prompt">{pendingPrompt}</span>
            <input
              ref={inputRef}
              className="console-input"
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Saisissez une valeur…"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
            />
            <button className="console-send-btn" type="submit" title="Valider">
              <CornerDownLeft size={16} />
            </button>
          </form>
        )}
        <div ref={endRef} />
      </div>
    </div>
  );
}
