#!/usr/bin/env bash
set -euo pipefail

# A PR may trigger both APK pipelines. Treat them as alternatives: at least one
# successful build is required, but a failure in the other alternative must not
# fail the PR once every triggered alternative has completed.
apk_workflow_decision() {
  local found="${1:-0}"
  local succeeded="${2:-0}"
  local pending="${3:-0}"
  local failed="${4:-0}"

  if (( succeeded > 0 && pending == 0 )); then
    printf 'success'
  elif (( pending > 0 || found == 0 )); then
    printf 'pending'
  elif (( succeeded == 0 && failed > 0 )); then
    printf 'failure'
  else
    printf 'failure'
  fi
}
