param(
  [Parameter(Mandatory = $true)]
  [string]$ImagePath
)

$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

Add-Type -AssemblyName System.Runtime.WindowsRuntime
$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
})[0]

function Await-WinRt($WinRtTask, $ResultType) {
  $asTask = $asTaskGeneric.MakeGenericMethod($ResultType)
  $netTask = $asTask.Invoke($null, @($WinRtTask))
  $netTask.Wait(-1) | Out-Null
  return $netTask.Result
}

[Windows.Storage.Streams.InMemoryRandomAccessStream, Windows.Storage.Streams, ContentType = WindowsRuntime] | Out-Null
[Windows.Storage.Streams.DataWriter, Windows.Storage.Streams, ContentType = WindowsRuntime] | Out-Null
[Windows.Graphics.Imaging.BitmapDecoder, Windows.Graphics.Imaging, ContentType = WindowsRuntime] | Out-Null
[Windows.Media.Ocr.OcrEngine, Windows.Media.Ocr, ContentType = WindowsRuntime] | Out-Null

$ocrEngine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
if (-not $ocrEngine) {
  $enLang = New-Object Windows.Globalization.Language('en-US')
  $ocrEngine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage($enLang)
}
if (-not $ocrEngine) {
  throw 'Windows OCR engine is unavailable.'
}

$bytes = [System.IO.File]::ReadAllBytes($ImagePath)
$stream = New-Object Windows.Storage.Streams.InMemoryRandomAccessStream
$writer = New-Object Windows.Storage.Streams.DataWriter($stream.GetOutputStreamAt(0))
$writer.WriteBytes($bytes)
$null = Await-WinRt ($writer.StoreAsync()) ([UInt32])
$stream.Seek(0)

$decoder = Await-WinRt ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
$bitmap = Await-WinRt ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
$res = Await-WinRt ($ocrEngine.RecognizeAsync($bitmap)) ([Windows.Media.Ocr.OcrResult])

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

$payload = [PSCustomObject]@{
  engine = 'windows-ocr'
  text = ($lines -join "`n")
  words = $words
}

$payload | ConvertTo-Json -Depth 5 -Compress
