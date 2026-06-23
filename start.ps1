param(
    [string]$Action = "start"
)

$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$WebappDir = Join-Path $Root "webapp"
$DetectDir = Join-Path $Root "detection-service"
$WebappLog = Join-Path $Root "webapp\.next.log"
$PythonLog = Join-Path $Root "detection-service\.python.log"
$PythonExe = Join-Path $Root "env\Scripts\python.exe"

function Stop-Services {
    Write-Host "Stopping existing services..."

    Get-Job -ErrorAction SilentlyContinue | Where-Object { $_.Name -eq 'SentinelWebapp' -and $_.State -eq 'Running' } | Stop-Job -ErrorAction SilentlyContinue
    Get-Job -ErrorAction SilentlyContinue | Where-Object { $_.Name -eq 'SentinelPython' -and $_.State -eq 'Running' } | Stop-Job -ErrorAction SilentlyContinue

    if (Test-Path $WebappLog) { Remove-Item $WebappLog -ErrorAction SilentlyContinue }
    if (Test-Path $PythonLog) { Remove-Item $PythonLog -ErrorAction SilentlyContinue }

    $nodeProcs = Get-Process -Name node -ErrorAction SilentlyContinue
    if ($nodeProcs) { $nodeProcs | Stop-Process -Force -ErrorAction SilentlyContinue }

    $pyProcs = Get-Process -Name python -ErrorAction SilentlyContinue | Where-Object { $_.Path -like "*$($PythonExe.TrimEnd('python.exe'))*" }
    if ($pyProcs) { $pyProcs | Stop-Process -Force -ErrorAction SilentlyContinue }

    Write-Host "Stopped."
}

function Wait-For-Webapp {
    for ($i = 0; $i -lt 30; $i++) {
        try {
            $response = Invoke-WebRequest -Uri http://localhost:3000/api/health -UseBasicParsing -TimeoutSec 2
            if ($response.StatusCode -eq 200) {
                Write-Host "  Webapp ready"
                return
            }
        } catch {
            Start-Sleep -Seconds 1
        }
    }
    Write-Warning "Next.js health check did not become ready within 30 seconds."
}

function Start-Project {
    if (-not (Test-Path $PythonExe)) {
        Write-Error "Python not found at $PythonExe. Create the venv and install dependencies first."
        exit 1
    }

    if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
        Write-Error "npm was not found on PATH. Install Node.js and retry."
        exit 1
    }

    if (-not (Test-Path $WebappDir)) {
        Write-Error "Webapp directory not found: $WebappDir"
        exit 1
    }

    if (-not (Test-Path $DetectDir)) {
        Write-Error "Detection service directory not found: $DetectDir"
        exit 1
    }

    if (Test-Path $WebappLog) { Remove-Item $WebappLog -Force -ErrorAction SilentlyContinue }
    if (Test-Path $PythonLog) { Remove-Item $PythonLog -Force -ErrorAction SilentlyContinue }

    Write-Host "Starting Next.js webapp..."
    Start-Job -Name SentinelWebapp -ScriptBlock {
        param($wd, $log)
        Set-Location $wd
        npm run dev 2>&1 | Tee-Object -FilePath $log
    } -ArgumentList $WebappDir, $WebappLog | Out-Null

    Wait-For-Webapp

    Write-Host "Starting Python detection service..."
    Start-Job -Name SentinelPython -ScriptBlock {
        param($wd, $python, $log)
        Set-Location $wd
        & $python main.py 2>&1 | Tee-Object -FilePath $log
    } -ArgumentList $DetectDir, $PythonExe, $PythonLog | Out-Null

    Write-Host ""
    Write-Host "──────────────────────────────────────────────────────────────"
    Write-Host "  Sentinel surveillance running:"
    Write-Host "    Webapp           http://localhost:3000"
    Write-Host "    Detection stream http://localhost:5000/video_feed"
    Write-Host "──────────────────────────────────────────────────────────────"
    Write-Host "  Stop with:  .\start.ps1 stop"
    Write-Host ""
    Write-Host "Tailing detection-service log (Ctrl+C to stop):"

    Get-Content -Path $PythonLog -Wait -Tail 10
}

switch ($Action.ToLower()) {
    "stop" { Stop-Services; break }
    default { Start-Project; break }
}
