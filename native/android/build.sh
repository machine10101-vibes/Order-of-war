#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
sdk=${ANDROID_HOME:?}
bt=${BUILD_TOOLS:-$sdk/build-tools/35.0.0}
jar=${ANDROID_PLATFORM:-$sdk/platforms/android-35/android.jar}
mkdir -p work/classes work/data dist
cp work/game.html work/data/game.html
cp release.pub work/data/release.pub
"$bt/aapt2" compile --dir android/res -o work/res.zip
"$bt/aapt2" link -o work/base.apk -I "$jar" --manifest android/AndroidManifest.xml -A work/data work/res.zip
java -m jdk.compiler/com.sun.tools.javac.Main -source 11 -target 11 -classpath "$jar" -d work/classes android/*.java
java -cp "$bt/lib/d8.jar" com.android.tools.r8.D8 --min-api 28 --lib "$jar" --output work work/classes/games/grt/orderofwar/*.class
(cd work; zip -q base.apk classes.dex)
"$bt/zipalign" -f 4 work/base.apk work/aligned.apk
version=$(node -p "require('../package.json').version")
apk=dist/Order-of-War-$version.apk
"$bt/apksigner" sign --ks "$KEYSTORE" --ks-pass env:STORE_PASS --out "$apk" work/aligned.apk
"$bt/apksigner" verify --verbose "$apk"
"$bt/aapt" dump badging "$apk" | head -10
