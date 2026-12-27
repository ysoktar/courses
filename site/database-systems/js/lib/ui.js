// UI building blocks: buttons, SQL syntax highlighting.

import { h, highlight } from "../../../shared/js/dom.js";

export { h, $, $$, escapeHtml, dedent } from "../../../shared/js/dom.js";

export function button(label, onClick, { kind = "", title } = {}) {
  const b = h("button", { type: "button", class: "btn small " + kind, title }, label);
  b.addEventListener("click", onClick);
  return b;
}

const SVGNS = "http://www.w3.org/2000/svg";
export const sv = (tag, attrs = {}, text) => {
  const e = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) e.setAttribute(k, v);
  if (text != null) e.textContent = text;
  return e;
};
export const field = (label, input) => h("label", { class: "small sim-field" }, label, input);
export const num = (v, d) => { const n = Number(v); return Number.isFinite(n) ? n : d; };

// ---------------------------------------------------------------- SQL highlighting
// Words are coloured by what they do, so a statement can be read at a glance:
//   tok-kw    statements and clauses     SELECT FROM WHERE GROUP BY CREATE TABLE JOIN …
//   tok-op    conditions and logic       AND OR NOT IN EXISTS BETWEEN LIKE IS CASE WHEN … and = <> < >
//   tok-type  data types                 INT VARCHAR CHAR DATE DECIMAL …
//   tok-con   constraints and actions    PRIMARY KEY FOREIGN KEY REFERENCES UNIQUE CHECK CASCADE …
//   tok-lit   special values             NULL TRUE FALSE UNKNOWN
//   tok-fn    functions                  COUNT SUM AVG …
//   tok-str / tok-num / tok-cmt          'text', 42, -- comments
const words = (t) => new Set(t.split(/\s+/).filter(Boolean));
const KW = words(`SELECT FROM WHERE ORDER BY GROUP HAVING INSERT INTO VALUES UPDATE SET DELETE CREATE TABLE VIEW DROP ALTER ADD
COLUMN JOIN INNER LEFT RIGHT FULL OUTER NATURAL CROSS UNION INTERSECT EXCEPT WITH RECURSIVE LIMIT OFFSET RETURNS RETURN BEGIN
COMMIT ROLLBACK START TRANSACTION SAVEPOINT RELEASE LANGUAGE DECLARE IF REPLACE SCHEMA DATABASE USE SHOW DESCRIBE EXPLAIN
AUTHORIZATION DOMAIN GRANT REVOKE TO PRIVILEGES FUNCTION PROCEDURE EXECUTE RAISE SIGNAL SQLSTATE MESSAGE_TEXT DELIMITER
MATERIALIZED TEMP TEMPORARY FETCH FIRST NEXT ROWS ONLY LATERAL INDEX FORMAT`);
const OP = words(`AND OR NOT IN EXISTS ANY SOME ALL BETWEEN LIKE IS AS DISTINCT ASC DESC CASE WHEN THEN ELSE END ON USING OF
ESCAPE`);
const TYPE = words(`INT INTEGER SMALLINT BIGINT CHAR VARCHAR CHARACTER VARYING DECIMAL NUMERIC DATE TIME TIMESTAMP DATETIME BOOLEAN REAL
FLOAT DOUBLE PRECISION TEXT INTERVAL YEAR BIT BLOB CLOB`);
const CON = words(`CONSTRAINT CONSTRAINTS PRIMARY KEY FOREIGN REFERENCES UNIQUE CHECK DEFAULT CASCADE CASCADED RESTRICT NO ACTION
DEFERRABLE INITIALLY DEFERRED IMMEDIATE ASSERTION TRIGGER BEFORE AFTER INSTEAD FOR EACH ROW STATEMENT NEW OLD OPTION LOCAL`);
const LIT = words("NULL TRUE FALSE UNKNOWN");
const FUNCS = words(`COUNT SUM AVG MIN MAX COALESCE NULLIF UPPER LOWER LENGTH SUBSTRING EXTRACT AGE NOW CURRENT_DATE ROUND STRING_AGG
ARRAY_AGG TRIM CONCAT POSITION CAST GROUP_CONCAT LOCALTIMESTAMP CURRENT_TIMESTAMP IFNULL`);
export const wordClass = (w) => {
  const u = w.toUpperCase();
  return LIT.has(u) ? "tok-lit" : TYPE.has(u) ? "tok-type" : CON.has(u) ? "tok-con" : OP.has(u) ? "tok-op"
    : KW.has(u) ? "tok-kw" : FUNCS.has(u) ? "tok-fn" : null;
};

/** Turn SQL text into highlighted HTML (comments, strings, numbers, words by role, comparison operators). */
export function highlightSQL(src) {
  const re = /(--[^\n]*|#[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|('(?:[^'\\]|''|\\.)*'?)|("(?:[^"]|"")*"?|`[^`]*`?)|(\$\$)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_][A-Za-z0-9_]*)|(<>|<=|>=|!=|[=<>])/g;
  return highlight(src, re, ([, cmt, str, , dollar, num, word, op]) =>
    (cmt ? "tok-cmt" : str || dollar ? "tok-str" : num ? "tok-num" : word ? wordClass(word) : op ? "tok-op" : null));
}
