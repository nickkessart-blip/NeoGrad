$ErrorActionPreference = 'Stop'
try {
    $root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
    $prefix = $root.TrimEnd([IO.Path]::DirectorySeparatorChar) + [IO.Path]::DirectorySeparatorChar
    $patch = Join-Path $root 'patch.txt'
    $content = Get-Content -LiteralPath $patch -Raw -Encoding UTF8
    $pattern = '(?ms)^===FILE:[ \t]*(.*?)[ \t]*===\r?\n(.*?)\r?\n===END===[ \t]*(?:\r?\n|$)'
    $blocks = [regex]::Matches($content, $pattern)
    if ($blocks.Count -eq 0) { throw 'No complete FILE blocks found in patch.txt.' }
    $seen = @{}
    $items = @()
    foreach ($block in $blocks) {
        $name = $block.Groups[1].Value.Trim()
        if ([IO.Path]::IsPathRooted($name)) { throw "Absolute path rejected: $name" }
        $target = [IO.Path]::GetFullPath((Join-Path $root $name))
        if (-not $target.StartsWith($prefix, [StringComparison]::OrdinalIgnoreCase)) { throw "Path outside project rejected: $name" }
        if ($seen.ContainsKey($target)) { throw "Duplicate patch target: $name" }
        $seen[$target] = $true
        $items += [pscustomobject]@{ Name=$name; Target=$target; Text=$block.Groups[2].Value }
    }
    $backup = Join-Path $root ('backup\patch-' + (Get-Date -Format 'yyyyMMdd-HHmmss-fff'))
    $utf8 = New-Object System.Text.UTF8Encoding($false)
    foreach ($item in $items) {
        if (Test-Path -LiteralPath $item.Target) {
            $copy = Join-Path $backup $item.Name
            [IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($copy)) | Out-Null
            Copy-Item -LiteralPath $item.Target -Destination $copy -Force
        }
        [IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($item.Target)) | Out-Null
        [IO.File]::WriteAllText($item.Target, $item.Text, $utf8)
        Write-Host ('[APPLIED] ' + $item.Name) -ForegroundColor Green
    }
    Write-Host ('Applied ' + $items.Count + ' files. Previous files: ' + $backup) -ForegroundColor Cyan
    exit 0
} catch {
    Write-Host ('[ERROR] ' + $_.Exception.Message) -ForegroundColor Red
    exit 1
}
