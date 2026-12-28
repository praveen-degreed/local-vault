#!/usr/bin/env bash
# Signs an APK with a key passed in the environment. With EXPECTED_CERT_SHA256 set, an APK signed with any
# other key is refused: Android accepts an update only from the key of the installed app.
# Usage: ANDROID_KEYSTORE_BASE64=... ANDROID_KEYSTORE_PASSWORD=... scripts/sign-apk.sh <in.apk> <out.apk>
set -euo pipefail

input=$1
output=$2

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

cert=$("$tools/apksigner" verify --print-certs "$work/signed.apk" | sed -n 's/.*certificate SHA-256 digest: //p' | head -1)
if [ -n "${EXPECTED_CERT_SHA256:-}" ] && [ "$cert" != "$EXPECTED_CERT_SHA256" ]; then
  echo "The APK is signed with key $cert, not the expected one, so it was not kept." >&2
  exit 1
fi
mv "$work/signed.apk" "$output"
echo "Signed $output with key $cert."
