# Reusable Playwright CLI Multi-Portal, Multi-Viewport & Dual-Theme Browser QA Script
# Usage:
#   powershell -ExecutionPolicy Bypass -File tests/qa/run-browser-qa.ps1

param(
  [string]$BaseUrl = "http://localhost:3099",
  [string]$AdminEmail = "admin@branch.org",
  [string]$AdminPassword = "admin123",
  [string]$StudentEmail = "ahmed@student.com",
  [string]$StudentPassword = "student123"
)

$ErrorActionPreference = "Continue"
$outDir = "QA\browser-evidence"
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

Write-Host "`n============================================================="
Write-Host "  EELU ASWAN PLAYWRIGHT-CLI BROWSER QA -> $BaseUrl"
Write-Host "=============================================================`n"

# 1. Public Homepage — Desktop Dark & Light Mode, Register Button Contrast, Scroll Progress Ring, Overflow
playwright-cli open "$BaseUrl/"
playwright-cli resize 1440 900
playwright-cli eval "localStorage.setItem('theme','dark'); document.documentElement.classList.add('dark'); document.documentElement.classList.remove('light-mode'); 'dark'"
playwright-cli reload
$pubDarkOverflow = playwright-cli eval "document.documentElement.scrollWidth <= window.innerWidth"
$pubPortraitCheck = playwright-cli eval "document.querySelectorAll('img[src*=chairperson],img[src*=director]').length"
playwright-cli screenshot --filename="$outDir\home-desktop-dark.png"

# Switch to Light Mode and verify TrackCard Register button computed color (must NOT be white!)
playwright-cli eval "localStorage.setItem('theme','light'); document.documentElement.classList.remove('dark'); document.documentElement.classList.add('light-mode'); 'light'"
playwright-cli reload
$regBtnColor = playwright-cli eval "(() => { const a = Array.from(document.querySelectorAll('a')).find(el => el.textContent && el.textContent.includes('Register')); return a ? getComputedStyle(a).color : 'NOT_FOUND'; })()"
$scrollRingCheck = playwright-cli eval "(() => { window.scrollTo(0, 600); return new Promise(r => setTimeout(() => r(Boolean(document.querySelector('button[aria-label=\"Back to top\"] svg circle'))), 250)); })()"
playwright-cli screenshot --filename="$outDir\home-desktop-light.png"

# Mobile 390x844 Public Homepage Overflow
playwright-cli resize 390 844
$pubMobileOverflow = playwright-cli eval "document.documentElement.scrollWidth <= window.innerWidth"
playwright-cli screenshot --filename="$outDir\home-mobile-light.png"

# 2. Public Signup (/register) — Light Mode Contrast & OfficialTrackIcon (Zero legacy 3D PNGs)
playwright-cli resize 1440 900
playwright-cli goto "$BaseUrl/register"
$legacy3dCount = playwright-cli eval "document.querySelectorAll('img[src*=\"/redesign/ai.png\"],img[src*=\"/redesign/web-development.png\"],img[src*=\"/redesign/cybersecurity.png\"]').length"
$regThemeBtn = playwright-cli eval "Boolean(document.querySelector('button[aria-label*=\"Mode\"]'))"
playwright-cli screenshot --filename="$outDir\register-light.png"

# 3. Admin Login & Authenticated Multi-Page Sweep (Desktop Dark Mode)
playwright-cli eval "localStorage.setItem('theme','dark'); document.documentElement.classList.add('dark'); document.documentElement.classList.remove('light-mode'); 'dark'"
playwright-cli goto "$BaseUrl/login"
playwright-cli eval "fetch('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'$AdminEmail',password:'$AdminPassword'})}).then(r=>r.status)"
playwright-cli goto "$BaseUrl/dashboard"
$adminNavGear = playwright-cli eval "Boolean(document.querySelector('a[href=\"/settings\"]'))"
$adminNoMainSite = playwright-cli eval "!Array.from(document.querySelectorAll('header a')).some(a => (a.textContent||'').includes('Main Website'))"
playwright-cli screenshot --filename="$outDir\admin-dashboard-dark.png"

# Admin Settings Workspace
playwright-cli goto "$BaseUrl/settings"
$settingsHasHeading = playwright-cli eval "document.body.innerText.includes('Platform Settings') && document.body.innerText.includes('Leaderboard Scoring Rules')"
playwright-cli screenshot --filename="$outDir\admin-settings.png"

# Admin Certificates & Master SVG
playwright-cli goto "$BaseUrl/certificates"
$certsPageOk = playwright-cli eval "document.body.innerText.includes('Accredited Certificates') && document.body.innerText.includes('Issue Certificate')"
playwright-cli screenshot --filename="$outDir\admin-certificates.png"

# Admin Leadership Board
playwright-cli goto "$BaseUrl/admin/leadership"
$leaderBoardOk = playwright-cli eval "document.body.innerText.includes('Leadership board') && document.body.innerText.includes('Add leader')"
playwright-cli screenshot --filename="$outDir\admin-leadership.png"

# Admin Manage Tracks
playwright-cli goto "$BaseUrl/admin/tracks"
$tracksAdminOk = playwright-cli eval "document.body.innerText.includes('Track directory')"
playwright-cli screenshot --filename="$outDir\admin-tracks.png"

# 4. Isolated Student Context (Zero Shared Session!)
playwright-cli tab-new "$BaseUrl/login" --isolated-context=student-qa
playwright-cli eval "fetch('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'$StudentEmail',password:'$StudentPassword'})}).then(r=>r.status)"
playwright-cli goto "$BaseUrl/dashboard"
$stuNoGear = playwright-cli eval "!document.querySelector('a[href=\"/settings\"]')"
$stuNoAdminTab = playwright-cli eval "!Array.from(document.querySelectorAll('nav a')).some(a => (a.textContent||'').trim() === 'Admin')"
$stuMobileOverflow = playwright-cli resize 390 844; playwright-cli eval "document.documentElement.scrollWidth <= window.innerWidth"
playwright-cli screenshot --filename="$outDir\student-dashboard-mobile.png"

# Console errors check
$consoleErrors = playwright-cli console error

playwright-cli close

Write-Host "`n--- PLAYWRIGHT-CLI QA METRICS ---"
Write-Host "pubDarkOverflowOk:  $pubDarkOverflow"
Write-Host "pubLegacy3dLeaders: $pubPortraitCheck"
Write-Host "regBtnColorLight:   $regBtnColor"
Write-Host "scrollRingPresent:  $scrollRingCheck"
Write-Host "pubMobileOverflow:  $pubMobileOverflow"
Write-Host "signupLegacy3dPngs: $legacy3dCount"
Write-Host "signupThemeToggle:  $regThemeBtn"
Write-Host "adminSettingsGear:  $adminNavGear"
Write-Host "adminNoMainWebsite: $adminNoMainSite"
Write-Host "adminSettingsPage:  $settingsHasHeading"
Write-Host "adminCertificates:  $certsPageOk"
Write-Host "adminLeadership:    $leaderBoardOk"
Write-Host "adminTracks:        $tracksAdminOk"
Write-Host "studentNoGearIcon:  $stuNoGear"
Write-Host "studentNoAdminTab:  $stuNoAdminTab"
Write-Host "studentMobOverflow: $stuMobileOverflow"
Write-Host "consoleErrors:      $consoleErrors"
