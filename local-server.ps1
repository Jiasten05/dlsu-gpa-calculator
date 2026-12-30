param(
  [int]$Port = 4173,
  [switch]$Open
)

$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$RootDir = (Resolve-Path $PSScriptRoot).Path
$MaxUploadBytes = 16 * 1024 * 1024

$MimeTypes = @{
  '.html'        = 'text/html; charset=utf-8'
  '.js'          = 'application/javascript; charset=utf-8'
  '.mjs'         = 'application/javascript; charset=utf-8'
  '.css'         = 'text/css; charset=utf-8'
  '.json'        = 'application/json; charset=utf-8'
  '.webmanifest' = 'application/manifest+json; charset=utf-8'
  '.wasm'        = 'application/wasm'
  '.gz'          = 'application/octet-stream'
  '.png'         = 'image/png'
  '.jpg'         = 'image/jpeg'
  '.jpeg'        = 'image/jpeg'
  '.svg'         = 'image/svg+xml'
  '.ico'         = 'image/x-icon'
}

# Initialize Windows Native WinRT OCR once in-process (zero external dependencies)
$script:WinOcrReady = $false
$script:OcrEngine = $null
$script:AsTaskGeneric = $null

function Initialize-WindowsOcr {
  if ($script:WinOcrReady) { return }
  try {
    Add-Type -AssemblyName System.Runtime.WindowsRuntime
    $script:AsTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
      $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
    })[0]
    [Windows.Storage.Streams.InMemoryRandomAccessStream, Windows.Storage.Streams, ContentType = WindowsRuntime] | Out-Null
    [Windows.Storage.Streams.DataWriter, Windows.Storage.Streams, ContentType = WindowsRuntime] | Out-Null
    [Windows.Graphics.Imaging.BitmapDecoder, Windows.Graphics.Imaging, ContentType = WindowsRuntime] | Out-Null
    [Windows.Media.Ocr.OcrEngine, Windows.Media.Ocr, ContentType = WindowsRuntime] | Out-Null

    $engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
    if (-not $engine) {
      $enLang = New-Object Windows.Globalization.Language('en-US')
      $engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage($enLang)
    }
    if ($engine) {
      $script:OcrEngine = $engine
      $script:WinOcrReady = $true
    }
  } catch {
    $script:WinOcrReady = $false
  }
}

function Await-WinRt($WinRtTask, $ResultType) {
  $asTask = $script:AsTaskGeneric.MakeGenericMethod($ResultType)
  $netTask = $asTask.Invoke($null, @($WinRtTask))
  $netTask.Wait(-1) | Out-Null
  return $netTask.Result
}

function Invoke-NativeOcr([byte[]]$ImageBytes) {
  Initialize-WindowsOcr
  if (-not $script:WinOcrReady -or -not $script:OcrEngine) {
    throw 'Windows native OCR engine is unavailable.'
  }

  $stream = New-Object Windows.Storage.Streams.InMemoryRandomAccessStream
  $writer = New-Object Windows.Storage.Streams.DataWriter($stream.GetOutputStreamAt(0))
  $writer.WriteBytes($ImageBytes)
  $null = Await-WinRt ($writer.StoreAsync()) ([UInt32])
  $stream.Seek(0)

  $decoder = Await-WinRt ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
  $bitmap = Await-WinRt ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
  $res = Await-WinRt ($script:OcrEngine.RecognizeAsync($bitmap)) ([Windows.Media.Ocr.OcrResult])

  $words = New-Object System.Collections.ArrayList
  $lines = New-Object System.Collections.ArrayList

  foreach ($line in $res.Lines) {
    $null = $lines.Add($line.Text)
    foreach ($w in $line.Words) {
      $rect = $w.BoundingRect
      $null = $words.Add([PSCustomObject]@{
        text = $w.Text
        bbox = [PSCustomObject]@{
          x0 = [math]::Round($rect.X, 1)
          y0 = [math]::Round($rect.Y, 1)
          x1 = [math]::Round($rect.X + $rect.Width, 1)
          y1 = [math]::Round($rect.Y + $rect.Height, 1)
        }
      })
    }
  }

  return [PSCustomObject]@{
    engine = 'windows-ocr'
    text   = ($lines -join "`n")
    words  = $words
  }
}

