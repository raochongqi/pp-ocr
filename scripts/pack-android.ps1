# 打包 Android 产物：strip 预编译 so、对齐、签名。
#
# 用法： .\pack-android.ps1 -InputApk <未签名 apk> -OutputApk <输出 apk>

param(
    [Parameter(Mandatory = $true)][string]$InputApk,
    [Parameter(Mandatory = $true)][string]$OutputApk
)

$ErrorActionPreference = "Stop"
$ndk = "D:\AndroidSDK\ndk\28.2.13676358\toolchains\llvm\prebuilt\windows-x86_64\bin\llvm-strip.exe"
$buildTools = "D:\AndroidSDK\build-tools\35.0.0"
$keystore = "$env:USERPROFILE\.android\debug.keystore"
$work = Join-Path $env:TEMP ("strip-" + [guid]::NewGuid().ToString("N"))

New-Item -ItemType Directory -Force -Path $work | Out-Null
$stage = Join-Path $work "app.apk"
Copy-Item $InputApk $stage

Add-Type -AssemblyName System.IO.Compression.FileSystem

# ORT/NDK 带的 libc++_shared 是未 strip 的，AGP 不会处理 jniLibs 里的预编译库
$zip = [System.IO.Compression.ZipFile]::Open($stage, "Update")
$targets = $zip.Entries | Where-Object { $_.FullName -like "lib/*/libc++_shared.so" }
foreach ($entry in $targets) {
    $raw = Join-Path $work "raw.so"
    $stripped = Join-Path $work "stripped.so"
    [System.IO.Compression.ZipFileExtensions]::ExtractToFile($entry, $raw, $true)
    Copy-Item $raw $stripped -Force
    & $ndk --strip-all $stripped
    if ($LASTEXITCODE -ne 0) { throw "strip 失败：$($entry.FullName)" }
    $before = (Get-Item $raw).Length
    $after = (Get-Item $stripped).Length
    $entry.Delete()
    $null = [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $stripped, $entry.FullName, [System.IO.Compression.CompressionLevel]::NoCompression)
    Write-Host ("strip {0}: {1:N1} MB -> {2:N1} MB" -f $entry.FullName, ($before / 1MB), ($after / 1MB))
}
$zip.Dispose()

# 库是按 mmap 加载的，改过 zip 之后必须重新按页对齐
$aligned = Join-Path $work "aligned.apk"
& (Join-Path $buildTools "zipalign.exe") -f -p 4 $stage $aligned
if ($LASTEXITCODE -ne 0) { throw "zipalign 失败" }

& (Join-Path $buildTools "apksigner.bat") sign --ks $keystore --ks-pass pass:android --key-pass pass:android --out $OutputApk $aligned
if ($LASTEXITCODE -ne 0) { throw "签名失败" }

Remove-Item $work -Recurse -Force
Write-Host ("输出：{0} ({1:N1} MB)" -f $OutputApk, ((Get-Item $OutputApk).Length / 1MB))