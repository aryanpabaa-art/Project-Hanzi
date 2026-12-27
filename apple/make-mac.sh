#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
test -s Hanzi.html || { echo "Generate Hanzi.html first with npm run offline."; exit 1; }
build=apple/build
stage="$(mktemp -d)"
trap 'rm -rf "$stage"' EXIT
bundle="$stage/Hanzi.app"
mkdir -p "$bundle/Contents/MacOS" "$bundle/Contents/Resources" "$build/SwiftCache"
cp apple/Mac.plist "$bundle/Contents/Info.plist"
cp Hanzi.html apple/Hanzi.icns "$bundle/Contents/Resources/"
plutil -lint "$bundle/Contents/Info.plist"
sdk="$(xcrun --sdk macosx --show-sdk-path)"
# Some Command Line Tools installations keep an old duplicate SwiftBridging map.
# Hide only that exact duplicate from this build. Never change the system SDK.
flags=()
headers="$(dirname "$(xcrun -f swiftc)")/../include/swift"
if [[ -f "$headers/bridging.modulemap" && -f "$headers/module.modulemap" ]] &&
    grep -q '^module SwiftBridging' "$headers/bridging.modulemap" &&
    diff -q <(grep -v '^//' "$headers/bridging.modulemap") <(grep -v '^//' "$headers/module.modulemap") >/dev/null; then
    overlay="$PWD/$build/modules.json"
    python3 - "$headers" "$overlay" <<'PYTHON'
import pathlib, sys, json
out = pathlib.Path(sys.argv[2])
empty = out.with_name('empty.modulemap')
empty.write_text('// Duplicate declaration omitted for this build.\n')
out.write_text(json.dumps({'version':0,'roots':[{'type':'file','name':str(pathlib.Path(sys.argv[1]).resolve()/'module.modulemap'),'external-contents':str(empty)}]}))
PYTHON
    flags+=(-vfsoverlay "$overlay" -Xcc -ivfsoverlay -Xcc "$overlay" -explicit-module-build -j 3)
fi
bins=()
for arch in ${ARCHS:-$(uname -m)}; do
    swiftc ${flags[@]+"${flags[@]}"} -parse-as-library -swift-version 5 -module-cache-path "$PWD/$build/SwiftCache" -target "$arch-apple-macosx14.0" -sdk "$sdk" -O apple/Hanzi.swift -o "$build/Hanzi-$arch"
    bins+=("$build/Hanzi-$arch")
done
lipo -create "${bins[@]}" -output "$bundle/Contents/MacOS/Hanzi"
codesign --force --sign - --timestamp=none "$bundle"
codesign --verify --strict --deep --verbose "$bundle"
ditto -c -k --norsrc --noextattr --keepParent "$bundle" "$build/Hanzi-Mac.zip"
ditto --norsrc --noextattr "$bundle" "$build/Hanzi.app"
echo "Built $build/Hanzi.app and $build/Hanzi-Mac.zip"
