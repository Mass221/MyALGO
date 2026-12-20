import {
  cursorCharLeft,
  cursorCharRight,
  cursorLineDown,
  cursorLineUp,
  defaultKeymap,
  history,
  historyKeymap,
  indentWithTab,
} from '@codemirror/commands';
import {
  bracketMatching,
  HighlightStyle,
  indentOnInput,
  indentUnit,
  syntaxHighlighting,
} from '@codemirror/language';
import {
  Compartment,
  EditorState,
  Prec,
  RangeSet,
  StateEffect,
  StateField,
} from '@codemirror/state';
import {
  Decoration,
  type DecorationSet,
  EditorView,
  gutter,
  GutterMarker,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
  lineNumbers,
} from '@codemirror/view';
import { tags } from '@lezer/highlight';
import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { normalizeWord } from '../engine/tokens';
import { algoAutocomplete, algoStreamLanguage } from './algoLanguage';

const setActiveLineEffect = StateEffect.define<number | null>();
const setBreakpointsEffect = StateEffect.define<Set<number>>();

const debugLineMark = Decoration.line({ class: 'cm-debug-active-line' });

const debugLineField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(value, tr) {
    let next = value.map(tr.changes);
    for (const e of tr.effects) {
      if (e.is(setActiveLineEffect)) {
        if (e.value && e.value >= 1 && e.value <= tr.state.doc.lines) {
          const line = tr.state.doc.line(e.value);
          next = Decoration.set([debugLineMark.range(line.from)]);
        } else {
          next = Decoration.none;
        }
      }
    }
    return next;
  },
  provide: (f) => EditorView.decorations.from(f),
});

class BreakpointMarker extends GutterMarker {
  toDOM() {
    const dot = document.createElement('span');
    dot.className = 'cm-breakpoint-dot';
    dot.textContent = '●';
    return dot;
  }
}

const breakpointMarker = new BreakpointMarker();

const breakpointField = StateField.define<Set<number>>({
  create: () => new Set(),
  update(set, tr) {
    for (const e of tr.effects) {
      if (e.is(setBreakpointsEffect)) {
        return new Set(e.value);
      }
    }
    return set;
  },
});

const darkHighlight = HighlightStyle.define([
  { tag: tags.keyword, color: '#7dd3fc', fontWeight: '600' },
  { tag: tags.typeName, color: '#c4b5fd', fontWeight: '500' },
  { tag: tags.function(tags.variableName), color: '#fcd34d' },
  { tag: tags.string, color: '#86efac' },
  { tag: tags.number, color: '#fda4af' },
  { tag: tags.bool, color: '#fb923c', fontWeight: '600' },
  { tag: tags.comment, color: '#64748b', fontStyle: 'italic' },
  { tag: tags.operator, color: '#f472b6' },
  { tag: tags.variableName, color: '#e2e8f0' },
]);

const lightHighlight = HighlightStyle.define([
  { tag: tags.keyword, color: '#0369a1', fontWeight: '700' },
  { tag: tags.typeName, color: '#6d28d9', fontWeight: '600' },
  { tag: tags.function(tags.variableName), color: '#b45309' },
  { tag: tags.string, color: '#15803d' },
  { tag: tags.number, color: '#be123c' },
  { tag: tags.bool, color: '#c2410c', fontWeight: '700' },
  { tag: tags.comment, color: '#64748b', fontStyle: 'italic' },
  { tag: tags.operator, color: '#be185d' },
  { tag: tags.variableName, color: '#0f172a' },
]);

const INDENT_STEP = '  ';

function shouldIncreaseIndentAfter(lineText: string): boolean {
  const trimmed = lineText.replace(/\/\/.*$/, '').trim();
  if (!trimmed) return false;
  const norm = normalizeWord(trimmed);
  if (
    /^(debut|variables?|constantes?|types?|sinon|repeter)$/.test(norm) ||
    /\b(alors|faire|enregistrement|structure)$/.test(norm) ||
    /^cas\b.*:$/.test(norm)
  ) {
    return true;
  }
  return false;
}

function smartEnterCommand(view: EditorView): boolean {
  const { from, to } = view.state.selection.main;
  const line = view.state.doc.lineAt(from);
  const leadingSpaces = line.text.match(/^[ \t]*/)?.[0] ?? '';
  const beforeCursor = line.text.slice(0, from - line.from);
  const extraIndent = shouldIncreaseIndentAfter(beforeCursor) ? INDENT_STEP : '';
  const insert = '\n' + leadingSpaces + extraIndent;
  view.dispatch({
    changes: { from, to, insert },
    selection: { anchor: from + insert.length },
    scrollIntoView: true,
  });
  return true;
}

export type CursorDirection = 'left' | 'right' | 'up' | 'down';

