# Windows x64, CPU only. Keep the model and binaries out of Git.
$ErrorActionPreference = 'Stop'
$root = Join-Path $PSScriptRoot '.local-ai'
New-Item -ItemType Directory -Force -Path $root | Out-Null

function Get-VerifiedArtifact([string]$Name,[string]$Url,[string]$Sha256) {
    $file = Join-Path $root $Name
    if ((Test-Path -LiteralPath $file) -and (Get-FileHash $file).Hash -eq $Sha256) { return }
    Write-Host "Downloading $Name"
    curl.exe --fail --silent --show-error --location --retry 2 --output "$file.part" $Url
    if ($LASTEXITCODE -ne 0 -or (Get-FileHash "$file.part").Hash -ne $Sha256) {
        throw "Download or checksum failed for $Name"
    }
    Move-Item -LiteralPath "$file.part" -Destination $file -Force
}

Get-VerifiedArtifact 'llama.zip' 'https://github.com/ggml-org/llama.cpp/releases/download/b13171/llama-b13171-bin-win-cpu-x64.zip' '5d91f747a77f5418ba825ec7f6b7a51c31fdbada720a51ad6ba3c3982525fbef'
Expand-Archive -LiteralPath (Join-Path $root 'llama.zip') -DestinationPath (Join-Path $root 'bin') -Force
Get-VerifiedArtifact 'model.gguf' 'https://huggingface.co/Qwen/Qwen3-4B-GGUF/resolve/main/Qwen3-4B-Q4_K_M.gguf' '7485fe6f11af29433bc51cab58009521f205840f5b4ae3a32fa7f92e8534fdf5'
Write-Host 'Local AI ready.'
