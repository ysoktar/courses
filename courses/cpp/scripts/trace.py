# Runs inside gdb: steps through the program line by line and writes after each step what its variables hold, as JSON.
#   gdb -batch -nx -x trace.py ./program      environment: SRC (name of the source), OUT (json), PRINTED (file for its output), INPUT, MAX
import gdb, json, os, re
SRC, OUT, PRINTED, MAX = os.environ["SRC"], os.environ["OUT"], os.environ["PRINTED"], int(os.environ.get("MAX", "90"))
for c in ("pagination off", "confirm off", "print static-members off", "print pretty off", "width 0", "print elements 40", "print address off", "print symbol off", "disable-randomization on", "step-mode off"): gdb.execute("set " + c)
gdb.execute("skip -gfi /usr/*", to_string=True)
hexa = lambda v: format(int(v), "x")
strip = lambda t: t.strip_typedefs().unqualified()
def short(t):
    s = str(t)
    if "{...}" in s: return "lambda"
    s = re.sub(r"std::__cxx11::basic_string<char, std::char_traits<char>, std::allocator<char> >", "std::string", s)
    s = re.sub(r"std::basic_string_view<char, std::char_traits<char> >", "std::string_view", s); s = re.sub(r"std::__cxx11::", "std::", s)
    for _ in range(4): s = re.sub(r", std::(?:allocator|less|default_delete|hash|equal_to|deque|vector)<(?:[^<>]|<(?:[^<>]|<[^<>]*>)*>)*>", "", s)
    return re.sub(r" ?\* const$", " *", re.sub(r"\s+>", ">", s)).replace("std::", "").replace(" *", "*").replace(" &", "&")
def fields(v): return [f for f in v.type.strip_typedefs().fields() if not getattr(f, "is_static", False) and hasattr(f, "bitpos")] if v.type.strip_typedefs().code in (gdb.TYPE_CODE_STRUCT, gdb.TYPE_CODE_UNION) else []
def adr(v):
    try: return hexa(v.address)
    except Exception: return None
def number(v):
    s = v.format_string()
    m = re.match(r"^-?\d+ ('.*')$", s); return m.group(1) if m else s
def pointer(v, a, ref=False):
    n, to = int(v), strip(v.type.target())
    if to.code == gdb.TYPE_CODE_FUNC:
        return {"a": a, "s": "nullptr"} if not n else {"a": a, "fn": 1, "s": re.sub(r"\(.*", "", str(gdb.block_for_pc(n).function) if gdb.block_for_pc(n) and gdb.block_for_pc(n).function else "fn") + "()"}
    if n == 0: return {"a": a, "s": "nullptr"}
    r = {"a": a, "p": hexa(n)}
    if ref: r["ref"] = 1
    if to.code == gdb.TYPE_CODE_INT and to.sizeof == 1 and "char" in str(to) and not ref and not block(n):
        try: r["text"] = v.string("utf-8", "replace")[:40]
        except Exception: pass
    follow(n, v.type.target()); return r
def items(vals): return [node(x) for x in vals]
def printer(v):
    p = gdb.default_visualizer(v); ch = [c for _, c in p.children()] if p and hasattr(p, "children") else []; return p, ch
