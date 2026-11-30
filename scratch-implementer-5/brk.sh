#!/bin/bash
# usage: brk.sh <file> <sed-expr>
cd /home/choin/git/schools/.claude/code-factory/worktrees/mutate-SCH-057 || exit 1
sed -i -E "$2" "$1"
git diff --stat | tail -1
npx vitest run src/palette-guard.test.ts 2>&1 | grep -E "palette-guard.test.ts:[0-9]+:[0-9]+|FAIL|Tests " | sort -u | head -6
git checkout -- "$1"
git diff --exit-code >/dev/null && echo reset-ok
