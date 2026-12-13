# Downloads the public-domain (CC0) paintings from the Art Institute of Chicago
# into apps/web/public/art. Run once from the repo root: ./scripts/fetch-art.ps1
$ids = Select-String -Path apps/web/src/lib/artworks.ts -Pattern 'id: "([0-9a-f-]{36})"' -AllMatches |
  ForEach-Object { $_.Matches } | ForEach-Object { $_.Groups[1].Value }
New-Item -ItemType Directory -Force apps/web/public/art | Out-Null
foreach ($id in $ids) {
  Invoke-WebRequest "https://www.artic.edu/iiif/2/$id/full/843,/0/default.jpg" -OutFile "apps/web/public/art/$id.jpg"
  Write-Host "saved $id"
}