def node(v, depth=0):
    t = v.type.strip_typedefs(); a = adr(v); name = str(t.unqualified())
    if t.code in (gdb.TYPE_CODE_REF, gdb.TYPE_CODE_RVALUE_REF): return {"a": a, "p": hexa(v.referenced_value().address), "ref": 1} if follow(int(v.referenced_value().address), t.target()) is None else None
    if t.code == gdb.TYPE_CODE_PTR: return pointer(v, a)
    if t.code == gdb.TYPE_CODE_ARRAY:
        lo, hi = t.range(); n = hi - lo + 1; chars = strip(t.target()).sizeof == 1 and "char" in str(t.target()); return {"a": a, "items": items(v[i] for i in range(lo, min(hi, lo + 23) + 1)), **({"chars": 1} if chars else {}), **({"more": n - 24} if n > 24 else {})}
    if t.code in (gdb.TYPE_CODE_STRUCT, gdb.TYPE_CODE_UNION):
        if re.match(r"std::(__cxx11::)?basic_string<char", name) or name.startswith("std::basic_string_view"):
            p, n = (v["_M_dataplus"]["_M_p"], int(v["_M_string_length"])) if "basic_string<" in name else (v["_M_str"], int(v["_M_len"]))
            if n > 100000: return {"a": a, "s": "?"}
            return {"a": a, "str": p.string("utf-8", "replace", length=min(n, 60)) if n else "", "z": t.sizeof, "n": n}
        m = re.match(r"std::(?:__cxx11::|__debug::)?(\w+)<", name); k = m.group(1) if m else None
        if k == "vector" and "bool" not in name[:17]:
            i = v["_M_impl"]; st, fi = i["_M_start"], i["_M_finish"]; n = int(fi - st) if int(st) else 0; cap = int(i["_M_end_of_storage"] - st) if int(st) else 0
            r = {"a": a, "vec": 1, "n": n, "cap": cap, "z": t.sizeof}
            if n > 24 or not int(st) or not block(int(st)): return {**r, "items": items((st + j).dereference() for j in range(min(n, 24))), **({"more": n - 24} if n > 24 else {})} if n else r
            live[int(st)] = n; follow(int(st), st.type.strip_typedefs().target()); return {**r, "p": hexa(st)}
        if k == "array": return {"a": a, "items": items([v["_M_elems"][j] for j in range(int(t.template_argument(1)))])}
        if k == "unique_ptr": _, ch = printer(v); return {**pointer(ch[0] if ch else v["_M_t"]["_M_t"]["_M_head_impl"], a), "own": 1, "z": t.sizeof} if ch else {"a": a, "s": "nullptr", "own": 1}
        if k in ("shared_ptr", "weak_ptr"):
            q = v["_M_ptr"]; c = v["_M_refcount"]["_M_pi"]; use = int(c["_M_use_count"]) if int(c) else 0; weak = int(c["_M_weak_count"]) - (1 if use else 0) if int(c) else 0
            return {**pointer(q, a), "own": 1 if k == "shared_ptr" else 0, "count": [use, weak], "weak": int(k == "weak_ptr")}
        if k == "pair": return {"a": a, "pair": 1, "rows": [["first", node(v["first"])], ["second", node(v["second"])]]}
        if k in ("map", "multimap", "unordered_map", "unordered_multimap"): _, ch = printer(v); return {"a": a, "map": 1, "rows2": [[node(x), node(y)] for x, y in zip(ch[0::2], ch[1::2])]}
        if k in ("set", "multiset", "unordered_set", "list", "forward_list", "deque", "initializer_list"): _, ch = printer(v); return {"a": a, "items": items(ch), "links": int(k in ("list", "forward_list"))}
        if k in ("stack", "queue", "priority_queue"): return node(v["c"])
        if k == "optional": _, ch = printer(v); return {"a": a, "opt": 1, "of": node(ch[0]) if ch else None}
        if k == "variant": p, ch = printer(v); return {"a": a, "opt": 1, "of": node(ch[0]) if ch else None}
        if k == "tuple": _, ch = printer(v); return {"a": a, "items": items(ch), "tuple": 1}
        if k == "function": return {"a": a, "fn": 1, "s": "function"}
        if name.startswith("std::") or name.startswith("__gnu"):
            p = gdb.default_visualizer(v); s = p.to_string() if p else "…"; return {"a": a, "s": str(s)[:40] if s else "…"}
        rows = []
        for f in fields(v):
            if f.name and f.name.startswith("_vptr"):
                s = gdb.execute("info symbol " + hex(int(v[f])), to_string=True); m = re.search(r"vtable for ([\w:<>]+)", s); rows.append(["vptr", {"a": None, "fn": 1, "s": "→ " + (m.group(1) if m else "?")}])
            elif f.is_base_class: rows.append(["‹" + short(f.type) + "›", node(v[f], depth + 1)])
            else: rows.append([re.sub(r"^__", "", f.name or ""), node(v[f], depth + 1)])
        return {"a": a, "rows": rows, "z": t.sizeof, **({"lam": 1} if "lambda" in name else {})}
    if t.code == gdb.TYPE_CODE_ENUM: return {"a": a, "s": re.sub(r"^.*::", "", v.format_string())}
    return {"a": a, "s": number(v)}
blocks, heap, todo, reached, shown, live = [], {}, [], set(), {}, {}
def load():
    global blocks
    n = int(gdb.parse_and_eval("traced_count")); b = gdb.parse_and_eval("traced_blocks"); blocks = [(int(b[i]["at"]), int(b[i]["size"]), int(b[i]["freed"])) for i in range(n)]
def block(p):
    for b in reversed(blocks):
        if b[0] <= p < b[0] + max(1, b[1]): return b
def follow(p, t):
    """Remembers a block to draw; of several types the largest wins: during construction a Base * and a Derived * point to it."""
    b = block(p)
    if not b: return
    old = heap.get(b[0])
    if old is None or strip(t).sizeof > strip(old).sizeof:
        heap[b[0]] = t
        if b not in todo: todo.append(b)
