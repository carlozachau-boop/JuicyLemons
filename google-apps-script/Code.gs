/**
 * JuicyLemons website sign-ups -> email to Maria (+ optional Google Sheet log).
 *
 * Setup (in Maria's Google account, script.google.com):
 * 1. New project, paste this file.
 * 2. Project Settings -> Script properties:
 *      NOTIFY_TO = maria@juicylemons.de
 *      SHEET_ID  = (optional) ID of a Google Sheet to log every sign-up
 * 3. Deploy -> New deployment -> Web app
 *      Execute as: Me   |   Who has access: Anyone
 * 4. Copy the Web app URL into JL_HOOK in site.js.
 */

const PROPS = PropertiesService.getScriptProperties();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function clean_(v, max) {
  return String(v == null ? '' : v).slice(0, max || 5000);
}

// Stop spreadsheet formula injection (=, +, -, @ at the start of a cell).
function cell_(v) {
  const s = clean_(v, 5000);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function doPost(e) {
  const p = (e && e.parameter) || {};
  const type = clean_(p.Type || 'Sign-up', 80);
  const name = clean_(p.Name || p.Email || '', 120);
  const email = clean_(p.Email, 200).trim();
  const details = clean_(p.Details, 5000);

  const sheetId = PROPS.getProperty('SHEET_ID');
  if (sheetId) {
    const sh = SpreadsheetApp.openById(sheetId).getSheets()[0];
    if (sh.getLastRow() === 0) {
      sh.appendRow(['Submitted', 'Type', 'Page', 'Name', 'Email', 'Details']);
    }
    sh.appendRow([
      cell_(p.Submitted || new Date().toISOString()),
      cell_(type), cell_(p.Page), cell_(name), cell_(email), cell_(details)
    ]);
  }

  const to = PROPS.getProperty('NOTIFY_TO');
  if (to) {
    const msg = {
      to: to,
      subject: ('New ' + type + ': ' + name).replace(/[\r\n]+/g, ' ').slice(0, 200),
      body: details || JSON.stringify(p, null, 2),
      name: 'JuicyLemons website'
    };
    if (EMAIL_RE.test(email)) msg.replyTo = email; // Maria can hit "Reply"
    MailApp.sendEmail(msg);
  }

  return ContentService.createTextOutput('ok');
}
