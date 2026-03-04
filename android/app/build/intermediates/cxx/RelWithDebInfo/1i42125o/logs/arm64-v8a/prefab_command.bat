@echo off
"C:\\Program Files\\Java\\jdk-21\\bin\\java" ^
  --class-path ^
  "C:\\temp\\gradle\\caches\\modules-2\\files-2.1\\com.google.prefab\\cli\\2.1.0\\aa32fec809c44fa531f01dcfb739b5b3304d3050\\cli-2.1.0-all.jar" ^
  com.google.prefab.cli.AppKt ^
  --build-system ^
  cmake ^
  --platform ^
  android ^
  --abi ^
  arm64-v8a ^
  --os-version ^
  24 ^
  --stl ^
  c++_shared ^
  --ndk-version ^
  27 ^
  --output ^
  "C:\\Users\\吳東謙\\AppData\\Local\\Temp\\agp-prefab-staging873128056830991075\\staged-cli-output" ^
  "C:\\temp\\gradle\\caches\\8.13\\transforms\\03576fc970fdb9765706ec8965f85b8c\\transformed\\react-android-0.83.2-release\\prefab" ^
  "C:\\temp\\gradle\\caches\\8.13\\transforms\\fb9928bfeaca476f41a94538d597606c\\transformed\\hermes-android-0.14.1-release\\prefab" ^
  "C:\\temp\\gradle\\caches\\8.13\\transforms\\b1f23f774949329b63cc174fff1692bf\\transformed\\fbjni-0.7.0\\prefab"
