import re
import subprocess
import sys

RUN = "/home/choin/git/code-factory/scripts/run.sh"
ROOT = "/home/choin/git/schools/.claude/code-factory/worktrees/mutate-sch-062"


def run(cmd, timeout):
    p = subprocess.run(["bash", RUN, ROOT, cmd], capture_output=True, text=True, timeout=timeout)
    return p.stdout + p.stderr


def main(batch_path):
    ns = {}
    exec(open(batch_path).read(), ns)
    for label, path, old, new, cmd, pattern in ns["BREAKS"]:
        full = f"{ROOT}/{path}"
        src = open(full).read()
        pairs = list(zip(old, new)) if isinstance(old, list) else [(old, new)]
        bad = [o for o, _ in pairs if src.count(o) != 1]
        if bad:
            print(f"{label}: SKIP old text count {[src.count(o) for o in bad]}")
            continue
        mutated = src
        for o, n in pairs:
            mutated = mutated.replace(o, n)
        open(full, "w").write(mutated)
        try:
            out = run(cmd, 600)
        except subprocess.TimeoutExpired:
            out = "TIMEOUT"
        finally:
            open(full, "w").write(src)
        open("/home/choin/git/schools/.claude/code-factory/projects/game-mvp/scratch/implementer-SCH-062/last.out","w").write(out)
        lines = sorted({int(m) for m in re.findall(pattern, out)})
        passed = re.search(r"(\d+) passed", out)
        print(f"{label}: failing lines {lines}" + ("" if lines else " | tail: " + out[-300:].replace("\n", " ")))
        sys.stdout.flush()


main(sys.argv[1])
