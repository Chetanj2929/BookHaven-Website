#!/usr/bin/env pwsh
<#
.SYNOPSIS
    BookHaven - Start Full-Stack (Frontend + Django API Backend) in one command.

.DESCRIPTION
    Starts the frontend HTTP server on port 8080 and Django REST API on port 8000.
    Run from the BookHaven-Website root directory:
        .\start.ps1
#>

$ROOT_DIR = $PSScriptRoot
$FRONTEND_DIR = "$ROOT_DIR\frontend"
$BACKEND_DIR = "$ROOT_DIR\backend"

Write-Host ""
Write-Host "=================================================" -ForegroundColor Cyan
Write-Host "    BookHaven - Full-Stack Literary Platform    " -ForegroundColor Cyan
Write-Host "=================================================" -ForegroundColor Cyan
Write-Host ""

# -- 1. Start Frontend Server (Port 8080) --------------------------
Write-Host "[Frontend] Starting local HTTP server on port 8080..." -ForegroundColor Yellow
$frontendRunning = Get-NetTCPConnection -LocalPort 8080 -ErrorAction SilentlyContinue
if ($frontendRunning) {
    Write-Host "[Frontend] Server already listening on http://127.0.0.1:8080" -ForegroundColor Green
} else {
    $noStorePy = "import functools, http.server, socketserver, sys; H = type('NoStore', (http.server.SimpleHTTPRequestHandler,), {'end_headers': lambda s: (s.send_header('Cache-Control', 'no-store, must-revalidate'), http.server.SimpleHTTPRequestHandler.end_headers(s)), 'log_message': lambda *a: None}); socketserver.TCPServer.allow_reuse_address = True; httpd = socketserver.TCPServer(('127.0.0.1', 8080), functools.partial(H, directory=sys.argv[1])); httpd.serve_forever()"
    Start-Process -FilePath "python" `
        -ArgumentList @("-c", "`"$noStorePy`"", "`"$FRONTEND_DIR`"") `
        -WindowStyle Hidden
    Start-Sleep -Seconds 1
    Write-Host "[Frontend] Running at: http://127.0.0.1:8080/index.html" -ForegroundColor Green
}

# -- 2. Start Django API Backend (Port 8000) -----------------------
Write-Host "[Backend]  Checking Django REST API on port 8000..." -ForegroundColor Yellow
$backendRunning = Get-NetTCPConnection -LocalPort 8000 -ErrorAction SilentlyContinue
if ($backendRunning) {
    Write-Host "[Backend]  Django API already running on http://127.0.0.1:8000" -ForegroundColor Green
} else {
    Write-Host "[Backend]  Starting Django dev server on port 8000..." -ForegroundColor Yellow
    $venvPython = Join-Path $BACKEND_DIR "venv\Scripts\python.exe"
    $venvActivate = Join-Path $BACKEND_DIR "venv\Scripts\Activate.ps1"
    if (Test-Path $venvPython) {
        if (Test-Path $venvActivate) {
            & $venvActivate
        }
        $pythonExe = $venvPython
    } else {
        $pythonExe = "python"
    }
    Start-Process -FilePath $pythonExe `
        -ArgumentList "manage.py runserver 8000" `
        -WorkingDirectory $BACKEND_DIR `
        -WindowStyle Hidden
    Start-Sleep -Seconds 2
    Write-Host "[Backend]  Running at: http://127.0.0.1:8000/api/" -ForegroundColor Green
}

Write-Host ""
Write-Host "=================================================" -ForegroundColor Cyan
Write-Host "  Website URL:  http://127.0.0.1:8080/index.html " -ForegroundColor White
Write-Host "  API Base:     http://127.0.0.1:8000/api/       " -ForegroundColor White
Write-Host "  API Health:   http://127.0.0.1:8000/api/health/" -ForegroundColor White
Write-Host "  Store Admin:  http://127.0.0.1:8080/admin-login.html" -ForegroundColor White
Write-Host "  Django Admin: http://127.0.0.1:8000/admin/     " -ForegroundColor White
Write-Host "=================================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Opening BookHaven website in your default browser..." -ForegroundColor Green
Start-Process "http://127.0.0.1:8080/index.html"
