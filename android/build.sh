#!/usr/bin/env bash
# Local test APK from the complete web/ directory. The private test key
# remains outside the web root and is never embedded in the application.
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."
root=$PWD
out="$root/target/android"
vendor="$out/vendor"
mkdir -p "$vendor" "$out/classes" "$out/dex" "$out/res/drawable-nodpi"
cd "$vendor"
obtain(){
  local path="$1" digest="$2" file
  file=$(basename "$path")
  if [ ! -f "$file" ]; then
    curl -fsSL --retry 2 -o "$file" "https://dl.google.com/dl/android/maven2/com/android/tools/$path"
  fi
  printf '%s  %s\n' "$digest" "$file" | sha256sum --check
}
obtain build/aapt2/9.5.3-16666295/aapt2-9.5.3-16666295-linux.jar fa1014cb1431622d292ef55ba870e75882ea19987bec541698b912f446a2d08f
obtain build/apksig/9.5.3/apksig-9.5.3.jar 7ae2e5980c77d853e3513074ee7c822bbdcdcde1668889d17faa7fe8bc8aa821
obtain r8/9.6.3/r8-9.6.3.jar 1b6a1ae2e088c7821256c71e1e5df7b0d0b1e4ed397bede779bfe116754895ac
if [ ! -f android.jar ]; then
  curl -fsSL --retry 2 'https://android.googlesource.com/platform/prebuilts/sdk/+/refs/heads/main/35/public/android.jar?format=TEXT' | base64 -d > android.jar
fi
echo 'ee568219aa3754977207a8fd849fdbf3a299658dd26dd0907d39ca830587f8aa  android.jar' | sha256sum --check
unzip -qo aapt2-9.5.3-16666295-linux.jar aapt2
chmod u+x aapt2
cd "$out"
cp "$root/web/assets/icons/192.png" res/drawable-nodpi/nullgrad.png
vendor/aapt2 compile --dir res -o icons.zip
vendor/aapt2 link --manifest "$root/android/AndroidManifest.xml" -I vendor/android.jar \
  -A "$root/web" -0 mp3 -0 wasm -0 gz -o resources.apk icons.zip
java -m jdk.compiler/com.sun.tools.javac.Main -source 8 -target 8 -Xlint:-options \
  -bootclasspath vendor/android.jar -encoding UTF-8 -d classes "$root/android/GameActivity.java"
java -cp vendor/r8-9.6.3.jar com.android.tools.r8.D8 --min-api 26 --lib vendor/android.jar \
  --output dex classes/io/enzocage/nullgrad/*.class
python3 "$root/android/bundle.py"

if [ ! -f local.p12 ]; then
  openssl rand -hex 32 > local.secret
  keytool -genkeypair -keyalg RSA -keysize 3072 -validity 3650 \
    -storetype PKCS12 -keystore local.p12 -storepass:file local.secret \
    -alias local -dname "CN=Nullgrad Local Test"
fi
java -m jdk.compiler/com.sun.tools.javac.Main -classpath vendor/apksig-9.5.3.jar -d . "$root/android/Sign.java"
NG_LOCAL_PASSWORD=$(cat local.secret) java -cp .:vendor/apksig-9.5.3.jar Sign local.p12 unsigned.apk Nullgrad.apk
python3 "$root/android/bundle.py" "$out/Nullgrad.apk"
vendor/aapt2 dump badging Nullgrad.apk > report.txt
grep -E '^(package:|minSdkVersion|targetSdkVersion|launchable-activity|uses-permission)' report.txt
if grep -q 'android.permission.INTERNET' report.txt; then exit 1; fi
sha256sum Nullgrad.apk
