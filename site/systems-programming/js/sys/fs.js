// The file system of the machine in the page: inodes, directories, links and permissions. Contents are byte strings:
// one character per byte (0–255); encode/decode turn text into UTF-8 and back.

export const encode = (s) => { let o = ""; for (const b of new TextEncoder().encode(s)) o += String.fromCharCode(b); return o; };
export const decode = (s) => (/[\x80-\xff]/.test(s) ? new TextDecoder().decode(Uint8Array.from(s, (c) => c.charCodeAt(0))) : s);

/** An error of a system call: its name (ENOENT) and what perror says about it. */
export const ERRNO = {
  EPERM: [1, "Operation not permitted"], ENOENT: [2, "No such file or directory"], ESRCH: [3, "No such process"], EINTR: [4, "Interrupted system call"], EBADF: [9, "Bad file descriptor"],
  ECHILD: [10, "No child processes"], EAGAIN: [11, "Resource temporarily unavailable"], ENOMEM: [12, "Cannot allocate memory"], EACCES: [13, "Permission denied"], EFAULT: [14, "Bad address"], EEXIST: [17, "File exists"], ENOTDIR: [20, "Not a directory"], EISDIR: [21, "Is a directory"],
  EINVAL: [22, "Invalid argument"], EMFILE: [24, "Too many open files"], ESPIPE: [29, "Illegal seek"], EPIPE: [32, "Broken pipe"], ERANGE: [34, "Numerical result out of range"], EDEADLK: [35, "Resource deadlock avoided"], ENOTEMPTY: [39, "Directory not empty"], ELOOP: [40, "Too many levels of symbolic links"], ENOEXEC: [8, "Exec format error"], EBUSY: [16, "Device or resource busy"],
};
export class SysError extends Error {
  constructor(code) { super(ERRNO[code][1]); this.code = code; this.errno = ERRNO[code][0]; }
}
export const fail = (code) => { throw new SysError(code); };

/** "/a/./b/../c" → "/a/c"; relative paths start from cwd. Symbolic links are not followed here. */
export function absolute(path, cwd = "/") {
  const out = [];
  for (const p of (path.startsWith("/") ? path : `${cwd}/${path}`).split("/")) { if (p === "..") out.pop(); else if (p && p !== ".") out.push(p); }
  return `/${out.join("/")}`;
}
export const base = (path) => path.replace(/\/+$/, "").split("/").pop() || "/";
export const parent = (path) => absolute(`${path}/..`);
export const byName = (a, b) => { // the order of ls and of wildcards in the C.UTF-8 locale
  return a < b ? -1 : a > b ? 1 : 0;
};

export const USERS = { 0: "root", 1000: "student" };
export class FileSystem {
  constructor() { this.nextInode = 2; this.umask = 0o022; this.clock = () => 0; this.uid = 1000; this.root = this.make("dir", 0o755, 0); this.root.up = this.root; this.root.nlink = 2; }
  make(type, mode, uid = this.uid) { const now = this.clock(); return { ino: this.nextInode++, type, mode, uid, nlink: 0, mtime: now, atime: now, ctime: now, ...(type === "dir" ? { kids: new Map() } : { data: "" }) }; }
  /** May the user read (4), write (2) or execute (1) this? */
  may(node, bit) { return this.uid === 0 || Boolean((node.mode >> (node.uid === this.uid ? 6 : 0)) & bit); }

