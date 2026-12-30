// The shared editor with the languages of this course: C, the shell, a terminal session, plain text.
import * as shared from "../../../shared/js/code/editor.js";
import { LANGS } from "../highlight.js";

export const codeBlock = (src, lang = "c", cls = "") => shared.codeBlock(src, LANGS[lang], cls);
export function editor({ lang = "c", ...o }) { const ed = shared.editor({ ...o, highlight: LANGS[lang] }); Object.defineProperty(ed, "lang", { set(l) { ed.highlight = LANGS[l]; } }); return ed; }
