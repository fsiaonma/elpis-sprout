#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
umask 077
mkdir -p .runtime/Setup.app/Contents/MacOS .runtime/swift
cat > .runtime/Setup.app/Contents/Info.plist <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
<key>CFBundleExecutable</key><string>SproutBailian</string>
<key>CFBundleIdentifier</key><string>local.sprout.BailianSetup</string>
<key>CFBundleName</key><string>SproutBailian</string>
<key>CFBundlePackageType</key><string>APPL</string>
</dict></plist>
PLIST
swiftc -module-cache-path .runtime/swift scripts/BailianSetup.swift -o .runtime/Setup.app/Contents/MacOS/SproutBailian
exec .runtime/Setup.app/Contents/MacOS/SproutBailian "$(command -v node)" "$PWD"
