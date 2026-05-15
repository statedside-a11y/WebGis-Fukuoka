
$json = Get-Content 'c:\Users\rafly\Downloads\Data Fukuoka\Data_Fukuoka.geojson' -Raw | ConvertFrom-Json
$features = $json.features
Write-Host "Total features: $($features.Count)"

Write-Host "`n--- Geometry Types ---"
$features | Group-Object { $_.geometry.type } | Select-Object Name, Count | Format-Table

Write-Host "--- Highway types (top 20) ---"
$features | Where-Object { $_.properties.highway -ne $null } | Group-Object { $_.properties.highway } | Sort-Object Count -Descending | Select-Object -First 20 | Format-Table

Write-Host "--- Railway types ---"
$features | Where-Object { $_.properties.railway -ne $null } | Group-Object { $_.properties.railway } | Sort-Object Count -Descending | Format-Table

Write-Host "--- Aeroway types ---"
$features | Where-Object { $_.properties.aeroway -ne $null } | Group-Object { $_.properties.aeroway } | Sort-Object Count -Descending | Format-Table

Write-Host "--- Public Transport ---"
$features | Where-Object { $_.properties.public_transport -ne $null } | Group-Object { $_.properties.public_transport } | Sort-Object Count -Descending | Format-Table

Write-Host "--- Amenity types ---"
$features | Where-Object { $_.properties.amenity -ne $null } | Group-Object { $_.properties.amenity } | Sort-Object Count -Descending | Select-Object -First 15 | Format-Table

Write-Host "--- Barrier types ---"
$features | Where-Object { $_.properties.barrier -ne $null } | Group-Object { $_.properties.barrier } | Sort-Object Count -Descending | Format-Table

Write-Host "--- Parking types ---"
$features | Where-Object { $_.properties.parking -ne $null } | Group-Object { $_.properties.parking } | Sort-Object Count -Descending | Format-Table

Write-Host "--- Surface types ---"
$features | Where-Object { $_.properties.surface -ne $null } | Group-Object { $_.properties.surface } | Sort-Object Count -Descending | Format-Table

Write-Host "--- Building types ---"
$features | Where-Object { $_.properties.building -ne $null } | Group-Object { $_.properties.building } | Sort-Object Count -Descending | Format-Table

Write-Host "--- OSM Types ---"
$features | Group-Object { $_.properties.osm_type } | Sort-Object Count -Descending | Format-Table