  /** The inode at a path; null when it does not exist. With follow = false a link at the end is returned itself. */
  find(path, cwd = "/", { follow = true, depth = 0 } = {}) {
    if (path === "") return null;
    if (depth > 20) fail("ELOOP");
    let at = path.startsWith("/") ? this.root : this.find(cwd), where = path.startsWith("/") ? "/" : cwd;
    const parts = path.split("/").filter((p) => p && p !== ".");
    if (!at) return null;
    for (let i = 0; i < parts.length; i++) {
      if (at.type !== "dir") fail("ENOTDIR");
      if (!this.may(at, 1)) fail("EACCES");
      if (parts[i] === "..") { at = at.up; where = parent(where); continue; }
      let next = at.kids.get(parts[i]);
      if (!next) return null;
      const last = i === parts.length - 1;
      if (next.type === "link" && (!last || follow || path.endsWith("/"))) next = this.find(next.target, where, { depth: depth + 1 });
      if (!next) return null;
      where = absolute(parts[i], where); at = next;
    }
    if (path.endsWith("/") && at.type !== "dir") fail("ENOTDIR");
    return at;
  }
  get(path, cwd, opts) { return this.find(path, cwd, opts) ?? fail("ENOENT"); }
  /** The directory a new name goes to, and the name. */
  spot(path, cwd) {
    const clean = path.replace(/\/+$/, "") || "/", at = clean.lastIndexOf("/"), dir = this.get(at < 0 ? "." : clean.slice(0, at) || "/", cwd);
    if (dir.type !== "dir") fail("ENOTDIR");
    return { dir, name: clean.slice(at + 1) };
  }
  put(dir, name, node) {
    if (!this.may(dir, 2)) fail("EACCES");
    dir.kids.set(name, node); node.nlink++; dir.mtime = this.clock();
    if (node.type === "dir") { node.up = dir; node.nlink = 2; dir.nlink++; }
    return node;
  }
  drop(dir, name) {
    if (!this.may(dir, 2)) fail("EACCES");
    const node = dir.kids.get(name);
    dir.kids.delete(name); node.nlink--; dir.mtime = this.clock();
    if (node.type === "dir") dir.nlink--;
  }
  create(path, cwd, mode = 0o666 & ~this.umask) { const { dir, name } = this.spot(path, cwd); return this.put(dir, name, this.make("file", mode)); }
  mkdir(path, cwd, mode = 0o777 & ~this.umask) {
    if (this.find(path, cwd, { follow: false })) fail("EEXIST");
    const { dir, name } = this.spot(path, cwd);
    return this.put(dir, name, this.make("dir", mode));
  }
  /** mkdir -p */
  mkdirs(path, cwd = "/") { let p = ""; for (const x of absolute(path, cwd).split("/").slice(1)) { p += `/${x}`; if (x && !this.find(p)) this.mkdir(p); } return this.get(absolute(path, cwd)); }
  unlink(path, cwd) {
    const node = this.get(path, cwd, { follow: false });
    if (node.type === "dir") fail("EISDIR");
    const { dir, name } = this.spot(path, cwd);
    this.drop(dir, name);
  }
  rmdir(path, cwd) {
    const node = this.get(path, cwd, { follow: false });
    if (node.type !== "dir") fail("ENOTDIR");
    if (node.kids.size) fail("ENOTEMPTY");
    const { dir, name } = this.spot(path, cwd);
    if (!name || name === ".") fail("EINVAL");
    this.drop(dir, name);
  }
  rename(from, to, cwd) {
    const node = this.get(from, cwd, { follow: false }), a = this.spot(from, cwd), b = this.spot(to, cwd), old = b.dir.kids.get(b.name);
    if (old === node) return;
    for (let d = b.dir; node.type === "dir"; d = d.up) { if (d === node) fail("EINVAL"); if (d === d.up) break; }
    if (old) { if (old.type === "dir" && node.type !== "dir") fail("EISDIR"); if (old.type === "dir" && old.kids.size) fail("ENOTEMPTY"); if (old.type !== "dir" && node.type === "dir") fail("ENOTDIR"); this.drop(b.dir, b.name); }
    this.drop(a.dir, a.name); this.put(b.dir, b.name, node);
  }
  link(from, to, cwd) { const node = this.get(from, cwd, { follow: false }); if (node.type === "dir") fail("EPERM"); if (this.find(to, cwd, { follow: false })) fail("EEXIST"); const { dir, name } = this.spot(to, cwd); this.put(dir, name, node); }
  mkfifo(path, cwd, mode = 0o666 & ~this.umask) { if (this.find(path, cwd, { follow: false })) fail("EEXIST"); const { dir, name } = this.spot(path, cwd); this.put(dir, name, this.make("fifo", mode)); }
  symlink(target, to, cwd) { if (this.find(to, cwd, { follow: false })) fail("EEXIST"); const { dir, name } = this.spot(to, cwd), n = this.make("link", 0o777); n.target = target; n.data = target; this.put(dir, name, n); }
  read(path, cwd) { const n = this.get(path, cwd); if (n.type === "dir") fail("EISDIR"); if (!this.may(n, 4)) fail("EACCES"); return n.data; }
  /** Writes a whole file, making it and its directories when they are missing. */
  write(path, data, cwd = "/", mode) { const p = absolute(path, cwd); this.mkdirs(parent(p)); const n = this.find(p) ?? this.create(p, "/", mode); n.data = data; n.mtime = this.clock(); if (mode) n.mode = mode; delete n.exe; return n; }
  names(node) { return [...node.kids.keys()].sort(byName); }
}
/** 0o754 → "rwxr-xr--" */
export const modeText = (mode) => [6, 3, 0].map((s) => "rwx".split("").map((c, i) => ((mode >> s) & (4 >> i) ? c : "-")).join("")).join("");
/** chmod's language: "755", "u+x,go-w", "a=r" */
export function newMode(old, text) {
  if (/^[0-7]{1,4}$/.test(text)) return parseInt(text, 8);
  let mode = old;
  for (const part of text.split(",")) {
    const m = /^([ugoa]*)((?:[-+=](?:[ugo]|[rwxX]*))+)$/.exec(part);
    if (!m) return null;
    const who = !m[1] || m[1].includes("a") ? "ugo" : m[1];
    for (const [, op, perms] of m[2].matchAll(/([-+=])([ugo]|[rwxX]*)/g)) for (const w of new Set(who)) {
      const shift = { u: 6, g: 3, o: 0 }[w], bits = (/[ugo]/.test(perms) ? (mode >> { u: 6, g: 3, o: 0 }[perms]) & 7 : [...perms].reduce((s, p) => s | (p === "X" ? (old & 0o111 ? 1 : 0) : { r: 4, w: 2, x: 1 }[p]), 0)) << shift;
      mode = op === "+" ? mode | bits : op === "-" ? mode & ~bits : (mode & ~(7 << shift)) | bits;
    }
  }
  return mode;
}
