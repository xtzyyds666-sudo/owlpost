#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
sdk=${ANDROID_HOME:-${ANDROID_SDK_ROOT:?Android SDK missing}}
b=$sdk/build-tools/35.0.0
platform=$sdk/platforms/android-35/android.jar
if [ ! -f "$platform" ] || [ ! -f "$b/aapt2" ]; then
  "$sdk/cmdline-tools/latest/bin/sdkmanager" 'platforms;android-35' 'build-tools;35.0.0'
fi
mkdir -p classes apk assets
cp ../dist/index.html assets/
"$b/aapt2" compile --dir res -o res.zip
"$b/aapt2" link -I "$platform" --manifest AndroidManifest.xml -A assets -o unaligned.apk res.zip
javac -encoding UTF-8 -source 8 -target 8 -bootclasspath "$platform" -d classes MainActivity.java
"$b/d8" --min-api 26 --lib "$platform" --output apk classes/club/owlpost/mobile/*.class
(cd apk && zip -q ../unaligned.apk classes.dex)
"$b/zipalign" -f 4 unaligned.apk aligned.apk
if [ ! -f debug.p12 ]; then
  keytool -genkeypair -keystore debug.p12 -alias owl -storetype PKCS12 -storepass android -keypass android -keyalg RSA -keysize 3072 -validity 9800 -dname "CN=Owl Post Test"
fi
"$b/apksigner" sign --ks debug.p12 --ks-pass pass:android --out OwlPost.apk aligned.apk
"$b/apksigner" verify --verbose OwlPost.apk
