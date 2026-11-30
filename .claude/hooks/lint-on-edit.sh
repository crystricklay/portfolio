#!/usr/bin/env bash
# PostToolUse hook (Edit|Write|MultiEdit): run `eslint --fix` on the file Claude
# just changed, so lint problems surface immediately instead of in CI.
#
# - Silent (exit 0) for non-JS/TS files, files outside the project, files ESLint
#   ignores, or when dependencies are not installed.
# - Exit 2 when problems remain after auto-fix: Claude Code shows stderr to
#   Claude, which then fixes them. The edit itself has already happened.
# - Warnings alone exit 0 and are not reported; `npm run lint` shows them.
#
# Registered in .claude/settings.json. Input: hook JSON on stdin.
set -uo pipefail

root="${CLAUDE_PROJECT_DIR:-$(pwd)}"

# Hooks run in a non-interactive shell where nvm may not be loaded. Say so
# instead of silently disabling the hook (exit 1 = non-blocking notice).
if ! command -v node >/dev/null 2>&1; then
  echo "lint-on-edit: node not found on PATH; skipping eslint --fix" >&2
  exit 1
fi

# Parse with node (always present in this project) rather than jq.
file=$(node -e '
  let d = "";
  process.stdin.on("data", (c) => (d += c)).on("end", () => {
    try {
      const j = JSON.parse(d);
      process.stdout.write(j.tool_input?.file_path ?? j.tool_response?.filePath ?? "");
    } catch {}
  });
')

[[ -n "$file" && -f "$file" ]] || exit 0
# A symlink could point outside the project, and --fix would write there.
[[ -L "$file" ]] && exit 0
case "$file" in
  *.ts | *.tsx | *.js | *.jsx | *.mjs | *.cjs) ;;
  *) exit 0 ;;
esac

# Only lint files inside this project (resolve symlinks and "..").
real_root=$(cd "$root" && pwd -P) || exit 0
real_dir=$(cd "$(dirname "$file")" && pwd -P) || exit 0
case "$real_dir/" in
  "$real_root"/*) ;;
  *) exit 0 ;;
esac

eslint="$real_root/node_modules/.bin/eslint"
[[ -x "$eslint" ]] || exit 0

if ! out=$(cd "$real_root" && "$eslint" --fix --no-warn-ignored "$real_dir/$(basename "$file")" 2>&1); then
  {
    echo "ESLint still reports problems in $file after --fix:"
    echo "$out"
  } >&2
  exit 2
fi
exit 0
