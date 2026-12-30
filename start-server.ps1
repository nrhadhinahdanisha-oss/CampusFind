# CampusFind — Zero-dependency local HTTP server (Windows PowerShell)
param(
  [int]$Port = 8080
)

$Root = $PSScriptRoot
$Prefix = "http://localhost:$Port/"

$MimeTypes = @{
  ".html" = "text/html; charset=utf-8"
  ".css"  = "text/css; charset=utf-8"
  ".js"   = "application/javascript; charset=utf-8"
  ".json" = "application/json; charset=utf-8"
  ".svg"  = "image/svg+xml"
  ".png"  = "image/png"
  ".jpg"  = "image/jpeg"
  ".jpeg" = "image/jpeg"
  ".webp" = "image/webp"
  ".ico"  = "image/x-icon"
}

$Listener = New-Object System.Net.HttpListener
$Listener.Prefixes.Add($Prefix)
$Listener.Start()

Write-Host "CampusFind is running at $Prefix" -ForegroundColor Green
Write-Host "Press Ctrl+C to stop the server."

try {
  while ($Listener.IsListening) {
    $Context = $Listener.GetContext()
    $Request = $Context.Request
    $Response = $Context.Response

    $RelPath = $Request.Url.AbsolutePath.TrimStart("/")
    if ([string]::IsNullOrWhiteSpace($RelPath)) { $RelPath = "index.html" }

    # Prevent directory traversal
    $FullPath = [System.IO.Path]::GetFullPath((Join-Path $Root $RelPath))
    $RootFull = [System.IO.Path]::GetFullPath($Root)
    if (-not $FullPath.StartsWith($RootFull, [System.StringComparison]::OrdinalIgnoreCase)) {
      $Response.StatusCode = 403
      $Response.Close()
      continue
    }

    if (Test-Path $FullPath -PathType Leaf) {
      $Ext = [System.IO.Path]::GetExtension($FullPath).ToLowerInvariant()
      $Response.ContentType = if ($MimeTypes.ContainsKey($Ext)) { $MimeTypes[$Ext] } else { "application/octet-stream" }
      $Bytes = [System.IO.File]::ReadAllBytes($FullPath)
      $Response.ContentLength64 = $Bytes.Length
      $Response.OutputStream.Write($Bytes, 0, $Bytes.Length)
    } else {
      $Response.StatusCode = 404
      $Msg = [System.Text.Encoding]::UTF8.GetBytes("Not found")
      $Response.OutputStream.Write($Msg, 0, $Msg.Length)
    }
    $Response.Close()
  }
} finally {
  $Listener.Stop()
  $Listener.Close()
}
