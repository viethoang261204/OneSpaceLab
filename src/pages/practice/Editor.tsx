import { useEffect, useMemo, useRef } from 'react';
import CodeMirror, { Decoration, EditorState, EditorView, keymap, Prec, StateEffect, StateField } from '@uiw/react-codemirror';
import type { DecorationSet, ReactCodeMirrorRef } from '@uiw/react-codemirror';
import { indentLess, indentMore } from '@codemirror/commands';
import { HighlightStyle, indentUnit, syntaxHighlighting } from '@codemirror/language';
import { python } from '@codemirror/lang-python';
import { tags as t } from '@lezer/highlight';

const theme = EditorView.theme({
  '&': { height: '100%', fontSize: '16px', color: '#e6f3ff', backgroundColor: 'var(--deep)' },
  '&.cm-focused': { outline: 'none' },
  '.cm-scroller': { fontFamily: 'var(--mono)', lineHeight: '1.7', fontVariantLigatures: 'none' },
  '.cm-content': { padding: '14px 0', caretColor: '#ffd36e' },
  '.cm-line': { padding: '0 18px 0 10px' },
  '.cm-cursor': { borderLeft: '2.5px solid #ffd36e' },
  '.cm-gutters': { backgroundColor: 'var(--deep)', color: '#8ba1cf', border: 'none', paddingLeft: '6px' },
  '.cm-activeLine': { backgroundColor: '#ffffff0a' }, '.cm-activeLineGutter': { backgroundColor: 'transparent', color: '#fff' },
  '&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground': { backgroundColor: '#2f5aa8' },
  '.cm-matchingBracket, &.cm-focused .cm-matchingBracket': { backgroundColor: '#45d0e840', color: 'inherit', outline: '1px solid #45d0e8' },
  '.cm-line.pr-bad-line': { backgroundColor: '#e8694f3d', boxShadow: 'inset 4px 0 0 var(--coral)' },
}, { dark: true });
const colors = syntaxHighlighting(HighlightStyle.define([
  { tag: [t.keyword, t.bool, t.null, t.operatorKeyword, t.controlKeyword, t.definitionKeyword, t.moduleKeyword], color: '#ff9d8a' },
  { tag: [t.string, t.special(t.string)], color: '#ffd98a' }, { tag: t.number, color: '#8ce8c8' },
  { tag: [t.function(t.variableName), t.function(t.propertyName), t.function(t.definition(t.variableName)), t.standard(t.variableName)], color: '#6fdcf0' },
  { tag: t.comment, color: '#93a9d4', fontStyle: 'italic' },
]));
const setBad = StateEffect.define<number | null>();
const badLine = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(d, tr) {
    if (tr.docChanged) d = Decoration.none;
    for (const e of tr.effects) if (e.is(setBad)) d = e.value && e.value <= tr.state.doc.lines ? Decoration.set([Decoration.line({ class: 'pr-bad-line' }).range(tr.state.doc.line(e.value).from)]) : Decoration.none;
    return d;
  },
  provide: (f) => EditorView.decorations.from(f),
});
// Tab: chèn tới mốc 4 dấu cách kế tiếp, hoặc thụt cả khối đang chọn. Esc rồi Tab (có sẵn trong CodeMirror) để ra khỏi ô.
const tab = Prec.high(keymap.of([{
  key: 'Tab', shift: indentLess, run: (v) => {
    const { state } = v; if (state.selection.ranges.some((r) => !r.empty)) return indentMore(v);
    const { head } = state.selection.main; const n = 4 - (head - state.doc.lineAt(head).from) % 4;
    v.dispatch(state.replaceSelection(' '.repeat(n)), { scrollIntoView: true, userEvent: 'input.indent' }); return true;
  },
}]));

export interface Mark { line: number | null; jump: number } // jump đổi thì đưa con trỏ tới dòng lỗi
export function Editor({ value, onChange, mark, label, describedBy }: { value: string; onChange: (v: string) => void; mark: Mark; label: string; describedBy: string }) {
  const ref = useRef<ReactCodeMirrorRef>(null);
  const extensions = useMemo(() => [theme, colors, badLine, tab, python(), indentUnit.of('    '), EditorState.tabSize.of(4), EditorView.lineWrapping, EditorView.contentAttributes.of({ 'aria-label': label, 'aria-describedby': describedBy, autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false' })], [label, describedBy]);
  useEffect(() => { ref.current?.view?.dispatch({ effects: setBad.of(mark.line) }); }, [mark.line]);
  useEffect(() => {
    const v = ref.current?.view; if (!mark.jump || !v || !mark.line || mark.line > v.state.doc.lines) return;
    v.requestMeasure(); v.dispatch({ selection: { anchor: v.state.doc.line(mark.line).to }, effects: EditorView.scrollIntoView(v.state.doc.line(mark.line).from, { y: 'center' }) }); v.focus();
  }, [mark.jump]);
  return <CodeMirror ref={ref} className="pr-cm" height="100%" value={value} onChange={onChange} theme="none" indentWithTab={false} extensions={extensions}
    basicSetup={{ autocompletion: false, foldGutter: false, searchKeymap: false, highlightSelectionMatches: false, syntaxHighlighting: false, lintKeymap: false }} />;
}