function Write-HttpResponse($NetStream, [int]$StatusCode, [string]$Reason, [string]$ContentType, [string]$CacheControl, [byte[]]$BodyBytes) {
  if (-not $BodyBytes) { $BodyBytes = [byte[]]@() }
  $headerText = "HTTP/1.1 $StatusCode $Reason`r`n" +
    "Content-Type: $ContentType`r`n" +
    "Content-Length: $($BodyBytes.Length)`r`n" +
    "Cache-Control: $CacheControl`r`n" +
    "Connection: close`r`n`r`n"
  $headerBytes = [System.Text.Encoding]::ASCII.GetBytes($headerText)
  $NetStream.Write($headerBytes, 0, $headerBytes.Length)
  if ($BodyBytes.Length -gt 0) {
    $NetStream.Write($BodyBytes, 0, $BodyBytes.Length)
  }
  $NetStream.Flush()
}

function Write-JsonResponse($NetStream, [int]$StatusCode, [string]$Reason, $Object) {
  $json = $Object | ConvertTo-Json -Depth 6 -Compress
  $bytes = [System.Text.Encoding]::UTF8.GetBytes($json)
  Write-HttpResponse $NetStream $StatusCode $Reason 'application/json; charset=utf-8' 'no-store' $bytes
}

function Read-HttpRequest($NetStream, [int]$MaxBodyBytes) {
  $headerBuf = New-Object System.IO.MemoryStream
  $chunk = New-Object byte[] 4096
  $headerEnd = -1
  $allBytes = [byte[]]@()

  while ($headerEnd -lt 0) {
    $n = $NetStream.Read($chunk, 0, $chunk.Length)
    if ($n -le 0) { return $null }
    $headerBuf.Write($chunk, 0, $n)
    if ($headerBuf.Length -gt 65536) { return $null }
    $allBytes = $headerBuf.ToArray()
    for ($i = 0; $i -le ($allBytes.Length - 4); $i++) {
      if ($allBytes[$i] -eq 13 -and $allBytes[$i + 1] -eq 10 -and $allBytes[$i + 2] -eq 13 -and $allBytes[$i + 3] -eq 10) {
        $headerEnd = $i
        break
      }
    }
  }
  $headerBuf.Dispose()

  $headerStr = [System.Text.Encoding]::ASCII.GetString($allBytes, 0, $headerEnd)
  $headerLines = $headerStr -split "`r`n"
  if ($headerLines.Count -lt 1) { return $null }
  $reqParts = $headerLines[0] -split ' '
  if ($reqParts.Count -lt 2) { return $null }

  $method = $reqParts[0].ToUpperInvariant()
  $rawTarget = $reqParts[1]
  $headers = @{}
  for ($i = 1; $i -lt $headerLines.Count; $i++) {
    $idx = $headerLines[$i].IndexOf(':')
    if ($idx -gt 0) {
      $k = $headerLines[$i].Substring(0, $idx).Trim().ToLowerInvariant()
      $v = $headerLines[$i].Substring($idx + 1).Trim()
      $headers[$k] = $v
    }
  }

  $contentLength = 0
  if ($headers.ContainsKey('content-length')) {
    [void][int]::TryParse($headers['content-length'], [ref]$contentLength)
  }

  if ($headers.ContainsKey('expect') -and $headers['expect'] -match '100-continue') {
    $cont = [System.Text.Encoding]::ASCII.GetBytes("HTTP/1.1 100 Continue`r`n`r`n")
    $NetStream.Write($cont, 0, $cont.Length)
    $NetStream.Flush()
  }

  if ($contentLength -gt $MaxBodyBytes) {
    return [PSCustomObject]@{ Method = $method; Target = $rawTarget; TooLarge = $true; Body = [byte[]]@() }
  }

  $bodyStart = $headerEnd + 4
  $extraCount = $allBytes.Length - $bodyStart
  $body = New-Object byte[] $contentLength
  $copied = 0
  if ($extraCount -gt 0 -and $contentLength -gt 0) {
    $toCopy = [math]::Min($extraCount, $contentLength)
    [Array]::Copy($allBytes, $bodyStart, $body, 0, $toCopy)
    $copied = $toCopy
  }
  while ($copied -lt $contentLength) {
    $n = $NetStream.Read($body, $copied, $contentLength - $copied)
    if ($n -le 0) { break }
    $copied += $n
  }

  return [PSCustomObject]@{
    Method   = $method
    Target   = $rawTarget
    TooLarge = $false
    Body     = $body
  }
}

