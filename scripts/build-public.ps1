# Stage the public static app only. Each run starts with an empty directory.
[CmdletBinding()]
param([string] $OutputDirectory)

$ErrorActionPreference = 'Stop'
$sourceRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
if ([string]::IsNullOrWhiteSpace($OutputDirectory)) {
    $OutputDirectory = Join-Path ([IO.Path]::GetTempPath()) ('mutashabihat-public-' + [guid]::NewGuid().ToString('N'))
}
$releaseRoot = [IO.Path]::GetFullPath($OutputDirectory)
if ((Test-Path -LiteralPath $releaseRoot) -and @(Get-ChildItem -LiteralPath $releaseRoot -Force).Count) {
    throw 'Choose an empty output directory for a new release.'
}

$files = @(
    'index.html', 'styles.css', 'THIRD-PARTY-NOTICES.md',
    'manifest.webmanifest', 'sw.js', 'icon.svg',
    'icons/icon-192.png', 'icons/icon-512.png',
    'assets/Amiri-Regular.ttf', 'assets/AmiriQuran.ttf',
    'assets/NotoSansArabic-Regular.ttf', 'assets/Amiri-OFL.txt', 'assets/Noto-OFL.txt'
)
$entry = [IO.File]::ReadAllText((Join-Path $sourceRoot 'index.html'))
foreach ($script in [regex]::Matches($entry, '<script defer src="\./((?:data/)?[\w-]+\.js)"></script>')) {
    $files += $script.Groups[1].Value
}
$lazyManifest = [IO.File]::ReadAllText((Join-Path $sourceRoot 'data/scripts.js'))
foreach ($script in [regex]::Matches($lazyManifest, '"(data/[\w-]+\.js)"')) {
    $files += $script.Groups[1].Value
}
foreach ($icon in @('favicon.ico', 'favicon.svg', 'favicon.png', 'apple-touch-icon.png')) {
    if (Test-Path -LiteralPath (Join-Path $sourceRoot $icon) -PathType Leaf) { $files += $icon }
}
foreach ($relative in $files) {
    $sourceFile = Join-Path $sourceRoot $relative
    if (-not (Test-Path -LiteralPath $sourceFile -PathType Leaf)) { throw "Missing public file $relative." }
}
foreach ($relative in $files) {
    $target = Join-Path $releaseRoot $relative
    [void][IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($target))
    [IO.File]::Copy((Join-Path $sourceRoot $relative), $target)
}
# Stamp the service worker so each release gets its own cache.
$digests = foreach ($relative in ($files | Sort-Object -Unique)) {
    "$relative " + (Get-FileHash -LiteralPath (Join-Path $releaseRoot $relative) -Algorithm SHA256).Hash
}
$sha = [Security.Cryptography.SHA256]::Create()
$build = -join ($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($digests -join "`n"))[0..7] | ForEach-Object { $_.ToString('x2') })
$workerPath = Join-Path $releaseRoot 'sw.js'
$worker = [IO.File]::ReadAllText($workerPath)
$marker = 'const BUILD = "dev";'
if (-not $worker.Contains($marker)) { throw 'sw.js has no build marker to stamp.' }
[IO.File]::WriteAllText($workerPath, $worker.Replace($marker, "const BUILD = `"$build`";"), [Text.UTF8Encoding]::new($false))
Write-Output $releaseRoot
