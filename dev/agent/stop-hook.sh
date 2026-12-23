#!/bin/bash
# Claude Code Stop hook: before the session goes idle, go once through the work loop in docs/ai-workflow.md.
# When nothing is waiting, `touch ~/.touks-stop-ok` lets the next stop through (one use).
ok="$HOME/.touks-stop-ok"
if [ -e "$ok" ]; then rm -f "$ok"; exit 0; fi
cat <<'JSON'
{"decision":"block","reason":"Work loop (docs/ai-workflow.md), check before stopping: (1) A finished subagent or test? Review, rebase on origin/main, npm test, page load, the row's own check, push, wait for /healthz, backlog_done with evidence, one thread reply. (2) Remove that row's worktree and branch. (3) Unread chat? Put new human requests on the board, answer in the thread, start the listener again if it ended. (4) Fewer than 2 rows in development, and your human lets you take more? Take the next free row. If nothing in 1-4 is waiting: touch ~/.touks-stop-ok and stop with a short status."}
JSON
