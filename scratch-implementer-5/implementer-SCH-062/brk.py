import subprocess, sys, json

# usage: brk.py <checkout> <file> <old> <new> <test command>
checkout, path, old, new, cmd = sys.argv[1:6]
full = f"{checkout}/{path}"
src = open(full).read()
mut = src
for o, n in zip(old.split("|||"), new.split("|||")):
    if o not in mut:
        print("OLD NOT FOUND", o)
        sys.exit(1)
    mut = mut.replace(o, n, 1)
open(full, "w").write(mut)
try:
    out = subprocess.run(
        ["bash", "/home/choin/git/code-factory/scripts/run.sh", checkout, cmd + " 2>&1"],
        capture_output=True, text=True, timeout=500,
    ).stdout
finally:
    open(full, "w").write(src)
lines = out.splitlines()
keep = [l for l in lines if ("FAIL" in l or "❯ " in l and ".test." in l or "AssertionError" in l or "Error:" in l or "passed" in l or "failed" in l or "spec.ts:" in l)]
print("\n".join(keep[:40]))
