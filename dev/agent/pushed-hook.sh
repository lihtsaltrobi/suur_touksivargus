#!/bin/bash
# PostToolUse(Bash): after a successful push to main, remind to mark the backlog rows done.
in=$(cat)
cmd=$(jq -r '.tool_input.command // ""' <<<"$in")
grep -Eq 'git( -C [^ ]+)? push[^|;&]*(:main|origin main)' <<<"$cmd" || exit 0
out=$(jq -r '[.tool_response.stdout,.tool_response.stderr,(.tool_response|tostring)]|map(select(.!=null))|join("\n")' <<<"$in")
# A rejected push prints only hints (git writes "rejected" to stderr): no new commits went to main.
grep -Eq 'rejected|error:|fatal:|hint:|non-fast-forward' <<<"$out" && exit 0
grep -Eq '\.\.[0-9a-f]+ +[^ ]+ -> main' <<<"$out" || exit 0
ids=$(grep -oiE 'b[0-9]{3,4}' <<<"$cmd" | tr a-z A-Z | sort -u | tr '\n' ' ')
msg="Merged to main. Now: check the deploy (the public /healthz contains the commit), then backlog_done for ${ids:-the row(s) in this push} with one-line evidence (commit, deploy run, how checked), one short thread reply with a before/after picture, and clean up the worktree, branch and scratchpad."
jq -n --arg m "$msg" '{hookSpecificOutput:{hookEventName:"PostToolUse",additionalContext:$m}}'
