$ErrorActionPreference = 'Stop'
$env:PSModulePath = (Join-Path $PSHOME 'Modules') + [IO.Path]::PathSeparator + $env:PSModulePath
$root = Split-Path -Parent $PSScriptRoot
$runtimeDir = Join-Path $root 'runtime'
$modelDir = Join-Path $root 'models'
New-Item -ItemType Directory -Force -Path $runtimeDir, $modelDir | Out-Null

function Get-VerifiedFile($url, $dest, $hash) {
    if ((Test-Path -LiteralPath $dest -PathType Leaf) -and ((Get-FileHash -LiteralPath $dest -Algorithm SHA256).Hash -eq $hash)) {
        Write-Host "Verified $([IO.Path]::GetFileName($dest))"
        return
    }
    $tempFile = "$dest.$([guid]::NewGuid()).part"
    try {
        & curl.exe --fail --location --proto '=https' --proto-redir '=https' --retry 2 --output $tempFile $url
        if ($LASTEXITCODE -ne 0) { throw "Download failed for $url" }
        if ((Get-FileHash -LiteralPath $tempFile -Algorithm SHA256).Hash -ne $hash) { throw "SHA256 mismatch for $url" }
        Move-Item -LiteralPath $tempFile -Destination $dest -Force
    } finally {
        if (Test-Path -LiteralPath $tempFile) { Remove-Item -LiteralPath $tempFile -Force }
    }
}

$archive = Join-Path $runtimeDir 'llama-cpu.zip'
$model = 'HY-MT1.5-1.8B-Q4_K_M.gguf'
Get-VerifiedFile 'https://github.com/ggml-org/llama.cpp/releases/download/b12977/llama-b12977-bin-win-cpu-x64.zip' $archive '1c61e1b217253870cd32b1f8b066c8d9873776b30a3f26720f33468361dd78f8'
Get-VerifiedFile "https://huggingface.co/tencent/HY-MT1.5-1.8B-GGUF/resolve/265b2e615a7dc9b06c435dc878829ad99a512ba2/$model" (Join-Path $modelDir $model) '4383ac0c3c8e476de98ff979c2a3f069f8c4fb385e7860cf2d28da896cc477c7'
Expand-Archive -LiteralPath $archive -DestinationPath $runtimeDir -Force
if (!(Test-Path -LiteralPath (Join-Path $runtimeDir 'llama-server.exe') -PathType Leaf)) { throw 'llama-server.exe missing from archive' }
Write-Host 'Ready. Run start-translator.cmd to start the local service.'
