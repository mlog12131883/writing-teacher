# Refresh the local design preview from the English home page.
$ErrorActionPreference = 'Stop'
$page = Invoke-WebRequest -UseBasicParsing -Uri 'https://www.donga.com/en' -TimeoutSec 15
$seen = @{}
$items = foreach ($link in $page.Links) {
    if ($link.href -cnotmatch '^https://www\.donga\.com/en/article/all/(\d{8})/(\d+)/1$') { continue }
    $date = $Matches[1]
    $id = $Matches[2]
    if ($seen.ContainsKey($id)) { continue }
    $title = [Net.WebUtility]::HtmlDecode(($link.outerHTML -replace '<[^>]+>', '')).Trim()
    if (!$title) { continue }
    $seen[$id] = $true
    if ($title -in @('Editorial', 'Op-ed')) { continue }
    [pscustomobject]@{id=$id; date=$date; title=$title; url=$link.href}
}
$terms = @{}
$items = @($items | Where-Object {
    $words = @($_.title.ToLowerInvariant() -split '[^a-z]+' | Where-Object { $_.Length -ge 6 -and $_ -notin @('across','against','during','before','toward') })
    if (!($words | Where-Object { $terms.ContainsKey($_) })) {
        foreach ($word in $words) { $terms[$word] = $true }
        $true
    }
})
if (!$items) { throw 'No article links found. Check the English homepage markup.' }
# Spread choices over the headline list, which tends to group related stories.
$count = [Math]::Min(5, $items.Count)
$selection = for ($i=0; $i -lt $count; $i++) {
    $items[[int][Math]::Round($i * ($items.Count-1) / [Math]::Max(1, $count-1))]
}
$json = ConvertTo-Json -InputObject @($selection) -Compress
Set-Content -LiteralPath (Join-Path $PSScriptRoot 'articles.js') -Encoding UTF8 -Value "const articles = $json;"


# Keep article text out of version control and the packaged application.
$reader = @{}
foreach ($item in $selection) {
    try {
        $html = (Invoke-WebRequest -UseBasicParsing -Uri $item.url -TimeoutSec 12).Content
        $line = $html -split "\n" | Where-Object { $_ -match 'id="article_text"' } | Select-Object -First 1
        if (!$line) { continue }
        $plain = $line -replace '(?i)<br\s*/?>', "`n" -replace '<[^>]+>', ''
        $reader[$item.id] = @([Net.WebUtility]::HtmlDecode($plain).Split("`n") | ForEach-Object { $_.Trim() } | Where-Object { $_ })
    } catch { Write-Warning "Cannot load article $($item.id)" }
}
$data = ConvertTo-Json -InputObject $reader -Compress
Set-Content -LiteralPath (Join-Path $PSScriptRoot 'reader-data.js') -Encoding UTF8 -Value "window.readerData = $data;"