def drawn(b, t):
    t = strip(t); size = max(1, t.sizeof); n = b[1] // size; first = gdb.Value(b[0]).cast(t.pointer()); a = format(b[0], "x"); extra = b[1] - n * size
    if t.code == gdb.TYPE_CODE_VOID: return None
    if t.is_polymorphic if hasattr(t, "is_polymorphic") else (t.code == gdb.TYPE_CODE_STRUCT and any((f.name or "").startswith("_vptr") for f in t.fields()) or t.code == gdb.TYPE_CODE_STRUCT and t.fields() and t.fields()[0].is_base_class):
        try:
            d = strip(first.dynamic_type.target())
            if d.sizeof != size or str(d) != str(t): t, size, first, n = d, d.sizeof, gdb.Value(b[0]).cast(d.pointer()), 1
        except Exception: pass
    if b[0] in live: return {"a": a, "t": short(t) + f"[{n}]", "size": b[1], "freed": b[2], "node": {"a": a, "items": [node((first + i).dereference()) for i in range(live[b[0]])], "spare": min(n - live[b[0]], 24)}}
    arr = n > 1
    return {"a": a, "t": short(t) + (f"[{n}]" if arr else ""), "size": b[1], "freed": b[2], "node": {"a": a, "items": [node((first + i).dereference()) for i in range(min(n, 24))]} if arr else node(first.dereference())}
def user(f): s = f.find_sal(); return s.symtab and os.path.basename(s.symtab.filename) == SRC
def variables(f, line, newest):
    out, names, b = [], set(), f.block()
    while b:
        for s in b:
            if not (s.is_variable or s.is_argument) or s.name in names or s.name.startswith("__") or s.type.strip_typedefs().code == gdb.TYPE_CODE_FUNC: continue
            if s.addr_class == gdb.SYMBOL_LOC_STATIC: continue
            if not s.is_argument and s.line >= line: continue
            names.add(s.name)
            try: out.append([s.name, short(s.type), node(s.value(f)), int(s.is_argument)])
            except Exception as e: out.append([s.name, short(s.type), {"a": None, "s": "?"}, 0])
        if b.function: break
        b = b.superblock
    return sorted(out, key=lambda x: (x[0] != "this", -x[3]))
def statics(f):
    out, b = [], f.block().static_block
    for s in list(b) + list(f.block().global_block):
        if s.is_variable and not s.name.startswith("traced_") and s.symtab and os.path.basename(s.symtab.filename) == SRC:
            try: out.append([s.name, short(s.type), node(s.value()), 0])
            except Exception: pass
    return out
def state():
    global heap, todo
    load(); heap, todo = {}, []; live.clear(); f, frames = gdb.newest_frame(), []; first = True
    while f:
        if f.type() == gdb.NORMAL_FRAME and user(f):
            l = f.find_sal().line; name = re.sub(r"\(.*", "", f.function().print_name) if f.function() else "?"
            if "lambda" in str(f.function().symtab and f.function().type.fields()[0].type if f.function() and f.function().type.fields() else ""): name = "lambda"
            if not (frames and "~" in name and frames[-1]["f"] == name and frames[-1]["l"] == l): frames.append({"f": name, "l": l, "v": variables(f, l, first)})
        first = False; f = f.older()
    st = statics(gdb.newest_frame()); H, k = [], 0
    while k < len(todo) and k < 40: b = todo[k]; k += 1; t = max((heap[b[0]], shown.get(b[0], heap[b[0]])), key=lambda x: strip(x).sizeof); d = drawn(b, t); H.append(d) if d else None; shown[b[0]] = t
    for a, t in shown.items():
        if a not in heap:
            b = block(a)
            if b and not b[2]:
                heap[a] = t; d = drawn(b, t); d["lost"] = 1; H.append(d)
    return {"line": frames[0]["l"] if frames else 0, "frames": frames, "heap": H, "statics": st, "out": os.path.getsize(PRINTED)}
steps, code = [], [None]
gdb.events.exited.connect(lambda e: code.__setitem__(0, getattr(e, "exit_code", None)))
alive = lambda: gdb.selected_inferior().pid != 0
gdb.execute("rbreak " + SRC + ":.", to_string=True)
gdb.execute("run > " + PRINTED + " < " + os.environ.get("INPUT", "/dev/null"), to_string=True)
first = True
while alive() and len(steps) < MAX:
    if first: gdb.execute("call (int)setvbuf(stdout,0,2,0)", to_string=True); first = False
    if user(gdb.newest_frame()):
        s = state()
        if s["frames"] and (not steps or json.dumps(s) != json.dumps(steps[-1])): steps.append(s)
        try: gdb.execute("step", to_string=True)
        except gdb.error: break
    else:
        try: gdb.execute("finish", to_string=True)
        except gdb.error:
            try: gdb.execute("continue", to_string=True)
            except gdb.error: break
json.dump({"steps": steps, "code": code[0], "cut": alive()}, open(OUT, "w"), ensure_ascii=False, separators=(",", ":"))
gdb.execute("kill", to_string=True) if alive() else None
