param(
  [int]$StartPort = 4173,
  [int]$PortSearchCount = 20
)

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$listener = $null
$prefix = $null

for ($port = $StartPort; $port -lt ($StartPort + $PortSearchCount); $port++) {
  $candidate = "http://localhost:$port/"
  $candidateListener = New-Object System.Net.HttpListener
  $candidateListener.Prefixes.Add($candidate)

  try {
    $candidateListener.Start()
    $listener = $candidateListener
    $prefix = $candidate
    break
  }
  catch {
    try {
      $candidateListener.Close()
    }
    catch {
    }
  }
}

if (-not $listener -or -not $prefix) {
  Write-Host "空いているポートを見つけられませんでした。" -ForegroundColor Red
  Write-Host "他のローカルサーバーを閉じてから再実行してください。" -ForegroundColor Yellow
  Read-Host "Enterで閉じる"
  exit 1
}

Start-Process $prefix | Out-Null
Write-Host "AIダイエットコーチを起動しました。" -ForegroundColor Green
Write-Host "ブラウザで $prefix を開いています。" -ForegroundColor Green
Write-Host "このウィンドウを閉じると終了します。" -ForegroundColor Yellow

$mimeTypes = @{
  '.html' = 'text/html; charset=utf-8'
  '.css' = 'text/css; charset=utf-8'
  '.js' = 'application/javascript; charset=utf-8'
  '.json' = 'application/json; charset=utf-8'
  '.png' = 'image/png'
  '.jpg' = 'image/jpeg'
  '.jpeg' = 'image/jpeg'
  '.svg' = 'image/svg+xml'
  '.ico' = 'image/x-icon'
  '.gif' = 'image/gif'
}

try {
  while ($listener.IsListening) {
    $context = $listener.GetContext()
    $requestPath = $context.Request.Url.AbsolutePath.TrimStart('/')

    if ([string]::IsNullOrWhiteSpace($requestPath)) {
      $requestPath = 'index.html'
    }

    $requestPath = $requestPath.Replace('/', [System.IO.Path]::DirectorySeparatorChar)
    $fullPath = Join-Path $root $requestPath

    if ((Test-Path $fullPath) -and -not (Get-Item $fullPath).PSIsContainer) {
      $extension = [System.IO.Path]::GetExtension($fullPath).ToLowerInvariant()
      $contentType = $mimeTypes[$extension]
      if (-not $contentType) {
        $contentType = 'application/octet-stream'
      }

      $bytes = [System.IO.File]::ReadAllBytes($fullPath)
      $context.Response.StatusCode = 200
      $context.Response.ContentType = $contentType
      $context.Response.ContentLength64 = $bytes.Length
      $context.Response.OutputStream.Write($bytes, 0, $bytes.Length)
    }
    else {
      $message = [System.Text.Encoding]::UTF8.GetBytes('404 Not Found')
      $context.Response.StatusCode = 404
      $context.Response.ContentType = 'text/plain; charset=utf-8'
      $context.Response.ContentLength64 = $message.Length
      $context.Response.OutputStream.Write($message, 0, $message.Length)
    }

    $context.Response.OutputStream.Close()
  }
}
catch {
  if ($_.Exception.Message -notmatch 'A blocking operation was interrupted') {
    Write-Host $_.Exception.Message -ForegroundColor Red
  }
}
finally {
  if ($listener) {
    try {
      if ($listener.IsListening) {
        $listener.Stop()
      }
    }
    catch {
    }

    try {
      $listener.Close()
    }
    catch {
    }
  }
}
