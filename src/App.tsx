import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bug,
  Code2,
  FolderOpen,
  Moon,
  Pause,
  Play,
  Square,
  StepForward,
  Sun,
  Terminal,
  Layers,
  PanelLeft,
} from 'lucide-react';
import { ConsolePanel, type ConsoleEntry } from './components/ConsolePanel';
import { FileDrawer } from './components/FileDrawer';
import { MobileSymbolBar } from './components/MobileSymbolBar';
import { VariablesPanel } from './components/VariablesPanel';
import type { AlgoExample } from './data/examples';
import { AlgoEditor, type AlgoEditorHandle } from './editor/AlgoEditor';
import {
  AlgoAbortError,
  AlgoError,
  compileAlgo,
  Interpreter,
  type StepSnapshot,
  type VariableSnapshot,
} from './engine';
import {
  createNewFile,
  downloadAlgoFile,
  loadActiveFileId,
  loadFiles,
  saveActiveFileId,
  saveFiles,
  type AlgoFile,
} from './storage/fileStore';

type MobileTab = 'code' | 'console' | 'vars' | 'files';
type RunStatus = 'idle' | 'running' | 'paused';

export function App() {
  const [files, setFiles] = useState<AlgoFile[]>(() => loadFiles());
  const [activeFileId, setActiveFileId] = useState<string>(() => loadActiveFileId(loadFiles()));
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      return (localStorage.getItem('myalgo_theme') as 'dark' | 'light') || 'dark';
    } catch {
      return 'dark';
    }
  });
  const [showSidebar, setShowSidebar] = useState(true);
  const [mobileTab, setMobileTab] = useState<MobileTab>('code');

  const [consoleEntries, setConsoleEntries] = useState<ConsoleEntry[]>([]);
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null);
  const [status, setStatus] = useState<RunStatus>('idle');
  const [activeLine, setActiveLine] = useState<number | null>(null);
  const [variables, setVariables] = useState<VariableSnapshot[]>([]);
  const [callStack, setCallStack] = useState<string[]>([]);
  const [stepCount, setStepCount] = useState(0);
  const [breakpoints, setBreakpoints] = useState<Set<number>>(() => new Set());

  const editorRef = useRef<AlgoEditorHandle>(null);
  const entryIdRef = useRef(1);
  const abortRef = useRef<AbortController | null>(null);
  const inputResolverRef = useRef<((val: string) => void) | null>(null);
  const stepResolverRef = useRef<(() => void) | null>(null);
  const stepModeRef = useRef(false);
  const pausedRef = useRef(false);
  const breakpointsRef = useRef(breakpoints);

  breakpointsRef.current = breakpoints;

  const activeFile = files.find((f) => f.id === activeFileId) ?? files[0];

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('myalgo_theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    saveFiles(files);
  }, [files]);

  useEffect(() => {
    saveActiveFileId(activeFileId);
  }, [activeFileId]);

  const appendConsole = useCallback((kind: ConsoleEntry['kind'], text: string) => {
    setConsoleEntries((prev) => [...prev, { id: entryIdRef.current++, kind, text }]);
  }, []);

  const updateActiveCode = useCallback(
    (code: string) => {
      setFiles((prev) =>
        prev.map((f) => (f.id === activeFile.id ? { ...f, code, updatedAt: Date.now() } : f))
      );
    },
    [activeFile.id]
  );

  const toggleBreakpoint = useCallback((line: number) => {
    setBreakpoints((prev) => {
      const next = new Set(prev);
      if (next.has(line)) next.delete(line);
      else next.add(line);
      return next;
    });
  }, []);

  const stopExecution = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    if (inputResolverRef.current) {
      inputResolverRef.current('');
      inputResolverRef.current = null;
    }
    if (stepResolverRef.current) {
      stepResolverRef.current();
      stepResolverRef.current = null;
    }
    setPendingPrompt(null);
    pausedRef.current = false;
    stepModeRef.current = false;
    setStatus('idle');
    setActiveLine(null);
  }, []);

  const resumeRun = useCallback(() => {
    stepModeRef.current = false;
    pausedRef.current = false;
    setStatus('running');
    if (stepResolverRef.current) {
      const r = stepResolverRef.current;
      stepResolverRef.current = null;
      r();
    }
  }, []);

  const stepNext = useCallback(() => {
    stepModeRef.current = true;
    pausedRef.current = false;
    setStatus('running');
    if (stepResolverRef.current) {
      const r = stepResolverRef.current;
      stepResolverRef.current = null;
      r();
    }
  }, []);

  const pauseRun = useCallback(() => {
    pausedRef.current = true;
    setStatus('paused');
  }, []);

  const startExecution = useCallback(
    async (debugMode: boolean) => {
      if (status !== 'idle') {
        if (status === 'paused' && !debugMode) {
          resumeRun();
        } else if (status === 'paused' && debugMode) {
          stepNext();
        }
        return;
      }

      const source = activeFile.code;
      setConsoleEntries([]);
      setVariables([]);
      setCallStack([]);
      setStepCount(0);
      setActiveLine(null);

      // On mobile, switch to Console when running normally
      if (!debugMode && window.innerWidth < 900) {
        setMobileTab('console');
      }

      let program;
      try {
        program = compileAlgo(source);
      } catch (err) {
        if (err instanceof AlgoError) {
          appendConsole('error', err.message);
          setActiveLine(err.line);
        } else {
          appendConsole('error', String(err));
        }
        setMobileTab('console');
        return;
      }

      const controller = new AbortController();
      abortRef.current = controller;
      stepModeRef.current = debugMode;
      pausedRef.current = false;
      setStatus('running');

      const interpreter = new Interpreter(program, {
        signal: controller.signal,
        onOutput: (text) => {
          appendConsole('output', text);
        },
        onInput: async (prompt) => {
          if (window.innerWidth < 900) {
            setMobileTab('console');
          }
          setPendingPrompt(prompt);
          return new Promise<string>((resolve) => {
            inputResolverRef.current = (val: string) => {
              setPendingPrompt(null);
              appendConsole('input', `${prompt} ${val}`);
              resolve(val);
            };
          });
        },
        onStep: async (snap: StepSnapshot) => {
          const hitBreakpoint = breakpointsRef.current.has(snap.line);
          if (stepModeRef.current || pausedRef.current || hitBreakpoint) {
            setActiveLine(snap.line);
            setVariables(snap.variables);
            setCallStack(snap.callStack);
            setStepCount(snap.stepCount);
            setStatus('paused');
            pausedRef.current = true;
            await new Promise<void>((resolve) => {
              stepResolverRef.current = resolve;
            });
          } else if (snap.stepCount % 25 === 0) {
            setVariables(snap.variables);
            setStepCount(snap.stepCount);
          }
        },
      });

      const startTime = performance.now();
      try {
        const res = await interpreter.run();
        const elapsed = Math.round(performance.now() - startTime);
        setVariables(res.variables);
        setStepCount(res.steps);
        setActiveLine(null);
        appendConsole('system', `✓ Exécution terminée (${res.steps} étape(s), ${elapsed} ms)`);
      } catch (err) {
        if (err instanceof AlgoAbortError) {
          appendConsole('system', '■ Exécution arrêtée par l’utilisateur.');
        } else if (err instanceof AlgoError) {
          appendConsole('error', err.message);
          setActiveLine(err.line);
        } else {
          appendConsole('error', `Erreur : ${String(err)}`);
        }
      } finally {
        abortRef.current = null;
        inputResolverRef.current = null;
        stepResolverRef.current = null;
        setPendingPrompt(null);
        setStatus('idle');
      }
    },
    [activeFile.code, appendConsole, resumeRun, status, stepNext]
  );

  // Keyboard shortcuts for PC
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F5' && !e.shiftKey) {
        e.preventDefault();
        startExecution(false);
      } else if (e.key === 'F5' && e.shiftKey) {
        e.preventDefault();
        stopExecution();
      } else if (e.key === 'F10') {
        e.preventDefault();
        startExecution(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [startExecution, stopExecution]);

  const handleSubmitInput = useCallback((value: string) => {
    const resolver = inputResolverRef.current;
    inputResolverRef.current = null;
    if (resolver) resolver(value);
  }, []);

  const handleNewFile = () => {
    const rawName = window.prompt('Nom du nouveau fichier (.algo) :', `algo_${files.length + 1}.algo`);
    if (!rawName) return;
    const f = createNewFile(rawName.trim());
    setFiles((prev) => [...prev, f]);
    setActiveFileId(f.id);
    setMobileTab('code');
  };

  const handleDeleteFile = (id: string) => {
    setFiles((prev) => {
      const next = prev.filter((f) => f.id !== id);
      if (activeFileId === id && next[0]) setActiveFileId(next[0].id);
      return next;
    });
  };

  const handleImportFile = (name: string, code: string) => {
    const f = createNewFile(name, code);
    setFiles((prev) => [...prev, f]);
    setActiveFileId(f.id);
    setMobileTab('code');
  };

  const handleLoadExample = (ex: AlgoExample) => {
    const existing = files.find((f) => f.name === `${ex.id}.algo`);
    if (existing) {
      setActiveFileId(existing.id);
    } else {
      const f = createNewFile(`${ex.id}.algo`, ex.code);
      setFiles((prev) => [...prev, f]);
      setActiveFileId(f.id);
    }
    setMobileTab('code');
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-left">
          <button
            className="icon-btn desktop-only"
            onClick={() => setShowSidebar((v) => !v)}
            title="Afficher / masquer les fichiers"
            type="button"
          >
            <PanelLeft size={18} />
          </button>
          <div className="brand">
            <span className="brand-badge">λ</span>
            <span className="brand-name">MyALGO</span>
          </div>
          <span className="active-filename">{activeFile.name}</span>
        </div>

        <div className="topbar-actions">
          {status === 'idle' && (
            <>
              <button
                className="btn btn-primary"
                onClick={() => startExecution(false)}
                title="Exécuter (F5)"
                type="button"
              >
                <Play size={15} />
                <span>Exécuter</span>
              </button>
              <button
                className="btn btn-secondary"
                onClick={() => startExecution(true)}
                title="Déboguer pas à pas (F10)"
                type="button"
              >
                <Bug size={15} />
                <span className="hide-xs">Pas à pas</span>
              </button>
            </>
          )}

          {status === 'running' && (
            <>
              <button className="btn btn-secondary" onClick={pauseRun} type="button">
                <Pause size={15} />
                <span className="hide-xs">Pause</span>
              </button>
              <button className="btn btn-danger" onClick={stopExecution} title="Arrêter (Shift+F5)" type="button">
                <Square size={14} />
                <span className="hide-xs">Stop</span>
              </button>
            </>
          )}

          {status === 'paused' && (
            <>
              <button className="btn btn-primary" onClick={resumeRun} title="Continuer" type="button">
                <Play size={15} />
                <span className="hide-xs">Continuer</span>
              </button>
              <button className="btn btn-secondary" onClick={stepNext} title="Ligne suivante (F10)" type="button">
                <StepForward size={15} />
                <span className="hide-xs">Suivant</span>
              </button>
              <button className="btn btn-danger" onClick={stopExecution} title="Arrêter (Shift+F5)" type="button">
                <Square size={14} />
              </button>
            </>
          )}

          <button
            className="icon-btn theme-btn"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            title="Changer de thème"
            type="button"
          >
            {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </button>
        </div>
      </header>

      <main className={`workspace mobile-tab-${mobileTab} ${showSidebar ? '' : 'sidebar-hidden'}`}>
        <aside className="pane pane-files">
          <FileDrawer
            files={files}
            activeFileId={activeFile.id}
            onSelectFile={(id) => {
              setActiveFileId(id);
              setMobileTab('code');
            }}
            onNewFile={handleNewFile}
            onDeleteFile={handleDeleteFile}
            onExportFile={downloadAlgoFile}
            onImportFile={handleImportFile}
            onLoadExample={handleLoadExample}
          />
        </aside>

        <section className="pane pane-center">
          <div className="editor-wrapper">
            <AlgoEditor
              ref={editorRef}
              value={activeFile.code}
              onChange={updateActiveCode}
              activeLine={activeLine}
              breakpoints={breakpoints}
              onToggleBreakpoint={toggleBreakpoint}
              theme={theme}
            />
          </div>
          <MobileSymbolBar onInsert={(snippet) => editorRef.current?.insertSnippet(snippet)} />
          <div className="desktop-console-slot">
            <ConsolePanel
              entries={consoleEntries}
              pendingPrompt={pendingPrompt}
              onSubmitInput={handleSubmitInput}
              onClear={() => setConsoleEntries([])}
            />
          </div>
        </section>

        <section className="pane pane-console-mobile">
          <ConsolePanel
            entries={consoleEntries}
            pendingPrompt={pendingPrompt}
            onSubmitInput={handleSubmitInput}
            onClear={() => setConsoleEntries([])}
          />
        </section>

        <aside className="pane pane-vars">
          <VariablesPanel
            variables={variables}
            callStack={callStack}
            activeLine={activeLine}
            stepCount={stepCount}
          />
        </aside>
      </main>

      <nav className="mobile-nav" aria-label="Navigation principale">
        <button
          className={`mobile-nav-btn ${mobileTab === 'code' ? 'active' : ''}`}
          onClick={() => setMobileTab('code')}
          type="button"
        >
          <Code2 size={18} />
          <span>Code</span>
        </button>
        <button
          className={`mobile-nav-btn ${mobileTab === 'console' ? 'active' : ''}`}
          onClick={() => setMobileTab('console')}
          type="button"
        >
          <Terminal size={18} />
          <span>Console</span>
          {pendingPrompt !== null && <span className="nav-dot" />}
        </button>
        <button
          className={`mobile-nav-btn ${mobileTab === 'vars' ? 'active' : ''}`}
          onClick={() => setMobileTab('vars')}
          type="button"
        >
          <Layers size={18} />
          <span>Variables</span>
        </button>
        <button
          className={`mobile-nav-btn ${mobileTab === 'files' ? 'active' : ''}`}
          onClick={() => setMobileTab('files')}
          type="button"
        >
          <FolderOpen size={18} />
          <span>Fichiers</span>
        </button>
      </nav>
    </div>
  );
}
