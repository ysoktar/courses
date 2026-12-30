// C, C++ and Python as coloured pieces: [[class, text], …] per line.
// Classes: k keyword, t type, s text, n number, c comment, a preprocessor, m function.
const split = (pieces) => { const lines = [[]]; for (const [c, s] of pieces) s.split("\n").forEach((part, i) => { if (i) lines.push([]); if (part) lines.at(-1).push([c, part]); }); return lines; };
const set = (s) => new Set(s.split(" "));
const KEY = set("break case catch class co_await co_return co_yield concept const const_cast consteval constexpr constinit continue decltype default delete do dynamic_cast else enum explicit export extern false final for friend goto if import inline mutable module namespace new noexcept nullptr operator override private protected public register reinterpret_cast requires return sizeof alignof static static_assert static_cast struct switch template this thread_local throw true try typedef typeid typename union using virtual volatile while and or not");
const TYPE = set("void bool char char8_t char16_t char32_t wchar_t short int long float double signed unsigned auto size_t ptrdiff_t int8_t int16_t int32_t int64_t uint8_t uint16_t uint32_t uint64_t string string_view vector array list forward_list deque map set multimap multiset unordered_map unordered_set stack queue priority_queue pair tuple optional variant any expected unique_ptr shared_ptr weak_ptr function span initializer_list ostream istream ifstream ofstream stringstream istringstream ostringstream thread jthread mutex future promise atomic generator complex bitset exception runtime_error logic_error out_of_range invalid_argument");
const CPP = /(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|(^[ \t]*#[ \t]*\w+(?:[ \t]*(?:<[^>\n]*>|"[^"\n]*"))?)|(R"([^()\s]*)\([\s\S]*?\)\4"|(?:u8|[uUL])?"(?:\\.|[^"\\\n])*"?|(?:u8|[uUL])?'(?:\\.|[^'\\\n])*'?)|(\b(?:\d|\.\d)(?:[\w.]|'(?=\w)|(?<=[eEpP])[+-])*)|([\p{L}_][\p{L}\p{N}_]*)|([^\p{L}\d"'/_#]+|.)/gmu;
export function cpp(src) {
  return split([...src.matchAll(CPP)].map((m) => { const [all, com, pre, str, , num, id] = m; return [com ? "c" : pre ? "a" : str ? "s" : num ? "n" : id ? (KEY.has(id) ? "k" : TYPE.has(id) ? "t" : /^\s*\(/.test(src.slice(m.index + all.length, m.index + all.length + 6)) ? "m" : "") : "", all]; }));
}
export const plain = (src) => src.split("\n").map((l) => (l ? [["", l]] : []));
const PYKEY = set("False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda match nonlocal not or pass raise return try while with yield");
const PYTYPE = set("abs all any bool dict enumerate filter float int isinstance len list map max min np open print range reversed round set sorted str sum tuple type zip");
const PY = /(#[^\n]*)|([rbfRBF]{0,2}(?:"""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$)|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?))|(\b(?:\d|\.\d)[\w.]*(?:(?<=[eE])[+-]\d+)?)|([\p{L}_][\p{L}\p{N}_]*)|([^\p{L}\d"'_#]+|.)/gmu;
export function python(src) {
  return split([...src.matchAll(PY)].map((m) => { const [all, com, str, num, id] = m; return [com ? "c" : str ? "s" : num ? "n" : id ? (PYKEY.has(id) ? "k" : PYTYPE.has(id) ? "t" : /^\(/.test(src.slice(m.index + all.length, m.index + all.length + 1)) ? "m" : "") : "", all]; }));
}
