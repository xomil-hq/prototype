# Creates the WhatsApp login-code template in your Twilio account and prints its SID (HX...).
# Put that SID in Vercel as TWILIO_CONTENT_SID, then redeploy the API.
# Run:  powershell -ExecutionPolicy Bypass -File backend\scripts\create-twilio-template.ps1
# Your Account SID and Auth Token are typed here and sent only to Twilio; they are not saved anywhere.

$sid = Read-Host "Twilio Account SID (starts with AC)"
$secure = Read-Host "Twilio Auth Token (input hidden)" -AsSecureString
# PtrToStringBSTR works in Windows PowerShell 5.1 and PowerShell 7 (PtrToStringAuth doesn't exist in 5.1).
$bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
try { $token = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr) } finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr) }
if (-not $sid -or -not $token) { Write-Host "Account SID and Auth Token are both required." -ForegroundColor Red; exit 1 }

$auth = "Basic " + [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes("${sid}:${token}"))
$body = @{
  friendly_name = "sixflames_login_code"
  language      = "en"
  variables     = @{ "1" = "123456" }
  types         = @{ "twilio/text" = @{ body = "Your 6Flames code is {{1}}. It expires in 10 minutes." } }
} | ConvertTo-Json -Depth 5

try {
  $r = Invoke-RestMethod -Method Post -Uri "https://content.twilio.com/v1/Content" -ContentType "application/json" -Body $body -Headers @{ Authorization = $auth }
  Write-Host ""
  Write-Host "Template created." -ForegroundColor Green
  Write-Host "TWILIO_CONTENT_SID = $($r.sid)" -ForegroundColor Yellow
  Write-Host "Add that to the 'prototype' project in Vercel (Production), then redeploy."
} catch {
  Write-Host "Twilio refused the request:" -ForegroundColor Red
  Write-Host $_.Exception.Message
  if ($_.ErrorDetails.Message) { Write-Host $_.ErrorDetails.Message }
  Write-Host "Check the Account SID and Auth Token (Twilio Console home page)."
}
