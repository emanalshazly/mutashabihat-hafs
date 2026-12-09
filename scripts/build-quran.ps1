# Rebuild with PowerShell 7 using the official, pinned Tanzil XML downloads.
[CmdletBinding()]
param([switch] $Check)

$ErrorActionPreference = 'Stop'
$dataDir = Join-Path $PSScriptRoot '../data'
$sourcePath = Join-Path $dataDir 'quran-uthmani.xml'
$metadataPath = Join-Path $dataDir 'quran-data.xml'
$outputPath = Join-Path $dataDir 'quran.js'

function Assert-Data($condition, [string] $errorMessage) {
    if (-not $condition) { throw $errorMessage }
}

$textHash = (Get-FileHash -LiteralPath $sourcePath -Algorithm SHA256).Hash
$metadataHash = (Get-FileHash -LiteralPath $metadataPath -Algorithm SHA256).Hash
Assert-Data ($textHash -eq '8C5AEAE20363A98F6963720D29FCE040CA8B56A8E75F8B564C257FCE7F6D0417') 'Unexpected text source hash.'
Assert-Data ($metadataHash -eq '8867C1D88191472ADEC9DB694B3CD9F135B1A2EF580574D32CF888DCB22C5C7A') 'Unexpected division metadata hash.'

$textXml = [xml][IO.File]::ReadAllText($sourcePath)
$metadata = [xml][IO.File]::ReadAllText($metadataPath)
$copyright = $textXml.SelectSingleNode('/comment()').Value
$surahNodes = $textXml.SelectNodes('/quran/sura')
$surahMeta = $metadata.SelectNodes('/quran/suras/sura')
$quarterNodes = $metadata.SelectNodes('/quran/hizbs/quarter')
$juzNodes = $metadata.SelectNodes('/quran/juzs/juz')
Assert-Data ($copyright.Contains('Tanzil Quran Text (Uthmani, Version 1.1)')) 'Unexpected source edition.'
Assert-Data ($surahNodes.Count -eq 114 -and $surahMeta.Count -eq 114) 'Expected 114 surahs.'
Assert-Data ($quarterNodes.Count -eq 240 -and $juzNodes.Count -eq 30) 'Expected 240 quarters and 30 juz.'

$quarterStarts = @{}
for ($i = 0; $i -lt $quarterNodes.Count; $i++) {
    $quarter = $quarterNodes[$i]
    $key = '{0}:{1}' -f $quarter.GetAttribute('sura'), $quarter.GetAttribute('aya')
    Assert-Data ([int]$quarter.GetAttribute('index') -eq $i + 1) "Invalid quarter number for $key."
    $quarterStarts.Add($key, $i + 1)
    if ($i % 8 -eq 0) {
        $juz = $juzNodes[$i / 8]
        $juzKey = '{0}:{1}' -f $juz.GetAttribute('sura'), $juz.GetAttribute('aya')
        Assert-Data ($juzKey -eq $key) "Juz and quarter starts disagree at $key."
    }
}

$names = [Collections.Generic.List[string]]::new()
$rows = [Collections.Generic.List[string]]::new()
$quarterNumber = 0
for ($s = 0; $s -lt $surahNodes.Count; $s++) {
    $surah = $surahNodes[$s]
    $sNum = [int]$surah.GetAttribute('index')
    $surahName = $surah.GetAttribute('name')
    $meta = $surahMeta[$s]
    Assert-Data ($sNum -eq $s + 1 -and [int]$meta.GetAttribute('index') -eq $sNum) "Unexpected surah number $sNum."
    Assert-Data ($surahName -ceq $meta.GetAttribute('name')) "Surah name mismatch for $sNum."
    $names.Add($surahName)
    $verses = $surah.SelectNodes('aya')
    Assert-Data ($verses.Count -eq [int]$meta.GetAttribute('ayas')) "Wrong verse total for surah $sNum."
    Assert-Data ($rows.Count -eq [int]$meta.GetAttribute('start')) "Wrong start position for surah $sNum."
    for ($a = 0; $a -lt $verses.Count; $a++) {
        $verse = $verses[$a]
        $aNum = [int]$verse.GetAttribute('index')
        $key = '{0}:{1}' -f $sNum, $aNum
        Assert-Data ($aNum -eq $a + 1) "Unexpected ayah number $key."
        if ($quarterStarts.ContainsKey($key)) {
            $quarterNumber++
            Assert-Data ($quarterStarts[$key] -eq $quarterNumber) "Out-of-order division $key."
        }
        Assert-Data ($quarterNumber -gt 0) 'First verse has no assigned quarter.'
        # Unnumbered surah-opening basmalas are stored in a separate XML
        # attribute. The numbered basmala in 1:1 belongs to the verse text.
        $text = $verse.GetAttribute('text')
        Assert-Data (-not [string]::IsNullOrWhiteSpace($text)) "Empty verse $key."
        $rows.Add((ConvertTo-Json -Compress -InputObject @($sNum, $aNum, $quarterNumber, $text)))
    }
}
Assert-Data ($rows.Count -eq 6236 -and $quarterNumber -eq 240) 'Incomplete verse or division data.'

$source = [ordered]@{
    name = 'مشروع تنزيل'
    url = 'https://tanzil.net'
    licenseUrl = 'https://tanzil.net/docs/Text_License'
    edition = 'Tanzil Quran Text (Uthmani, Version 1.1)'
    textDownload = 'https://tanzil.net/pub/download/index.php?quranType=uthmani&outType=xml&marks=true&sajdah=true&tatweel=true&agree=true'
    textSha256 = $textHash.ToLowerInvariant()
    metadataUrl = 'https://tanzil.net/res/text/metadata/quran-data.xml'
    metadataCredit = 'Tanzil.info, 2008–2009, CC BY. Quran Metadata v1.0'
    metadataSha256 = $metadataHash.ToLowerInvariant()
}
$namesJson = ConvertTo-Json -Compress -InputObject $names
$sourceJson = ConvertTo-Json -Compress -InputObject $source
$payload = "/*$copyright*/`n// Quran Metadata v1.0 (C) 2008-2009 Tanzil.info, CC BY.`nglobalThis.QURAN_DATA = {`n  `"surahs`": $namesJson,`n  `"verses`": [`n" +
    [string]::Join(",`n", $rows) + "`n  ],`n  `"source`": $sourceJson`n};`n"

if ($Check) {
    Assert-Data ([string]::Equals([IO.File]::ReadAllText($outputPath), $payload, [StringComparison]::Ordinal)) 'quran.js differs from the regenerated source text and division data.'
} else {
    [IO.File]::WriteAllText($outputPath, $payload, [Text.UTF8Encoding]::new($false))
}
Write-Output 'PASS — 6,236 verses, 114 surahs, 30 juz, 60 hizb and 240 quarters. Source files match pinned SHA-256 hashes.'
