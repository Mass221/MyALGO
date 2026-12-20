import { Download, FileCode, FilePlus, Trash2, Upload, BookOpen } from 'lucide-react';
import { useRef } from 'react';
import { EXAMPLES, type AlgoExample } from '../data/examples';
import type { AlgoFile } from '../storage/fileStore';

interface FileDrawerProps {
  files: AlgoFile[];
  activeFileId: string;
  onSelectFile: (id: string) => void;
  onNewFile: () => void;
  onDeleteFile: (id: string) => void;
  onExportFile: (file: AlgoFile) => void;
  onImportFile: (name: string, code: string) => void;
  onLoadExample: (example: AlgoExample) => void;
}

export function FileDrawer({
  files,
  activeFileId,
  onSelectFile,
  onNewFile,
  onDeleteFile,
  onExportFile,
  onImportFile,
  onLoadExample,
}: FileDrawerProps) {
  const importRef = useRef<HTMLInputElement>(null);

  const handleImportChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      onImportFile(file.name, String(reader.result ?? ''));
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="panel files-panel">
      <div className="panel-header">
        <span>Fichiers .algo</span>
        <div className="header-actions">
          <button className="icon-btn" onClick={onNewFile} title="Nouveau fichier" type="button">
            <FilePlus size={15} />
          </button>
          <button
            className="icon-btn"
            onClick={() => importRef.current?.click()}
            title="Importer un .algo"
            type="button"
          >
            <Upload size={15} />
          </button>
          <input
            ref={importRef}
            type="file"
            accept=".algo,.txt"
            style={{ display: 'none' }}
            onChange={handleImportChange}
          />
        </div>
      </div>

      <div className="files-body">
        <div className="file-list">
          {files.map((file) => (
            <div
              key={file.id}
              className={`file-item ${file.id === activeFileId ? 'active' : ''}`}
              onClick={() => onSelectFile(file.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && onSelectFile(file.id)}
            >
              <FileCode size={15} className="file-icon" />
              <span className="file-name">{file.name}</span>
              <div className="file-item-actions" onClick={(e) => e.stopPropagation()}>
                <button
                  className="icon-btn"
                  onClick={() => onExportFile(file)}
                  title="Télécharger"
                  type="button"
                >
                  <Download size={13} />
                </button>
                {files.length > 1 && (
                  <button
                    className="icon-btn danger"
                    onClick={() => onDeleteFile(file.id)}
                    title="Supprimer"
                    type="button"
                  >
                    <Trash2 size={13} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="examples-section">
          <div className="section-label examples-title">
            <BookOpen size={13} />
            <span>Exemples intégrés</span>
          </div>
          <div className="examples-list">
            {EXAMPLES.map((ex) => (
              <button
                key={ex.id}
                className="example-item"
                onClick={() => onLoadExample(ex)}
                type="button"
              >
                <span className="example-name">{ex.title}</span>
                <span className="example-cat">{ex.category}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
