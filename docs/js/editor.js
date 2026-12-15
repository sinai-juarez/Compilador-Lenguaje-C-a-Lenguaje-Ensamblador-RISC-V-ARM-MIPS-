// Editor de C con CodeMirror 6. Las versiones están fijadas en el import map de index.html.
import { basicSetup } from "codemirror";
import { EditorView, keymap, Decoration } from "@codemirror/view";
import { EditorState, StateField, StateEffect } from "@codemirror/state";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { tags as t } from "@lezer/highlight";
import { cpp } from "@codemirror/lang-cpp";

// v4.1: el tema usa las variables CSS del Workbench, así cambia solo con el tema claro/oscuro.
const tema = EditorView.theme({
  "&": { height: "100%", backgroundColor: "var(--wb-panel)", color: "var(--wb-texto)", fontSize: "13.5px" },
  ".cm-scroller": {
    fontFamily: '"JetBrains Mono", ui-monospace, monospace', lineHeight: "1.65",
    fontVariantLigatures: "contextual", fontFeatureSettings: '"calt" 1, "liga" 1, "tnum" 1',
  },
  ".cm-content": { caretColor: "var(--wb-acento)", padding: "8px 0" },
  ".cm-cursor, .cm-dropCursor": { borderLeftColor: "var(--wb-acento)", borderLeftWidth: "2px" },
  ".cm-gutters": {
    backgroundColor: "var(--wb-panel)", color: "var(--wb-texto-3)", border: "none",
    borderRight: "1px solid var(--wb-borde)", fontVariantNumeric: "tabular-nums",
  },
  ".cm-lineNumbers .cm-gutterElement": { padding: "0 10px 0 14px", minWidth: "4ch", textAlign: "right" },
  ".cm-foldGutter .cm-gutterElement": { color: "var(--wb-texto-3)" },
  ".cm-activeLine": { backgroundColor: "color-mix(in srgb, var(--wb-hover) 55%, transparent)" },
  ".cm-activeLineGutter": { backgroundColor: "transparent", color: "var(--wb-texto)" },
  "&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection": { backgroundColor: "var(--wb-seleccion) !important" },
  ".cm-selectionMatch": { backgroundColor: "var(--wb-acento-suave)" },
  ".cm-matchingBracket, &.cm-focused .cm-matchingBracket": { backgroundColor: "var(--wb-acento-suave)", outline: "1px solid var(--wb-acento)", color: "inherit" },
  ".cm-linea-error": { backgroundColor: "var(--wb-error-fondo) !important", textDecoration: "underline wavy var(--wb-error)", textUnderlineOffset: "4px" },
  ".cm-panels": { backgroundColor: "var(--wb-barra)", color: "var(--wb-texto)", borderColor: "var(--wb-borde)" },
  ".cm-panels input, .cm-panels button": { color: "var(--wb-texto)" },
  ".cm-textfield": { backgroundColor: "var(--wb-panel)", border: "1px solid var(--wb-borde-fuerte)", borderRadius: "4px" },
  ".cm-button": { backgroundImage: "none", backgroundColor: "var(--wb-elevado)", border: "1px solid var(--wb-borde-fuerte)", borderRadius: "4px" },
  ".cm-searchMatch": { backgroundColor: "var(--wb-aviso-fondo)", outline: "1px solid var(--wb-aviso)" },
  ".cm-tooltip": { backgroundColor: "var(--wb-elevado)", color: "var(--wb-texto)", border: "1px solid var(--wb-borde-fuerte)", borderRadius: "6px" },
  ".cm-tooltip-autocomplete ul li[aria-selected]": { backgroundColor: "var(--wb-acento)", color: "var(--wb-sobre-acento)" },
  ".cm-foldPlaceholder": { backgroundColor: "var(--wb-hover)", border: "1px solid var(--wb-borde-fuerte)", color: "var(--wb-texto-2)" },
}, { dark: true });

const resaltado = HighlightStyle.define([
  { tag: [t.keyword, t.controlKeyword, t.definitionKeyword, t.modifier, t.processingInstruction], color: "var(--sx-clave)", fontWeight: "500" },
  { tag: [t.typeName, t.standard(t.typeName)], color: "var(--sx-tipo)" },
  { tag: [t.number, t.bool, t.null], color: "var(--sx-numero)" },
  { tag: [t.string, t.character, t.special(t.string)], color: "var(--sx-cadena)" },
  { tag: [t.function(t.variableName), t.function(t.definition(t.variableName)), t.macroName], color: "var(--sx-funcion)" },
  { tag: [t.comment, t.lineComment, t.blockComment], color: "var(--sx-coment)" },
  { tag: [t.operator, t.punctuation, t.bracket], color: "var(--sx-operador)" },
]);

const ponerError = StateEffect.define();
const lineaError = Decoration.line({ class: "cm-linea-error" });
const campoError = StateField.define({
  create: () => Decoration.none,
  update(deco, tr) {
    for (const e of tr.effects) {
      if (e.is(ponerError)) {
        const n = e.value;
        if (!n || n < 1 || n > tr.state.doc.lines) return Decoration.none;
        return Decoration.set([lineaError.range(tr.state.doc.line(n).from)]);
      }
    }
    return tr.docChanged ? Decoration.none : deco;
  },
  provide: (f) => EditorView.decorations.from(f),
});

export function crearEditor(contenedor, codigoInicial, { alCompilar = () => {} } = {}) {
  const oyentes = [];
  const vista = new EditorView({
    parent: contenedor,
    state: EditorState.create({
      doc: codigoInicial,
      extensions: [
        keymap.of([{ key: "Mod-Enter", run: () => { alCompilar(); return true; } }]),
        basicSetup,
        cpp(),
        tema,
        syntaxHighlighting(resaltado),
        campoError,
        EditorView.updateListener.of((u) => {
          if (u.docChanged) oyentes.forEach((fn) => fn(u.state.doc.toString()));
        }),
      ],
    }),
  });

  return {
    obtener: () => vista.state.doc.toString(),
    poner(codigo) {
      vista.dispatch({ changes: { from: 0, to: vista.state.doc.length, insert: codigo } });
    },
    marcarError(linea) {
      vista.dispatch({ effects: ponerError.of(linea || null) });
    },
    irA(linea, columna = 1) {
      if (!linea || linea > vista.state.doc.lines) return;
      const l = vista.state.doc.line(linea);
      const pos = Math.min(l.from + Math.max(0, (columna || 1) - 1), l.to);
      vista.dispatch({ selection: { anchor: pos }, scrollIntoView: true });
      vista.focus();
    },
    alCambiar: (fn) => oyentes.push(fn),
    enfocar: () => vista.focus(),
  };
}
