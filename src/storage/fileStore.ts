import { EXAMPLES } from '../data/examples';

export interface AlgoFile {
  id: string;
  name: string;
  code: string;
  updatedAt: number;
}

const STORAGE_KEY = 'myalgo_files_v1';
const ACTIVE_KEY = 'myalgo_active_file_v1';

export function loadFiles(): AlgoFile[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AlgoFile[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Ignore storage errors
  }
  return [
    {
      id: 'default-hello',
      name: 'bonjour.algo',
      code: EXAMPLES[0].code,
      updatedAt: Date.now(),
    },
  ];
}

export function saveFiles(files: AlgoFile[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(files));
  } catch {
    // Ignore quota errors
  }
}

export function loadActiveFileId(files: AlgoFile[]): string {
  try {
    const saved = localStorage.getItem(ACTIVE_KEY);
    if (saved && files.some((f) => f.id === saved)) return saved;
  } catch {
    // Ignore
  }
  return files[0]?.id ?? '';
}

export function saveActiveFileId(id: string): void {
  try {
    localStorage.setItem(ACTIVE_KEY, id);
  } catch {
    // Ignore
  }
}

export function createNewFile(name = 'nouveau.algo', code?: string): AlgoFile {
  return {
    id: `file-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: name.endsWith('.algo') ? name : `${name}.algo`,
    code:
      code ??
      `Algorithme Nouveau
Variables
  
Début
  Ecrire("Hello MyALGO !")
Fin
`,
    updatedAt: Date.now(),
  };
}

export function downloadAlgoFile(file: AlgoFile): void {
  const blob = new Blob([file.code], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name.endsWith('.algo') ? file.name : `${file.name}.algo`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
