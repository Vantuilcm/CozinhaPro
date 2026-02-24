# Script PowerShell para verificar status dos assets

Write-Host "`n=== VALIDADOR DE ASSETS - COZINHA PRO ===`n" -ForegroundColor Cyan

# Verificar templates SVG
Write-Host "📄 TEMPLATES SVG:" -ForegroundColor Yellow
$templates = @(
    "icons/app-icon-template.svg",
    "graphics/google-play-feature-graphic.svg",
    "graphics/promotional-banner.svg"
)

$templatesOk = 0
foreach ($template in $templates) {
    if (Test-Path $template) {
        Write-Host "  ✅ $template" -ForegroundColor Green
        $templatesOk++
    } else {
        Write-Host "  ❌ $template" -ForegroundColor Red
    }
}

# Verificar ícones PNG
Write-Host "`n📱 ÍCONES PNG:" -ForegroundColor Yellow
$iconDirs = @("icons/ios", "icons/android", "icons/marketing")
$iconsOk = 0

foreach ($dir in $iconDirs) {
    Write-Host "`n  $($dir.ToUpper()):" -ForegroundColor Cyan
    if (Test-Path $dir) {
        $files = Get-ChildItem -Path $dir -Filter "*.png" -ErrorAction SilentlyContinue
        foreach ($file in $files) {
            Write-Host "    ✅ $($file.Name)" -ForegroundColor Green
            $iconsOk++
        }
        if ($files.Count -eq 0) {
            Write-Host "    ❌ Nenhum ícone PNG encontrado" -ForegroundColor Red
        }
    } else {
        Write-Host "    ❌ Diretório não existe" -ForegroundColor Red
    }
}

# Verificar screenshots
Write-Host "`n📸 SCREENSHOTS:" -ForegroundColor Yellow
$screenshotDirs = @(
    "screenshots/ios/iphone-6.7",
    "screenshots/ios/iphone-6.5", 
    "screenshots/ios/ipad-12.9",
    "screenshots/android/phone",
    "screenshots/android/tablet-7",
    "screenshots/android/tablet-10"
)

$screenshotsOk = 0

foreach ($dir in $screenshotDirs) {
    if (Test-Path $dir) {
        $files = Get-ChildItem -Path $dir -Include "*.png", "*.jpg", "*.jpeg" -ErrorAction SilentlyContinue
        Write-Host "  ✅ $dir`: $($files.Count) screenshots" -ForegroundColor Green
        $screenshotsOk += $files.Count
    } else {
        Write-Host "  ❌ $dir`: 0 screenshots" -ForegroundColor Red
    }
}

# Verificar gráficos
Write-Host "`n🎨 GRÁFICOS PROMOCIONAIS:" -ForegroundColor Yellow
$graphicDirs = @("graphics/android", "graphics/marketing")
$graphicsOk = 0

foreach ($dir in $graphicDirs) {
    Write-Host "`n  $($dir.ToUpper()):" -ForegroundColor Cyan
    if (Test-Path $dir) {
        $files = Get-ChildItem -Path $dir -Filter "*.png" -ErrorAction SilentlyContinue
        foreach ($file in $files) {
            Write-Host "    ✅ $($file.Name)" -ForegroundColor Green
            $graphicsOk++
        }
        if ($files.Count -eq 0) {
            Write-Host "    ❌ Nenhum gráfico PNG encontrado" -ForegroundColor Red
        }
    } else {
        Write-Host "    ❌ Diretório não existe" -ForegroundColor Red
    }
}

# Resumo
Write-Host "`n=== RESUMO ===" -ForegroundColor Cyan
Write-Host "📄 Templates SVG: $templatesOk/3" -ForegroundColor White
Write-Host "📱 Ícones PNG: $iconsOk" -ForegroundColor White
Write-Host "📸 Screenshots: $screenshotsOk" -ForegroundColor White
Write-Host "🎨 Gráficos: $graphicsOk" -ForegroundColor White

# Próximos passos
Write-Host "`n🎯 PRÓXIMOS PASSOS:" -ForegroundColor Yellow

if ($templatesOk -eq 3) {
    Write-Host "✅ 1. Templates SVG criados" -ForegroundColor Green
} else {
    Write-Host "❌ 1. Criar templates SVG (CRÍTICO)" -ForegroundColor Red
}

if ($iconsOk -gt 0) {
    Write-Host "✅ 2. Ícones convertidos ($iconsOk encontrados)" -ForegroundColor Green
} else {
    Write-Host "❌ 2. Converter ícones SVG para PNG" -ForegroundColor Red
    Write-Host "   Use: https://convertio.co/svg-png/" -ForegroundColor Gray
    Write-Host "   Tamanhos: 1024x1024, 512x512, 256x256, 128x128" -ForegroundColor Gray
    Write-Host "   Consulte: MANUAL_CONVERSION_GUIDE.md" -ForegroundColor Gray
}

if ($screenshotsOk -gt 0) {
    Write-Host "✅ 3. Screenshots capturados ($screenshotsOk encontrados)" -ForegroundColor Green
} else {
    Write-Host "❌ 3. Capturar screenshots do app" -ForegroundColor Red
    Write-Host "   Consulte: screenshot-guide.md" -ForegroundColor Gray
}

if ($graphicsOk -gt 0) {
    Write-Host "✅ 4. Gráficos promocionais ($graphicsOk encontrados)" -ForegroundColor Green
} else {
    Write-Host "❌ 4. Converter gráficos promocionais" -ForegroundColor Red
    Write-Host "   Feature Graphic: 1024x500px" -ForegroundColor Gray
    Write-Host "   Promotional Banner: 1200x630px" -ForegroundColor Gray
}

$totalProgress = $templatesOk + ($iconsOk -gt 0 ? 1 : 0) + ($screenshotsOk -gt 0 ? 1 : 0) + ($graphicsOk -gt 0 ? 1 : 0)
$progressPercent = [math]::Round(($totalProgress / 4) * 100)
Write-Host "`n📈 PROGRESSO GERAL: $progressPercent%" -ForegroundColor Cyan

if ($totalProgress -eq 4) {
    Write-Host "`n🎉 PARABÉNS! Todos os assets estão prontos!" -ForegroundColor Green
} else {
    Write-Host "`n📋 Consulte IMPLEMENTATION_GUIDE.md para instruções detalhadas." -ForegroundColor Yellow
}

Write-Host "`n===========================================`n" -ForegroundColor Cyan

# Pausa para ler o resultado
Write-Host "Pressione qualquer tecla para continuar..." -ForegroundColor Gray
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")