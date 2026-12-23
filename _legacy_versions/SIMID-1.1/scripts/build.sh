#!/usr/bin/env bash

set -e

INPUT=index.bs
OUTPUT=SIMID_1.1_spec_post_release.html
BIKESHED_URL=https://www.w3.org/publications/spec-generator/

cd "$(dirname "$0")/.."

echo "Linting $INPUT ..."
messages=$(curl --fail --silent --show-error "$BIKESHED_URL" \
  -F "file=@$INPUT" -F type=bikeshed-spec -F die-on=nothing -F output=messages)
if [[ -n $messages ]]; then
  printf '%s\n' "$messages"
fi

echo -n "Building $OUTPUT ..."
temp_output=$(mktemp "$OUTPUT.XXXXXX")
trap 'rm -f -- "$temp_output"' EXIT
curl --fail --silent --show-error "$BIKESHED_URL" \
  -F "file=@$INPUT" -F type=bikeshed-spec -F die-on=nothing -F output=html >"$temp_output"
mv -f -- "$temp_output" "$OUTPUT"
echo " Done."
