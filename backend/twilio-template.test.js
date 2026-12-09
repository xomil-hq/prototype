// Runs the template script with Twilio replaced by a fake, and checks what it would send.
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const script = path.join(__dirname, 'scripts', 'create-twilio-template.ps1');
function run(approvalFails) {
  const fakes = `
    function Read-Host { param($Prompt, [switch]$AsSecureString) if ($AsSecureString) { ConvertTo-SecureString 'test' -AsPlainText -Force } else { 'ACtest' } }
    function Invoke-RestMethod { param($Method, $Uri, $ContentType, $Body, $Headers)
      [Console]::Out.WriteLine('SENT ' + (@{ uri = $Uri; body = $Body } | ConvertTo-Json -Compress))
      if ($Uri -like '*/ApprovalRequests/*') { ${approvalFails ? "throw 'refused'" : "return @{ status = 'received' }"} }
      return @{ sid = 'HXtest' } }`;
  const r = spawnSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', `${fakes}\n. '${script.replace(/'/g, "''")}'`], { encoding: 'utf8' });
  const sent = r.stdout.split(/\r?\n/).filter(l => l.startsWith('SENT ')).map(l => JSON.parse(l.slice(5)));
  return { out: r.stdout, code: r.status, sent: sent.map(s => ({ uri: s.uri, body: JSON.parse(s.body) })) };
}
const opts = { skip: process.platform !== 'win32' && 'needs Windows PowerShell' };

test('the script makes a WhatsApp login-code template and asks for approval', opts, () => {
  const { sent, out, code } = run(false);
  assert.equal(code, 0);
  assert.equal(sent.length, 2);
  assert.equal(sent[0].uri, 'https://content.twilio.com/v1/Content');
  assert.deepEqual(sent[0].body.types, { 'whatsapp/authentication': {
    add_security_recommendation: true, code_expiration_minutes: 10, actions: [{ type: 'COPY_CODE', copy_code_text: 'Copy code' }] } });
  assert.equal(sent[1].uri, 'https://content.twilio.com/v1/Content/HXtest/ApprovalRequests/whatsapp');
  assert.deepEqual(sent[1].body, { name: 'sixflames_login_code', category: 'AUTHENTICATION' });
  assert.match(out, /TWILIO_CONTENT_SID = HXtest/);
});

test('if the approval request fails, the script still shows the SID and says so', opts, () => {
  const { out, code } = run(true);
  assert.equal(code, 1);
  assert.match(out, /TWILIO_CONTENT_SID = HXtest/);
  assert.match(out, /approval request failed/);
});
