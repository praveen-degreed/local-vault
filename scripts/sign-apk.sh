#!/usr/bin/env bash
# Signs an APK with the owner's key and refuses to hand over one signed with any other key.
# Usage: ANDROID_KEYSTORE_BASE64=... ANDROID_KEYSTORE_PASSWORD=... scripts/sign-apk.sh <in.apk> <out.apk>
set -euo pipefail

input=$1
output=$2

# Public fingerprint (SHA-256) of the owner's certificate; not a secret. Android accepts an update only
# from this same key, so a build signed with another one must never be released.
expected=${EXPECTED_CERT_SHA256:-6d5d8fd543ee36d81dc49ed74b8b1d20a63c2b8e1f45a199407fb6a35695dcde}

: "${ANDROID_KEYSTORE_BASE64:?is not set}"
: "${ANDROID_KEYSTORE_PASSWORD:?is not set}"
: "${ANDROID_HOME:?is not set}"

tools=$ANDROID_HOME/build-tools/$(ls "$ANDROID_HOME/build-tools" | sort -V | tail -1)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

(umask 077 && printf '%s' "$ANDROID_KEYSTORE_BASE64" | base64 --decode > "$work/key.jks")
# A password read from a file can end in a line break, which is not part of it.
ANDROID_KEYSTORE_PASSWORD=$(printf '%s' "$ANDROID_KEYSTORE_PASSWORD")
export ANDROID_KEYSTORE_PASSWORD

"$tools/zipalign" -f -p 4 "$input" "$work/aligned.apk"
"$tools/apksigner" sign --ks "$work/key.jks" --ks-key-alias "${ANDROID_KEY_ALIAS:-localvault}" \
  --ks-pass env:ANDROID_KEYSTORE_PASSWORD --out "$work/signed.apk" "$work/aligned.apk"

if ! "$tools/apksigner" verify --print-certs "$work/signed.apk" | grep -q "certificate SHA-256 digest: $expected\$"; then
  echo "The APK is not signed with the expected key, so it was not kept." >&2
  exit 1
fi
mv "$work/signed.apk" "$output"
echo "Signed $output with the expected key."
