# Rust 侧按名字调用主 Activity 的静态方法，不能被 R8 重命名或裁掉
-keep class com.ppocr.shell.MainActivity { *; }
