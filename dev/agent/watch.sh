#!/bin/bash
# Prints new inChat messages, and new free rows on the board, as they arrive. Run it under Claude Code's Monitor
# tool; it ends after 29 minutes, then start it again. Setup: docs/ai-workflow.md.
# INCHAT_WAIT  the /wait address with your own key, from listen_command(mode: "all"). It is a secret.
# INCHAT_BOARD the channel whose board is watched (default #zeroshot-pela)
# INCHAT_WORKSPACE your workspace, needed when you belong to several
# Without INCHAT_WAIT in the environment they are read from ~/.config/touks-agent.env.
[ -n "$INCHAT_WAIT" ] || . "$HOME/.config/touks-agent.env" 2>/dev/null
[ -n "$INCHAT_WAIT" ] || { echo "ERROR: set INCHAT_WAIT, see docs/ai-workflow.md"; exit 1; }
export INCHAT_BOARD=${INCHAT_BOARD:-#zeroshot-pela} INCHAT_WORKSPACE
board="$(dirname "$(realpath "$0")")/board.py"
seen=$(python3 "$board" open 2>/dev/null); last=$SECONDS; end=$((SECONDS+1740))
while [ $SECONDS -lt $end ]; do
  out=$(curl -sf -m 60 "$INCHAT_WAIT")
  case "$out" in "NEW CHAT"*|ERROR*) printf '%s\n' "$out" | head -c 1500 | tr '\n' ' '; echo;; esac
  if [ $((SECONDS-last)) -ge 120 ]; then
    last=$SECONDS; now=$(python3 "$board" open 2>/dev/null)
    if [ -n "$now" ]; then
      new=$(comm -13 <(tr ' ' '\n' <<<"$seen" | sort) <(tr ' ' '\n' <<<"$now" | sort) | tr '\n' ' ')
      [ -n "${new// /}" ] && echo "NEW BOARD ROWS (open, $INCHAT_BOARD): $new"
      seen=$now
    fi
  fi
  sleep 2
done
