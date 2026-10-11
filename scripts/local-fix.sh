#!/bin/sh
# usage: [LOCAL_MODEL=deepseek/deepseek-flash] scripts/local-fix.sh <ticket.md> "<test command>" <files to edit...>
set -u
ticket="$1"
testCommand="$2"
shift 2
logDirectory="${LOCAL_FIX_LOGS:-${TMPDIR:-/tmp}/local-fix}"
mkdir -p "$logDirectory"
log="$logDirectory/$(basename "$ticket" .md)-$(date +%H%M%S).log"

OLLAMA_API_BASE="${OLLAMA_API_BASE:-http://127.0.0.1:11434}" aider \
  --model "${LOCAL_MODEL:-ollama_chat/qwen3-coder:30b}" \
  --edit-format "${EDIT_FORMAT:-diff}" \
  --no-auto-commits --no-dirty-commits --yes-always \
  --no-show-model-warnings --no-check-update --no-analytics --no-pretty --no-stream \
  --map-tokens 0 \
  --read docs/agent-brief.md \
  --test-cmd "$testCommand" --auto-test \
  --message-file "$ticket" \
  "$@" > "$log" 2>&1

echo "log: $log"
echo "--- files changed ---"
git diff --stat -- "$@"
echo "--- final test run ---"
sh -c "$testCommand" 2>&1 | grep -E "^\+   - |Tests |FAIL" | head -15
