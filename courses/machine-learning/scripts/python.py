"""Runs the Python programs of the pages and compares what they print with the output that stands in the page.

    pip install numpy==2.4.6 scipy==1.18.0 scikit-learn==1.8.0      # the versions of Pyodide 314.0.8, which the pages load
    python courses/machine-learning/scripts/python.py [--write] [page ...]
"""
import html, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

site = Path(__file__).resolve().parents[3] / "site/machine-learning"
block = re.compile(r'(<div data-widget="python"[^>]*><pre>)(.*?)(</pre><pre class="out">)(.*?)(</pre>)', re.S)
write, only = "--write" in sys.argv, [a for a in sys.argv[1:] if a != "--write"]
env = {**os.environ, "OMP_NUM_THREADS": "1", "OPENBLAS_NUM_THREADS": "1"}


def check(page):
    text, bad = page.read_text(), []

    def run(m):
        r = subprocess.run([sys.executable, "-c", html.unescape(m[2])], capture_output=True, text=True, timeout=120, env=env)
        if r.returncode or r.stdout != html.unescape(m[4]):
            bad.append(r.stderr[-400:] or "other output")
        return m[1] + m[2] + m[3] + html.escape(r.stdout, quote=False) + m[5]

    new, n = block.subn(run, text)
    if write and bad:
        page.write_text(new)
    return page.name, n, bad


pages = [p for p in sorted(site.glob("*.html")) if not only or p.name.split(".")[0] in only]
with ThreadPoolExecutor(4) as pool:
    results = list(pool.map(check, pages))
for name, _, bad in results:
    for b in bad:
        print(name, b)
print(sum(n for _, n, _ in results), "programs,", sum(len(b) for *_, b in results), "written" if write else "differ")
sys.exit(not write and any(b for *_, b in results))
