
$json = Get-Content 'c:\Users\rafly\Downloads\Data Fukuoka\Data_Fukuoka.geojson' -Raw | ConvertFrom-Json
$features = $json.features
Write-Host "Total features: $($features.Count)"

Write-Host "`n--- Highway types (ALL) ---"
$features | Where-Object { $_.properties.highway -ne $null } | Group-Object { $_.properties.highway } | Sort-Object Count -Descending | Format-Table Name, Count -AutoSize

Write-Host "`n--- Railway types (ALL) ---"
$features | Where-Object { $_.properties.railway -ne $null } | Group-Object { $_.properties.railway } | Sort-Object Count -Descending | Format-Table Name, Count -AutoSize