$listener = $null
$boundPort = $Port
for ($tryPort = $Port; $tryPort -le ($Port + 20); $tryPort++) {
  $candidate = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, $tryPort)
  try {
    $candidate.Start()
    $listener = $candidate
    $boundPort = $tryPort
    break
  } catch {
    try { $candidate.Stop() } catch {}
  }
}

if (-not $listener) {
  Write-Error "Could not bind a local port between $Port and $($Port + 20)."
  exit 1
}

$url = "http://127.0.0.1:$boundPort/"
Write-Host "Kwatro — DLSU Term GPA Calculator (100% offline + Windows Native OCR) running at $url"
Write-Host "Keep this window open while using the calculator, or press Ctrl+C to stop."

if ($Open) {
  Start-Process $url
}

try {
  while ($true) {
    $client = $listener.AcceptTcpClient()
    try {
      $client.ReceiveTimeout = 15000
      $client.SendTimeout = 15000
      $netStream = $client.GetStream()
      $req = Read-HttpRequest $netStream $MaxUploadBytes
      if (-not $req) { continue }

      $pathOnly = ($req.Target -split '\?')[0]
      $relPath = [System.Uri]::UnescapeDataString($pathOnly)

      if ($relPath -eq '/api/ocr' -and $req.Method -eq 'POST') {
        if ($req.TooLarge) {
          Write-JsonResponse $netStream 413 'Payload Too Large' @{ error = 'Image exceeds 16 MB limit.' }
          continue
        }
        if (-not $req.Body -or $req.Body.Length -lt 16) {
          Write-JsonResponse $netStream 400 'Bad Request' @{ error = 'Empty image payload.' }
          continue
        }
        try {
          $ocr = Invoke-NativeOcr $req.Body
          Write-JsonResponse $netStream 200 'OK' $ocr
        } catch {
          Write-JsonResponse $netStream 503 'Service Unavailable' @{ error = $_.Exception.Message }
        }
        continue
      }

      if ($req.Method -ne 'GET' -and $req.Method -ne 'HEAD') {
        Write-HttpResponse $netStream 405 'Method Not Allowed' 'text/plain; charset=utf-8' 'no-store' ([System.Text.Encoding]::UTF8.GetBytes('Method Not Allowed'))
        continue
      }

      if ($relPath -eq '/' -or [string]::IsNullOrEmpty($relPath)) {
        $relPath = '/index.html'
      }

      $trimmed = $relPath.TrimStart('/').Replace('/', [System.IO.Path]::DirectorySeparatorChar)
      $candidatePath = [System.IO.Path]::GetFullPath((Join-Path $RootDir $trimmed))
      if (-not $candidatePath.StartsWith($RootDir, [System.StringComparison]::OrdinalIgnoreCase)) {
        Write-HttpResponse $netStream 403 'Forbidden' 'text/plain; charset=utf-8' 'no-store' ([System.Text.Encoding]::UTF8.GetBytes('Forbidden'))
        continue
      }

      if (-not (Test-Path -LiteralPath $candidatePath -PathType Leaf)) {
        Write-HttpResponse $netStream 404 'Not Found' 'text/plain; charset=utf-8' 'no-store' ([System.Text.Encoding]::UTF8.GetBytes('Not found'))
        continue
      }

      $ext = [System.IO.Path]::GetExtension($candidatePath).ToLowerInvariant()
      $fileName = [System.IO.Path]::GetFileName($candidatePath).ToLowerInvariant()
      $contentType = if ($MimeTypes.ContainsKey($ext)) { $MimeTypes[$ext] } else { 'application/octet-stream' }
      $cacheControl = if ($ext -eq '.html' -or $fileName -eq 'sw.js' -or $ext -eq '.webmanifest') { 'no-store' } else { 'public, max-age=31536000' }

      $fileBytes = [System.IO.File]::ReadAllBytes($candidatePath)
      if ($req.Method -eq 'HEAD') {
        Write-HttpResponse $netStream 200 'OK' $contentType $cacheControl ([byte[]]@())
      } else {
        Write-HttpResponse $netStream 200 'OK' $contentType $cacheControl $fileBytes
      }
    } catch {
      try {
        $errBytes = [System.Text.Encoding]::UTF8.GetBytes('Internal Server Error')
        Write-HttpResponse $netStream 500 'Internal Server Error' 'text/plain; charset=utf-8' 'no-store' $errBytes
      } catch {}
    } finally {
      try { $client.Close() } catch {}
    }
  }
} finally {
  $listener.Stop()
}