export interface AlgoEditorHandle {
  insertSnippet: (text: string) => void;
  indent: () => void;
  moveCursor: (dir: CursorDirection) => void;
  focus: () => void;
}

interface AlgoEditorProps {
  value: string;
  onChange: (value: string) => void;
  activeLine: number | null;
  breakpoints: Set<number>;
  onToggleBreakpoint: (line: number) => void;
  theme: 'dark' | 'light';
}

export const AlgoEditor = forwardRef<AlgoEditorHandle, AlgoEditorProps>(function AlgoEditor(
  { value, onChange, activeLine, breakpoints, onToggleBreakpoint, theme },
  ref
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  const onToggleBpRef = useRef(onToggleBreakpoint);
  const themeCompartment = useRef(new Compartment());

  onChangeRef.current = onChange;
  onToggleBpRef.current = onToggleBreakpoint;

  useImperativeHandle(ref, () => ({
    insertSnippet(text: string) {
      const view = viewRef.current;
      if (!view) return;
      const { from, to } = view.state.selection.main;
      view.dispatch({
        changes: { from, to, insert: text },
        selection: { anchor: from + text.length },
        scrollIntoView: true,
      });
      view.focus();
    },
    indent() {
      const view = viewRef.current;
      if (!view) return;
      const { from, to } = view.state.selection.main;
      view.dispatch({
        changes: { from, to, insert: INDENT_STEP },
        selection: { anchor: from + INDENT_STEP.length },
        scrollIntoView: true,
      });
      view.focus();
    },
    moveCursor(dir: CursorDirection) {
      const view = viewRef.current;
      if (!view) return;
      if (dir === 'left') cursorCharLeft(view);
      else if (dir === 'right') cursorCharRight(view);
      else if (dir === 'up') cursorLineUp(view);
      else if (dir === 'down') cursorLineDown(view);
      view.focus();
    },
    focus() {
      viewRef.current?.focus();
    },
  }));

  useEffect(() => {
    if (!containerRef.current) return;

    const bpGutter = gutter({
      class: 'cm-breakpoint-gutter',
      markers: (view) => {
        const bps = view.state.field(breakpointField);
        const items: ReturnType<typeof breakpointMarker.range>[] = [];
        const lines = view.state.doc.lines;
        for (const ln of bps) {
          if (ln >= 1 && ln <= lines) {
            items.push(breakpointMarker.range(view.state.doc.line(ln).from));
          }
        }
        return RangeSet.of(items, true);
      },
      domEventHandlers: {
        mousedown(view, line) {
          const lineNo = view.state.doc.lineAt(line.from).number;
          onToggleBpRef.current(lineNo);
          return true;
        },
      },
    });

    const state = EditorState.create({
      doc: value,
      extensions: [
        bpGutter,
        lineNumbers(),
        highlightActiveLineGutter(),
        highlightActiveLine(),
        history(),
        bracketMatching(),
        indentUnit.of(INDENT_STEP),
        EditorState.tabSize.of(2),
        indentOnInput(),
        algoStreamLanguage,
        algoAutocomplete,
        debugLineField,
        breakpointField,
        themeCompartment.current.of(
          syntaxHighlighting(theme === 'dark' ? darkHighlight : lightHighlight)
        ),
        Prec.high(keymap.of([{ key: 'Enter', run: smartEnterCommand }])),
        keymap.of([...defaultKeymap, ...historyKeymap, indentWithTab]),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            onChangeRef.current(update.state.doc.toString());
          }
        }),
        EditorView.theme({
          '&': { height: '100%', fontSize: '14px' },
          '.cm-scroller': {
            overflow: 'auto',
            fontFamily: "'JetBrains Mono', 'Fira Code', ui-monospace, SFMono-Regular, monospace",
          },
          '.cm-content': { padding: '12px 0' },
        }),
      ],
    });

    const view = new EditorView({ state, parent: containerRef.current });
    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (current !== value) {
      view.dispatch({
        changes: { from: 0, to: current.length, insert: value },
      });
    }
  }, [value]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({ effects: setActiveLineEffect.of(activeLine) });
    if (activeLine && activeLine >= 1 && activeLine <= view.state.doc.lines) {
      const line = view.state.doc.line(activeLine);
      view.dispatch({ effects: EditorView.scrollIntoView(line.from, { y: 'center' }) });
    }
  }, [activeLine]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({ effects: setBreakpointsEffect.of(breakpoints) });
  }, [breakpoints]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: themeCompartment.current.reconfigure(
        syntaxHighlighting(theme === 'dark' ? darkHighlight : lightHighlight)
      ),
    });
  }, [theme]);

  return <div ref={containerRef} className="editor-container" />;
});
