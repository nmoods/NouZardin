# Scaffolds the NouZardin shop: Astro static site + sitemap, ready for Cloudflare Pages.
# Run once from this folder:  powershell -ExecutionPolicy Bypass -File setup.ps1
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

if (Test-Path package.json) { throw 'package.json already exists. Project is already set up.' }
foreach ($tool in 'node', 'npm', 'git') {
    if (-not (Get-Command $tool -ErrorAction SilentlyContinue)) { throw "$tool is not installed." }
}

function Assert-Ok($step) { if ($LASTEXITCODE -ne 0) { throw "$step failed." } }

# create-astro refuses a non-empty folder, so scaffold in a temp folder and move it up.
$tmp = '_scaffold'
npx --yes create-astro@latest $tmp --template minimal --no-install --no-git --yes --skip-houston
Assert-Ok 'Astro scaffold'
Get-ChildItem $tmp -Force | Move-Item -Destination .
Remove-Item $tmp

npm install
Assert-Ok 'npm install'
npm install @astrojs/sitemap
Assert-Ok 'sitemap install'

# site URL is required for sitemap and canonical links. Change it when a real domain is bought.
@'
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://nouzardin.pages.dev',
  integrations: [sitemap()],
});
'@ | Set-Content astro.config.mjs -Encoding utf8

@'
User-agent: *
Allow: /
Sitemap: https://nouzardin.pages.dev/sitemap-index.xml
'@ | Set-Content public/robots.txt -Encoding utf8

if (-not (Test-Path .git)) { git init | Out-Null }

npm run build
Assert-Ok 'Build'

Write-Host ''
Write-Host 'Done. Next:'
Write-Host '  npm run dev      local preview at http://localhost:4321'
Write-Host '  Cloudflare Pages: build command "npm run build", output folder "dist"'
