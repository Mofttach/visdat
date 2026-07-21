$ErrorActionPreference = "Stop"
$InputDocx = "C:\Users\moftt\OneDrive\Documents\GitHub\visdat\Laporan_Final_Project_Visualisasi_Data_Nakes_Revisi.docx"
$OutputPdf = "C:\Users\moftt\OneDrive\Documents\GitHub\visdat\laporan_work\revisi_word_export.pdf"

$word = $null
$doc = $null

try {
  $word = New-Object -ComObject Word.Application
  $word.Visible = $false
  $word.DisplayAlerts = 0
  $doc = $word.Documents.Open($InputDocx, $false, $true)
  $doc.ExportAsFixedFormat($OutputPdf, 17)
}
finally {
  if ($doc -ne $null) {
    $doc.Close($false)
  }
  if ($word -ne $null) {
    $word.Quit()
  }
}
