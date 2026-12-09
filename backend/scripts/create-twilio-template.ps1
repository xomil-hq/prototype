# Creates the WhatsApp login-code template in your Twilio account, sends it to WhatsApp for approval
# and prints its SID (HX...). Once it is approved, put that SID in Vercel as TWILIO_CONTENT_SID and
# redeploy the API. Not for the sandbox, which can't use your own templates.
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
  # WhatsApp's own login-code type: WhatsApp writes the text, and the code is variable {{1}}.
  types         = @{ "whatsapp/authentication" = @{
    add_security_recommendation = $true
    code_expiration_minutes     = 10
    actions                     = @(@{ type = "COPY_CODE"; copy_code_text = "Copy code" })
  } }
} | ConvertTo-Json -Depth 5

try {
  $r = Invoke-RestMethod -Method Post -Uri "https://content.twilio.com/v1/Content" -ContentType "application/json" -Body $body -Headers @{ Authorization = $auth }
  Write-Host ""
  Write-Host "Template created." -ForegroundColor Green
  Write-Host "TWILIO_CONTENT_SID = $($r.sid)" -ForegroundColor Yellow
} catch {
  Write-Host "Twilio refused the request:" -ForegroundColor Red
  Write-Host $_.Exception.Message
  if ($_.ErrorDetails.Message) { Write-Host $_.ErrorDetails.Message }
  Write-Host "Check the Account SID and Auth Token (Twilio Console home page)."
  exit 1
}

try {
  $approval = @{ name = "sixflames_login_code"; category = "AUTHENTICATION" } | ConvertTo-Json
  $a = Invoke-RestMethod -Method Post -Uri "https://content.twilio.com/v1/Content/$($r.sid)/ApprovalRequests/whatsapp" -ContentType "application/json" -Body $approval -Headers @{ Authorization = $auth }
  Write-Host "Sent to WhatsApp for approval (status: $($a.status)). This usually takes about one business day." -ForegroundColor Green
  Write-Host "Once Twilio Console > Content Template Builder shows it as approved, add the SID above to the"
  Write-Host "'prototype' project in Vercel (Production), then redeploy."
} catch {
  Write-Host "The template was created, but the approval request failed:" -ForegroundColor Red
  Write-Host $_.Exception.Message
  if ($_.ErrorDetails.Message) { Write-Host $_.ErrorDetails.Message }
  Write-Host "Don't run this script again. Submit the template in Twilio Console > Content Template Builder (category: Authentication)."
  exit 1
}
