/**
 * VYLE client portal: login codes and client data from vyle_client_tracker.
 * Paste into: vyle_client_tracker → Extensions → Apps Script → Code.gs
 * Deploy → New deployment → Web app → Execute as: Me · Who has access: Anyone
 *
 * Clients never get access to the sheet. They only receive their own row's
 * safe fields (no Notes, no Business Type, no Contact).
 */

const SHEET_NAME = 'Clients';
const CODE_MINUTES = 10;        // a login code works for 10 minutes
const SESSION_HOURS = 6;        // a client stays signed in for 6 hours
const MAX_CODES_PER_HOUR = 5;   // per email, to stop abuse
const MAX_TRIES = 5;            // wrong code attempts before a new code is needed

function doPost(e) {
  let body = {};
  try { body = JSON.parse(e.postData.contents || '{}'); } catch (err) {}
  let out;
  try {
    if (body.action === 'requestCode') out = requestCode_(body.email);
    else if (body.action === 'verify') out = verify_(body.email, body.code);
    else if (body.action === 'data') out = data_(body.token);
    else if (body.action === 'videos') out = videos_(body.token);
    else if (body.action === 'comment') out = commentAdd_(body);
    else if (body.action === 'comments') out = comments_();
    else if (body.action === 'uploadStart') out = uploadStart_(body);
    else if (body.action === 'uploadDone') out = uploadDone_(body);
    else if (body.action === 'partnerJoin') out = partnerJoin_(body);
    else if (body.action === 'packageBuilt') out = packageBuilt_(body);
    else if (body.action === 'approve') out = approve_(body);
    else if (body.action === 'shopOrder') out = shopOrder_(body);
    else out = { ok: false, error: 'unknown' };
  } catch (err) {
    out = { ok: false, error: 'server' };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  return ContentService.createTextOutput(JSON.stringify({ ok: true, service: 'VYLE portal' }))
    .setMimeType(ContentService.MimeType.JSON);
}

/* ---------- steps ---------- */

function requestCode_(rawEmail) {
  const email = clean_(rawEmail);
  // Emails that are not in the sheet get a clear "not a client" answer (no email is sent).
  const reply = { ok: true };
  if (!email) return reply;
  const cache = CacheService.getScriptCache();
  const countKey = 'n:' + email;
  const sent = Number(cache.get(countKey) || 0);
  if (sent >= MAX_CODES_PER_HOUR) return { ok: false, error: 'too_many' };
  const client = findClient_(email);
  if (!client) return { ok: false, error: 'not_client' };
  const code = String(Math.floor(100000 + Math.random() * 900000));
  cache.put('c:' + email, JSON.stringify({ code: code, tries: 0 }), CODE_MINUTES * 60);
  cache.put(countKey, String(sent + 1), 3600);
  MailApp.sendEmail({
    to: email,
    subject: 'Your VYLE login code: ' + code,
    name: 'VYLE',
    htmlBody:
      '<div style="font-family:Arial,Helvetica,sans-serif;background:#081d3c;color:#faf4eb;padding:36px 32px;max-width:560px">' +
      '<img src="https://vylelb.com/assets/email-logo-v2.png" width="77" height="40" alt="VYLE" style="display:block;border:0;margin:0 0 22px">' +
      '<p style="font-size:12px;letter-spacing:3px;color:#a9bcd8;margin:0">VYLE CLIENT PORTAL</p>' +
      '<p style="font-size:16px;margin:18px 0 8px">Your login code is</p>' +
      '<p style="font-size:36px;font-weight:bold;letter-spacing:8px;margin:0">' + code + '</p>' +
      '<p style="font-size:13px;color:#a9bcd8;margin:18px 0 0">It works for ' + CODE_MINUTES + ' minutes. ' +
      'If you did not ask for it, you can ignore this email.</p></div>',
    body: 'Your VYLE login code is ' + code + '. It works for ' + CODE_MINUTES + ' minutes.'
  });
  return reply;
}

function verify_(rawEmail, rawCode) {
  const email = clean_(rawEmail);
  const code = String(rawCode || '').replace(/\D/g, '');
  const cache = CacheService.getScriptCache();
  const saved = cache.get('c:' + email);
  if (!email || !saved) return { ok: false, error: 'expired' };
  const s = JSON.parse(saved);
  if (s.code !== code) {
    s.tries++;
    if (s.tries >= MAX_TRIES) cache.remove('c:' + email);
    else cache.put('c:' + email, JSON.stringify(s), CODE_MINUTES * 60);
    return { ok: false, error: s.tries >= MAX_TRIES ? 'expired' : 'wrong' };
  }
  cache.remove('c:' + email);
  const token = Utilities.getUuid() + Utilities.getUuid().replace(/-/g, '');
  cache.put('t:' + token, email, SESSION_HOURS * 3600);
  const client = withRefs_(withLiveCount_(findClient_(email)), email);
  return client ? { ok: true, token: token, client: client } : { ok: false, error: 'expired' };
}

function data_(token) {
  if (!token) return { ok: false, error: 'signed_out' };
  const email = CacheService.getScriptCache().get('t:' + token);
  if (!email) return { ok: false, error: 'signed_out' };
  const client = withRefs_(withLiveCount_(findClient_(email)), email);
  return client ? { ok: true, client: client } : { ok: false, error: 'signed_out' };
}

/* ---------- sheet ---------- */

function findClient_(email) {
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEET_NAME);
  const rows = sh.getDataRange().getValues();
  const head = rows[0].map(function (h) { return String(h).trim().toLowerCase(); });
  const col = function (name) { return head.indexOf(name.toLowerCase()); };
  const iEmail = col('Client Email');
  if (iEmail < 0) return null;
  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    if (clean_(row[iEmail]) !== email) continue;
    const v = function (name) { const i = col(name); return i < 0 ? '' : row[i]; };
    const renew = v('Renewal Date');
    return {
      // Only these fields ever leave the sheet.
      name: String(v('Client Name')),
      package: String(v('Package')),
      price: fmtPrice_(v('Price ($)')),
      deposit: String(v('Deposit Paid?')),
      balance: String(v('Balance Paid?')),
      status: String(v('Status')),
      drive: /^https:\/\//.test(String(v('Drive Folder Link'))) ? String(v('Drive Folder Link')) : '',
      included: Number(v('Videos Included / Month')) || 0,
      delivered: Number(v('Videos Delivered (this month)')) || 0,
      renewal: renew instanceof Date ? Utilities.formatDate(renew, 'Asia/Beirut', 'yyyy-MM-dd') : String(renew),
      revisions: Number(v('Revisions Used')) || 0
    };
  }
  return null;
}

/* ---------- Delivered count, straight from the Final Delivery folder ---------- */
/* Monthly packages count the photos and videos added since the current cycle started
   (the cycle restarts on the Renewal Date's day of the month, or the 1st if there is none).
   Single Video (one-off) clients count everything in the folder. */
function cycleStart_(pkg, renew) {
  if (/single/i.test(String(pkg || ''))) return null;
  let day = 1;
  const r = renew instanceof Date ? renew : (/^\d{4}-\d{2}-\d{2}/.test(String(renew)) ? new Date(String(renew).slice(0, 10) + 'T00:00:00') : null);
  if (r && !isNaN(r)) day = r.getDate();
  const now = new Date();
  const dim = function (y, m) { return new Date(y, m + 1, 0).getDate(); };
  let y = now.getFullYear(), m = now.getMonth();
  let start = new Date(y, m, Math.min(day, dim(y, m)));
  if (start > now) { m -= 1; if (m < 0) { m = 11; y -= 1; } start = new Date(y, m, Math.min(day, dim(y, m))); }
  return start;
}
function countDelivered_(dates, start) {
  return dates.filter(function (d) { return !start || d >= start; }).length;
}
function mediaDates_(folderUrl) {
  const m = String(folderUrl || '').match(/folders\/([A-Za-z0-9_-]+)/);
  if (!m) return null;
  try {
    const out = [], files = DriveApp.getFolderById(m[1]).getFiles();
    while (files.hasNext()) { const f = files.next(), t = String(f.getMimeType()); if (t.indexOf('video/') === 0 || t.indexOf('image/') === 0) out.push(f.getDateCreated()); }
    return out;
  } catch (e) { return null; }
}
function withLiveCount_(client) {
  if (!client) return client;
  const dates = mediaDates_(client.drive);
  if (dates) client.delivered = countDelivered_(dates, cycleStart_(client.package, client.renewal));
  return client;
}

function clean_(e) { return String(e || '').trim().toLowerCase(); }
function fmtPrice_(p) { if (p === '' || p === null) return ''; return typeof p === 'number' ? '$' + p : String(p); }

/* Run this once from the editor to approve permissions and check the sheet is read correctly. */
function testSetup() {
  const c = findClient_('client@example.com');
  Logger.log(c ? 'OK: found ' + c.name : 'Example row not found: check the Client Email column');
}

/* ---------- Thank-you + Google review email (automatic) ---------- */
/*
 * Every hour, any client whose Status is "Delivered" or "Complete" and whose
 * "Review Email" cell is empty gets one thank-you email with the Google review link.
 * The cell is then set to "Sent yyyy-mm-dd", so nobody gets it twice.
 * Put "Skip" in "Review Email" for anyone who should never get it (family, test rows).
 * Run setupReviewEmails() ONCE from the editor to switch this on.
 */
const REVIEW_LINK = 'https://g.page/r/CadWk-wgDjI5EBI/review';

function sendReviewEmails() {
  // The hourly check runs all automatic client emails, in this order.
  try { sendWelcomeEmails(); } catch (e) { Logger.log('welcome: ' + e); }
  try { sendReferralRewards_(); } catch (e) { Logger.log('referrals: ' + e); }
  // "Video ready" emails now come from sendNewWorkEmails (when a file lands in Final Delivery), not from the counter.
  sendThankYouEmails_();
}

function sendThankYouEmails_() {
  const ss = SpreadsheetApp.getActive();
  const sh = ss.getSheetByName(SHEET_NAME);
  const rows = sh.getDataRange().getValues();
  const head = rows[0].map(function (h) { return String(h).trim().toLowerCase(); });
  const c = function (n) { return head.indexOf(n.toLowerCase()); };
  const iName = c('Client Name'), iStatus = c('Status'), iEmail = c('Client Email'), iReview = c('Review Email');
  if (iReview < 0 || iEmail < 0) return;
  const log = ss.getSheetByName('Email Log');
  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    const status = String(row[iStatus]).trim().toLowerCase();
    const email = clean_(row[iEmail]);
    if (String(row[iReview]).trim() !== '') continue;
    if (status !== 'delivered' && status !== 'complete') continue;
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) continue;
    const first = String(row[iName]).trim().split(' ')[0] || 'there';
    const subject = 'Thank you from VYLE';
    MailApp.sendEmail({
      to: email,
      subject: subject,
      name: 'VYLE',
      htmlBody:
        '<div style="font-family:Arial,Helvetica,sans-serif;background:#081d3c;color:#faf4eb;padding:36px 32px;max-width:560px">' +
        '<img src="https://vylelb.com/assets/email-logo-v2.png" width="77" height="40" alt="VYLE" style="display:block;border:0;margin:0">' +
        '<p style="font-size:26px;font-weight:bold;margin:18px 0 6px">Thank you, ' + first + '.</p>' +
        '<p style="font-size:15px;line-height:1.6;margin:14px 0 0">It was a pleasure working with you. Your final files stay in your client portal at vylelb.com/portal whenever you need them.</p>' +
        '<p style="font-size:15px;line-height:1.6;margin:14px 0 0">If you were happy with our work, a short Google review would mean a lot to us. It takes less than a minute and helps other brands find us.</p>' +
        '<p style="margin:26px 0 0"><a href="' + REVIEW_LINK + '" style="display:inline-block;background:#faf4eb;color:#081d3c;text-decoration:none;font-weight:bold;font-size:13px;letter-spacing:2px;padding:15px 26px">LEAVE A REVIEW</a></p>' +
        '<p style="font-size:15px;line-height:1.6;margin:22px 0 0">Whenever you need your next video, just reply here or message us on WhatsApp: +961 70 508 546.</p>' +
        '<p style="font-size:13px;color:#a9bcd8;margin:26px 0 0">Peter, VYLE · <a href="https://vylelb.com" style="color:#a9bcd8">vylelb.com</a></p></div>',
      body: 'Thank you, ' + first + '. It was a pleasure working with you. Your final files stay in your client portal at vylelb.com/portal. ' +
        'If you were happy with our work, a short Google review would mean a lot to us: ' + REVIEW_LINK +
        ' Whenever you need your next video, reply here or message us on WhatsApp: +961 70 508 546. Peter, VYLE'
    });
    const today = Utilities.formatDate(new Date(), 'Asia/Beirut', 'yyyy-MM-dd');
    sh.getRange(r + 1, iReview + 1).setValue('Sent ' + today);
    if (log) log.appendRow([today, 'Thank you + review', String(row[iName]), email, subject, '']);
  }
}

/* Run ONCE: turns on the hourly check (and removes any older copy of it). */
function setupReviewEmails() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'sendReviewEmails') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('sendReviewEmails').timeBased().everyHours(1).create();
  Logger.log('Review emails are on: checked every hour.');
}


/* ---------- Shared email design (same as every VYLE email) ---------- */
function vyleEmail_(label, headline, paras, btnText, btnLink) {
  let h = '<div style="font-family:Arial,Helvetica,sans-serif;background:#081d3c;color:#faf4eb;padding:36px 32px;max-width:560px">' +
    '<img src="https://vylelb.com/assets/email-logo-v2.png" width="77" height="40" alt="VYLE" style="display:block;border:0;margin:0 0 22px">' +
    '<p style="font-size:12px;letter-spacing:3px;color:#a9bcd8;margin:0">' + label + '</p>' +
    '<p style="font-size:26px;font-weight:bold;margin:18px 0 6px">' + headline + '</p>';
  paras.forEach(function (p) { h += '<p style="font-size:15px;line-height:1.6;margin:14px 0 0">' + p + '</p>'; });
  if (btnText) h += '<p style="margin:26px 0 0"><a href="' + btnLink + '" style="display:inline-block;background:#faf4eb;color:#081d3c;text-decoration:none;font-weight:bold;font-size:13px;letter-spacing:2px;padding:15px 26px">' + btnText + '</a></p>';
  h += '<p style="font-size:13px;color:#a9bcd8;margin:26px 0 0">Peter, VYLE · Ideas into impact · <a href="https://vylelb.com" style="color:#a9bcd8">vylelb.com</a></p></div>';
  return h;
}
function clientRows_() {
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEET_NAME);
  const rows = sh.getDataRange().getValues();
  const head = rows[0].map(function (h) { return String(h).trim().toLowerCase(); });
  return { sh: sh, rows: rows, c: function (n) { return head.indexOf(n.toLowerCase()); } };
}
function logEmail_(type, name, email, subject) {
  const log = SpreadsheetApp.getActive().getSheetByName('Email Log');
  if (log) log.appendRow([Utilities.formatDate(new Date(), 'Asia/Beirut', 'yyyy-MM-dd'), type, name, email, subject, '']);
}
function validEmail_(e) { return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e); }

/* ---------- Welcome email: once, when a new client row is added ---------- */
/* Welcome email: short, three steps, easy to scan. */
function welcomeEmail_(first, email) {
  const step = function (n, title, text) {
    return '<tr><td style="padding:0 0 10px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0c2952;border:1px solid #1f3d66"><tr>' +
      '<td width="64" valign="top" style="padding:18px 0 18px 20px;font-size:26px;font-weight:bold;color:#a9bcd8;letter-spacing:1px">' + n + '</td>' +
      '<td valign="top" style="padding:18px 20px 18px 8px"><p style="margin:0;font-size:16px;font-weight:bold;color:#faf4eb">' + title + '</p>' +
      '<p style="margin:6px 0 0;font-size:14px;line-height:1.55;color:#d1e6ff">' + text + '</p></td></tr></table></td></tr>';
  };
  return '<div style="font-family:Arial,Helvetica,sans-serif;background:#081d3c;color:#faf4eb;padding:36px 28px;max-width:560px">' +
    '<img src="https://vylelb.com/assets/email-logo-v2.png" width="77" height="40" alt="VYLE" style="display:block;border:0;margin:0 0 26px">' +
    '<p style="font-size:28px;font-weight:bold;line-height:1.2;margin:0">Welcome, ' + first + '.<br><span style="color:#a9bcd8">Let\'s make something great.</span></p>' +
    '<p style="font-size:15px;line-height:1.6;margin:16px 0 22px;color:#d1e6ff">Your <b style="color:#faf4eb">client portal</b> is where all your work lives. Three steps, thirty seconds:</p>' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0">' +
    step('01', 'Log in', 'vylelb.com/portal &rarr; your email &rarr; the 6-digit code we send you. No password.') +
    step('02', 'Watch', 'Tap any video or photo to play it full screen. Swipe for the next one.') +
    step('03', 'Save, share or change', 'Save it to your phone, share it, or tap <b>"Ask for a change"</b> and tell us what to tweak.') +
    '</table>' +
    '<p style="font-size:15px;line-height:1.6;margin:14px 0 0;color:#d1e6ff">New work lands? <b style="color:#faf4eb">You get an email.</b> That\'s it.</p>' +
    '<p style="margin:26px 0 0"><a href="https://vylelb.com/portal/" style="display:inline-block;background:#faf4eb;color:#081d3c;text-decoration:none;font-weight:bold;font-size:13px;letter-spacing:2px;padding:15px 26px">OPEN MY PORTAL</a></p>' +
    '<p style="font-size:13px;line-height:1.6;margin:24px 0 0;color:#a9bcd8">Got raw footage? Send it from your portal in full quality. Questions? Reply here or WhatsApp <span style="white-space:nowrap">+961 70 508 546</span>.<br>Peter, VYLE &middot; <a href="https://vylelb.com" style="color:#a9bcd8">vylelb.com</a></p></div>';
}

/* Sent when "Welcome Email" is empty and Status is Deposit Paid, In Progress, Delivered or Complete. Put "Skip" to never send. */
function sendWelcomeEmails() {
  const t = clientRows_(), c = t.c;
  const iName = c('Client Name'), iStatus = c('Status'), iEmail = c('Client Email'), iW = c('Welcome Email');
  if (iW < 0 || iEmail < 0) return;
  for (let r = 1; r < t.rows.length; r++) {
    const row = t.rows[r];
    if (String(row[iW]).trim() !== '') continue;
    const status = String(row[iStatus]).trim().toLowerCase();
    if (['deposit paid', 'in progress', 'delivered', 'complete'].indexOf(status) < 0) continue;
    const email = clean_(row[iEmail]); if (!validEmail_(email)) continue;
    const first = String(row[iName]).trim().split(' ')[0] || 'there';
    const subject = 'Welcome to VYLE';
    MailApp.sendEmail({
      to: email, subject: subject, name: 'VYLE',
      htmlBody: welcomeEmail_(first, email),
      body: 'Welcome, ' + first + '! Your VYLE client portal is where all your work lives.\n\n' +
        '01 Log in: vylelb.com/portal, enter ' + email + ', then the 6-digit code we email you. No password.\n' +
        '02 Watch: tap any video or photo to play it full screen, swipe for the next.\n' +
        '03 Save, share or ask for a change, right under each piece.\n\n' +
        'New work lands? You get an email. That\'s it.\n' +
        'Raw footage: send it from your portal in full quality. Questions: reply here or WhatsApp +961 70 508 546. Peter, VYLE'
    });
    t.sh.getRange(r + 1, iW + 1).setValue('Sent ' + Utilities.formatDate(new Date(), 'Asia/Beirut', 'yyyy-MM-dd'));
    logEmail_('Welcome', String(row[iName]), email, subject);
  }
}

/* ---------- "Your video is ready": whenever Videos Delivered goes up ---------- */
/* Compares "Videos Delivered (this month)" with "Videos Notified". If it went up, emails the client and updates
   "Videos Notified". If it went down (new month reset), just updates it without emailing. */
function sendVideoReadyEmails() {
  const t = clientRows_(), c = t.c;
  const iName = c('Client Name'), iEmail = c('Client Email'), iDel = c('Videos Delivered (this month)'), iN = c('Videos Notified'), iInc = c('Videos Included / Month');
  if (iN < 0 || iDel < 0) return;
  for (let r = 1; r < t.rows.length; r++) {
    const row = t.rows[r];
    const delivered = Number(row[iDel]) || 0;
    const notifiedRaw = String(row[iN]).trim();
    if (notifiedRaw === '') { t.sh.getRange(r + 1, iN + 1).setValue(delivered); continue; } // new row: start counting from now
    const notified = Number(notifiedRaw) || 0;
    if (delivered === notified) continue;
    if (delivered < notified) { t.sh.getRange(r + 1, iN + 1).setValue(delivered); continue; }
    const email = clean_(row[iEmail]);
    if (validEmail_(email)) {
      const n = delivered - notified, first = String(row[iName]).trim().split(' ')[0] || 'there';
      const inc = Number(row[iInc]) || 0;
      const subject = n > 1 ? n + ' new videos are ready' : 'Your new video is ready';
      MailApp.sendEmail({
        to: email, subject: subject, name: 'VYLE',
        htmlBody: vyleEmail_('VYLE CLIENT PORTAL', (n > 1 ? n + ' new videos are' : 'Your new video is') + ' ready.', [
          'Hi ' + first + ', ' + (n > 1 ? 'your new videos are' : 'your new video is') + ' now in your files.' + (inc > 1 ? ' That makes ' + delivered + ' of ' + inc + ' this month.' : ''),
          'Log in with ' + email + ' and the 6-digit code we email you, then tap "Open my files".',
          'Want any changes? Just reply here or message us on WhatsApp.'
        ], 'OPEN MY PORTAL', 'https://vylelb.com/portal/'),
        body: 'Hi ' + first + ', ' + (n > 1 ? 'your new videos are' : 'your new video is') + ' ready in your portal: vylelb.com/portal (log in with ' + email + '). Want changes? Reply here or WhatsApp +961 70 508 546. Peter, VYLE'
      });
      logEmail_('Video ready', String(row[iName]), email, subject);
    }
    t.sh.getRange(r + 1, iN + 1).setValue(delivered);
  }
}

/* ============================================================
   VYLE portal: "Your videos" add-on
   Paste this whole block at the BOTTOM of Code.gs, then add ONE
   line inside doPost (see step 2 in the instructions).
   ============================================================ */

// Lists the videos and photos in the client's Final Delivery folder (newest first).
function videos_(token) {
  if (!token) return { ok: false, error: 'signed_out' };
  const email = CacheService.getScriptCache().get('t:' + token);
  if (!email) return { ok: false, error: 'signed_out' };
  const client = findClient_(email);
  if (!client) return { ok: false, error: 'signed_out' };

  const m = String(client.drive || '').match(/folders\/([A-Za-z0-9_-]+)/);
  if (!m) return { ok: true, videos: [] };

  const out = [], approved = approvalsFor_(email);
  let files;
  try { files = DriveApp.getFolderById(m[1]).getFiles(); }
  catch (err) { return { ok: true, videos: [] }; }  // bad or missing folder link
  while (files.hasNext()) {
    const f = files.next();
    const mime = String(f.getMimeType());
    const type = mime.indexOf('video/') === 0 ? 'video' : mime.indexOf('image/') === 0 ? 'photo' : '';
    if (!type) continue;
    // Lets the portal player show it. Only someone with the file's ID can find it.
    try {
      if (f.getSharingAccess() !== DriveApp.Access.ANYONE_WITH_LINK) {
        f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      }
    } catch (err) { /* keep going; client still sees it if signed in to Google */ }
    out.push({
      id: f.getId(),
      type: type,
      name: f.getName().replace(/\.[^.]+$/, ''),
      date: f.getDateCreated().toISOString(),
      approved: approved[f.getId()] || ''
    });
  }
  out.sort(function (a, b) { return a.date < b.date ? 1 : -1; });
  return { ok: true, videos: out };
}

// Run this ONCE from the editor (choose it in the function menu, press Run)
// so Google asks you to allow Drive access. It lists Example Gym's videos.
function testVideos() {
  const token = Utilities.getUuid();
  CacheService.getScriptCache().put('t:' + token, 'info.eventiperfectti@gmail.com', 600);
  Logger.log(JSON.stringify(videos_(token), null, 2));
}


/* ---------- "New work in your portal": whenever a photo or video lands in Final Delivery ---------- */
/* Every 5 minutes this looks at each client's Final Delivery folder. Photos and videos added since the last look
   (and at least 2 minutes old, so uploading several at once sends ONE email) trigger one email to the client.
   Old files are never emailed: the first look only remembers what is already there.
   Put "Skip" in the "Work Emails" column for anyone who should never get these emails.
   Run setupNewWorkEmails() ONCE from the editor to switch this on. */
function sendNewWorkEmails() {
  const t = clientRows_(), c = t.c;
  const iName = c('Client Name'), iEmail = c('Client Email'), iDrive = c('Drive Folder Link'), iW = c('Work Emails');
  const iDel = c('Videos Delivered (this month)'), iPkg = c('Package'), iRen = c('Renewal Date');
  const props = PropertiesService.getScriptProperties();
  const settle = Date.now() - 2 * 60 * 1000;
  let sent = 0;
  for (let r = 1; r < t.rows.length; r++) {
    const row = t.rows[r];
    const m = String(row[iDrive] || '').match(/folders\/([A-Za-z0-9_-]+)/);
    if (!m) continue;
    const key = 'seen:' + m[1], raw = props.getProperty(key), seen = raw ? JSON.parse(raw) : null;
    let files;
    try { files = DriveApp.getFolderById(m[1]).getFiles(); } catch (e) { continue; }
    const ids = [], fresh = [], dates = [];
    while (files.hasNext()) {
      const f = files.next(), mime = String(f.getMimeType());
      const type = mime.indexOf('video/') === 0 ? 'video' : mime.indexOf('image/') === 0 ? 'photo' : '';
      if (!type) continue;
      const id = f.getId();
      dates.push(f.getDateCreated());
      if (seen && seen.indexOf(id) < 0) {
        if (f.getDateCreated().getTime() > settle) continue;   // still uploading: look again next time
        fresh.push(type);
        try { if (f.getSharingAccess() !== DriveApp.Access.ANYONE_WITH_LINK) f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) {}
      }
      ids.push(id);
    }
    props.setProperty(key, JSON.stringify(ids.slice(-250)));
    // Keep "Videos Delivered (this month)" in the sheet in step with the folder.
    if (iDel >= 0) {
      const n = countDelivered_(dates, cycleStart_(iPkg >= 0 ? row[iPkg] : '', iRen >= 0 ? row[iRen] : ''));
      if (Number(row[iDel]) !== n) t.sh.getRange(r + 1, iDel + 1).setValue(n);
    }
    if (!seen || !fresh.length) continue;
    if (iW >= 0 && /^skip/i.test(String(row[iW]).trim())) continue;
    const email = clean_(row[iEmail]);
    if (!validEmail_(email)) continue;
    const nv = fresh.filter(function (x) { return x === 'video'; }).length, np = fresh.length - nv;
    const what = [nv ? (nv === 1 ? '1 new video' : nv + ' new videos') : '', np ? (np === 1 ? '1 new photo' : np + ' new photos') : ''].filter(String).join(' and ');
    const first = String(row[iName]).trim().split(' ')[0] || 'there';
    const subject = fresh.length === 1 ? (nv ? 'Your new video is ready' : 'Your new photo is ready') : 'New work is ready in your portal';
    MailApp.sendEmail({
      to: email, subject: subject, name: 'VYLE',
      htmlBody: vyleEmail_('VYLE CLIENT PORTAL', 'Fresh work just landed.', [
        'Hi ' + first + ', we just delivered <b>' + what + '</b> to your client portal.',
        'Watch, save or share ' + (fresh.length === 1 ? 'it' : 'them') + ' right there. Log in with ' + email + ' and the 6-digit code we email you.',
        'Want any changes? Tap "Ask for a change" on the piece, or just reply to this email.'
      ], 'SEE MY WORK', 'https://vylelb.com/portal/'),
      body: 'Hi ' + first + ', we just delivered ' + what + ' to your client portal: vylelb.com/portal (log in with ' + email +
        '). Want any changes? Tap "Ask for a change" on the piece or reply here. Peter, VYLE'
    });
    logEmail_('New work', String(row[iName]), email, subject);
    sent++;
  }
  return sent;
}

/* Run ONCE: remembers what is already in every Final Delivery folder (no emails), then checks every 5 minutes. */
function setupNewWorkEmails() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'sendNewWorkEmails') ScriptApp.deleteTrigger(t);
  });
  sendNewWorkEmails();
  ScriptApp.newTrigger('sendNewWorkEmails').timeBased().everyMinutes(5).create();
  Logger.log('New work emails are on: checked every 5 minutes.');
}

/* ---------- Portfolio comments on vylelb.com (approved by Peter) ---------- */
/* Comments go live straight away (no name needed, no emails). Each one is saved in the "Website Comments" tab.
   Promotion (links, @handles, phone numbers, "follow me", "DM me", discounts...) and bad words are never shown (Approved = No).
   To hide any comment, set its "Approved" cell to No; to show a held one, set Yes. */
const COMMENTS_SHEET = 'Website Comments';
// Promotion is never shown: links, @handles, phone numbers and the usual "follow me / DM / discount" lines.
const PROMO_ = /(https?:|www\.|\.(com|net|org|io|me|ly|shop|store|co|lb|ae)\b|@\w{3,}|follow\s*(me|us|back|my)|check\s*(out\s*)?my|my\s*(page|channel|profile|account|store|shop)|dm\s*(me|us|for)|inbox\s*me|message\s*me|promo|discount|giveaway|subscribe|telegram|whats\s*app|forex|bitcoin|crypto|invest|earn\s*money|make\s*money|free\s*followers|buy\s*followers|تابعني|تابعونا|تابعوا|صفحتي|حسابي|قناتي|راسلني|واتساب|واتس|خصم|تخفيض|عرض\s*خاص|اربح|استثمار|رابط|اشترك)/i;
const BAD_WORDS_ = /\b(fuck|shit|bitch|asshole|cunt|dick|porn|sex|nude|casino|crypto|kos|ayre|ayr|sharmouta|charmouta|manyak|metnek|5ara)\b|كس|شرموط|منيك|عير|خرا/i;
function commentsSheet_() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(COMMENTS_SHEET);
  if (!sh) {
    sh = ss.insertSheet(COMMENTS_SHEET);
    sh.appendRow(['Date', 'Piece', 'Name', 'Comment', 'Approved', 'Language', 'Visitor']);
    sh.setFrozenRows(1);
    sh.getRange('E2:E').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['Yes', 'No'], true).setAllowInvalid(false).build());
  }
  return sh;
}
function safeCell_(t) { t = String(t || '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim(); return /^[=+\-@]/.test(t) ? "'" + t : t; }
function commentAdd_(b) {
  if (String(b.hp || '') !== '') return { ok: true };                       // bot trap filled: pretend it worked
  const work = String(b.work || ''), name = safeCell_(b.name).slice(0, 40), text = safeCell_(b.text).slice(0, 400);
  const held = PROMO_.test(text) || /\d[\d\s().+-]{6,}\d/.test(text) || BAD_WORDS_.test(text);
  const visitor = String(b.visitor || '').slice(0, 40);
  if (!/^p\d{2,3}$/.test(work) || text.length < 2) return { ok: false, error: 'invalid' };
  const cache = CacheService.getScriptCache();
  const vk = 'cv:' + visitor, vn = Number(cache.get(vk) || 0), gn = Number(cache.get('cg') || 0);
  if (vn >= 3 || gn >= 40) return { ok: false, error: 'too_many' };          // 3 per visitor / 40 overall per hour
  cache.put(vk, String(vn + 1), 3600); cache.put('cg', String(gn + 1), 3600);
  const lang = b.lang === 'ar' ? 'Arabic' : 'English';
  commentsSheet_().appendRow([Utilities.formatDate(new Date(), 'Asia/Beirut', 'yyyy-MM-dd HH:mm'), work, name, text, held ? 'No' : 'Yes', lang, visitor]);
  cache.remove('comments');
  return { ok: true, live: !held };
}
function comments_() {
  const cache = CacheService.getScriptCache(), hit = cache.get('comments');
  if (hit) return JSON.parse(hit);
  const sh = SpreadsheetApp.getActive().getSheetByName(COMMENTS_SHEET), list = {};
  if (sh) {
    const rows = sh.getDataRange().getValues();
    for (let r = 1; r < rows.length; r++) {
      if (/^n/i.test(String(rows[r][4]).trim())) continue;
      const w = String(rows[r][1]); if (!/^p\d{2,3}$/.test(w)) continue;
      (list[w] = list[w] || []).push({ n: String(rows[r][2]).replace(/^'/, ''), t: String(rows[r][3]).replace(/^'/, ''), d: rows[r][0] instanceof Date ? Utilities.formatDate(rows[r][0], 'Asia/Beirut', 'yyyy-MM-dd') : String(rows[r][0]).slice(0, 10) });
    }
  }
  const out = { ok: true, comments: list };
  cache.put('comments', JSON.stringify(out), 60);                            // approvals show within a minute
  return out;
}



/* ---------- Client footage uploads (portal "Send footage") ---------- */
/* The portal asks for a Google Drive upload link for each file. The file then goes
   straight from the client's device into their "Raw Footages" folder, untouched:
   original quality, any size. Raw Footages sits next to Final Delivery in the
   client's folder and is never shown in the portal. */
const UPLOAD_ORIGINS = ['https://vylelb.com', 'https://www.vylelb.com'];
const MAX_UPLOADS_PER_DAY = 300;   // files per client per day, to stop abuse

function clientFromToken_(token) {
  if (!token) return null;
  const email = CacheService.getScriptCache().get('t:' + token);
  if (!email) return null;
  const client = findClient_(email);
  if (client) client.email = email;
  return client;
}

// Finds (or creates) the client's Raw Footages folder beside Final Delivery.
function rawFolder_(client) {
  const m = String(client.drive || '').match(/folders\/([A-Za-z0-9_-]+)/);
  if (!m) return null;
  const finalFolder = DriveApp.getFolderById(m[1]);
  const parents = finalFolder.getParents();
  if (!parents.hasNext()) return null;
  const parent = parents.next();
  const found = parent.getFoldersByName('Raw Footages');
  return found.hasNext() ? found.next() : parent.createFolder('Raw Footages');
}

function uploadStart_(b) {
  const client = clientFromToken_(b.token);
  if (!client) return { ok: false, error: 'signed_out' };
  const size = Number(b.size) || 0;
  const mime = String(b.mime || '').toLowerCase() || 'application/octet-stream';
  if (size <= 0) return { ok: false, error: 'empty' };
  if (!/^(video|image|audio)\//.test(mime) && mime !== 'application/octet-stream') return { ok: false, error: 'type' };

  const cache = CacheService.getScriptCache();
  const k = 'up:' + client.email + ':' + Utilities.formatDate(new Date(), 'Asia/Beirut', 'yyyyMMdd');
  const n = Number(cache.get(k) || 0);
  if (n >= MAX_UPLOADS_PER_DAY) return { ok: false, error: 'too_many' };
  cache.put(k, String(n + 1), 21600);

  let folder;
  try { folder = rawFolder_(client); } catch (err) { folder = null; }
  if (!folder) return { ok: false, error: 'no_folder' };

  const name = String(b.name || 'footage').replace(/[\\\/:*?"<>|\u0000-\u001f]/g, '_').slice(0, 180);
  const origin = UPLOAD_ORIGINS.indexOf(String(b.origin)) >= 0 ? String(b.origin) : UPLOAD_ORIGINS[0];
  const res = UrlFetchApp.fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name', {
    method: 'post',
    contentType: 'application/json; charset=UTF-8',
    headers: {
      Authorization: 'Bearer ' + ScriptApp.getOAuthToken(),
      'X-Upload-Content-Type': mime,
      'X-Upload-Content-Length': String(size),
      Origin: origin
    },
    payload: JSON.stringify({ name: name, parents: [folder.getId()], description: 'Uploaded by ' + client.name + ' from the VYLE portal' }),
    muteHttpExceptions: true
  });
  const url = res.getHeaders()['Location'] || res.getHeaders()['location'];
  if (res.getResponseCode() !== 200 || !url) return { ok: false, error: 'server' };
  return { ok: true, url: url };
}

// Called once a batch finishes: emails VYLE so the footage is picked up quickly.
function uploadDone_(b) {
  const client = clientFromToken_(b.token);
  if (!client) return { ok: false, error: 'signed_out' };
  const count = Math.max(1, Math.min(500, Number(b.count) || 1));
  const cache = CacheService.getScriptCache();
  const k = 'upmail:' + client.email;
  if (cache.get(k)) return { ok: true };            // one email per client per 10 minutes is enough
  cache.put(k, '1', 600);
  let link = '';
  try { const f = rawFolder_(client); if (f) link = f.getUrl(); } catch (err) {}
  const me = Session.getEffectiveUser().getEmail();
  const subject = client.name + ' sent ' + count + ' new file' + (count === 1 ? '' : 's');
  MailApp.sendEmail({
    to: me, name: 'VYLE portal', subject: subject,
    htmlBody: vyleEmail_('NEW FOOTAGE', client.name + ' uploaded ' + count + ' file' + (count === 1 ? '' : 's') + '.',
      ['It is in their Raw Footages folder, original quality.'], link ? 'OPEN RAW FOOTAGES' : '', link)
  });
  logEmail_('Footage received', client.name, me, subject);
  return { ok: true };
}

// Run this ONCE from the editor after pasting, so Google asks you to allow the new
// permission (connecting to Google Drive's upload service). It lists Peter's Raw Footages folder.
function testUpload() {
  const c = findClient_('petersfeir2003@gmail.com');
  const f = rawFolder_(c);
  UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/about?fields=user', { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() } });
  Logger.log('Raw Footages folder: ' + (f ? f.getUrl() : 'NOT FOUND'));
}


/* ---------- Referrals ---------- */
/* Every client has a Referral Code (their link: vylelb.com/?ref=CODE). Visitors who arrive
   through it send WhatsApp messages that say "Referred by CODE". When Peter adds that business
   as a client, he puts the code (or the referrer's name) in "Referred By". Once their Status is
   Deposit Paid / In Progress / Delivered / Complete, the referrer gets a thank-you email with
   their reward (40% off the next package they choose) and "Referral Reward" is set to "Sent". */
const REFERRAL_REWARD = '40% off the next package you choose';
const ACTIVE_ = ['deposit paid', 'in progress', 'delivered', 'complete'];

function refSlug_(name) {
  const s = String(name || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '');
  return s.slice(0, 16);
}
function refKey_(v) { return String(v || '').toLowerCase().replace(/referred\s*by/g, '').replace(/[^a-z0-9؀-ۿ]+/g, ''); }

// Adds { ref, refJoined } to the portal data, creating the client's code the first time.
function withRefs_(client, email) {
  if (!client) return client;
  try {
    const t = clientRows_(), c = t.c;
    const iEmail = c('Client Email'), iCode = c('Referral Code'), iBy = c('Referred By'), iName = c('Client Name'), iStatus = c('Status');
    if (iCode < 0) return client;
    const codes = t.rows.slice(1).map(function (r) { return String(r[iCode]).trim().toLowerCase(); }).concat(partnerCodes_());
    let code = '', name = '';
    for (let r = 1; r < t.rows.length; r++) {
      if (clean_(t.rows[r][iEmail]) !== email) continue;
      name = String(t.rows[r][iName]);
      code = String(t.rows[r][iCode]).trim().toLowerCase();
      if (!code) {
        const base = refSlug_(name.split(' ')[0]) || 'vyle';
        code = base; let n = 2;
        while (codes.indexOf(code) >= 0) code = base + n++;
        t.sh.getRange(r + 1, iCode + 1).setValue(code);
      }
      break;
    }
    if (!code) return client;
    let joined = 0;
    if (iBy >= 0) for (let r = 1; r < t.rows.length; r++) {
      const by = refKey_(t.rows[r][iBy]);
      if (!by) continue;
      if (by !== code && by !== refKey_(name)) continue;
      if (ACTIVE_.indexOf(String(t.rows[r][iStatus]).trim().toLowerCase()) >= 0) joined++;
    }
    client.ref = code;
    client.refJoined = joined;
  } catch (e) { Logger.log('refs: ' + e); }
  return client;
}

function sendReferralRewards_() {
  const t = clientRows_(), c = t.c;
  const iName = c('Client Name'), iEmail = c('Client Email'), iStatus = c('Status'), iCode = c('Referral Code'), iBy = c('Referred By'), iRw = c('Referral Reward');
  if (iBy < 0 || iRw < 0 || iCode < 0) return;
  for (let r = 1; r < t.rows.length; r++) {
    const row = t.rows[r];
    const by = refKey_(row[iBy]);
    if (!by || String(row[iRw]).trim() !== '') continue;
    if (ACTIVE_.indexOf(String(row[iStatus]).trim().toLowerCase()) < 0) continue;
    let ref = -1;
    for (let q = 1; q < t.rows.length; q++) {
      if (q === r) continue;
      if (String(t.rows[q][iCode]).trim().toLowerCase() === by || refKey_(t.rows[q][iName]) === by) { ref = q; break; }
    }
    if (ref < 0) {
      // Not a client: maybe a partner (non-client who earns a cash commission).
      const done = partnerCommission_(by, row, c);
      t.sh.getRange(r + 1, iRw + 1).setValue(done || 'No match: check Referred By');
      continue;
    }
    const email = clean_(t.rows[ref][iEmail]);
    const refName = String(t.rows[ref][iName]).trim();
    if (!validEmail_(email)) { t.sh.getRange(r + 1, iRw + 1).setValue('Earned by ' + refName + ' (no email)'); continue; }
    const first = refName.split(' ')[0] || 'there';
    const newName = String(row[iName]).trim();
    const subject = 'Thank you, ' + first + '! Your referral reward is ready';
    MailApp.sendEmail({
      to: email, subject: subject, name: 'VYLE',
      htmlBody: vyleEmail_('REFERRAL REWARD', 'Thank you, ' + first + '.',
        ['<b>' + newName + '</b> just joined VYLE through you.',
         'Your reward: <b>' + REFERRAL_REWARD + '</b>. Nothing to do, we apply it for you.',
         'Keep sharing your link from your portal. Every business that joins gives you another reward.'],
        'OPEN MY PORTAL', 'https://vylelb.com/portal/'),
      body: 'Thank you, ' + first + '. ' + newName + ' just joined VYLE through you. Your reward: ' + REFERRAL_REWARD + '. Nothing to do, we apply it for you. Peter, VYLE'
    });
    t.sh.getRange(r + 1, iRw + 1).setValue('Sent to ' + refName + ' ' + Utilities.formatDate(new Date(), 'Asia/Beirut', 'yyyy-MM-dd'));
    logEmail_('Referral reward', refName, email, subject);
  }
}


/* ---------- Partners: non-clients who refer a business get a cash commission ---------- */
/* Tab "Partners": Partner Name | Phone | Email | Referral Code | Link | Businesses Joined |
   Commission Earned ($) | Commission Paid ($) | Balance to Pay ($) | Notes.
   When a business whose "Referred By" is a partner's code (or name) becomes active, the partner
   earns PARTNER_RATE of that client's package price: it is added to Commission Earned, Businesses
   Joined goes up by one, and the partner gets an email if they have one. Peter pays them and
   types the amount in Commission Paid; Balance to Pay updates itself. */
const PARTNER_RATE = 0.20;
const PARTNERS_SHEET = 'Partners';

function partnerCodes_() {
  const sh = SpreadsheetApp.getActive().getSheetByName(PARTNERS_SHEET);
  if (!sh) return [];
  return sh.getDataRange().getValues().slice(1).map(function (r) { return String(r[3]).trim().toLowerCase(); }).filter(String);
}

// Returns the text for the client's "Referral Reward" cell, or '' if no partner matches.
function partnerCommission_(by, clientRow, c) {
  const sh = SpreadsheetApp.getActive().getSheetByName(PARTNERS_SHEET);
  if (!sh) return '';
  const rows = sh.getDataRange().getValues();
  for (let r = 1; r < rows.length; r++) {
    const code = String(rows[r][3]).trim().toLowerCase();
    if (!(code && code === by) && refKey_(rows[r][0]) !== by) continue;
    const price = Number(String(clientRow[c('Price ($)')]).replace(/[^0-9.]/g, '')) || 0;
    const amount = Math.round(price * PARTNER_RATE * 100) / 100;
    const name = String(rows[r][0]).trim();
    sh.getRange(r + 1, 6).setValue((Number(rows[r][5]) || 0) + 1);
    sh.getRange(r + 1, 7).setValue((Number(rows[r][6]) || 0) + amount);
    const newName = String(clientRow[c('Client Name')]).trim();
    const email = clean_(rows[r][2]);
    if (validEmail_(email) && amount > 0) {
      const first = name.split(' ')[0] || 'there';
      const subject = 'You earned $' + amount + ' with VYLE';
      MailApp.sendEmail({
        to: email, subject: subject, name: 'VYLE',
        htmlBody: vyleEmail_('PARTNER COMMISSION', 'Thank you, ' + first + '.',
          ['<b>' + newName + '</b> just joined VYLE through your link.',
           'Your commission: <b>$' + amount + '</b> (' + Math.round(PARTNER_RATE * 100) + '% of their package). We will be in touch to pay you.',
           'Keep sharing your link: <b>vylelb.com/?ref=' + code + '</b>'], '', ''),
        body: 'Thank you, ' + first + '. ' + newName + ' just joined VYLE through your link. Your commission: $' + amount + '. We will be in touch to pay you. Your link: vylelb.com/?ref=' + code
      });
      logEmail_('Partner commission', name, email, subject);
    }
    return 'Commission $' + amount + ' to ' + name + ' (partner) ' + Utilities.formatDate(new Date(), 'Asia/Beirut', 'yyyy-MM-dd');
  }
  return '';
}


/* ---------- Instant partner sign-up from the website's Refer & earn popup ---------- */
/* Anyone can get a personal referral link on the spot: name + WhatsApp number (+ optional email).
   They are added to the Partners tab, Peter gets an email, and the link is returned right away.
   The same phone number always gets the same link back. */
function partnerJoin_(b) {
  if (String(b.hp || '')) return { ok: true, code: 'vyle' };                 // bot trap: pretend it worked
  const name = String(b.name || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 60);
  const phone = String(b.phone || '').replace(/[^\d+]/g, '');
  const email = clean_(b.email);
  if (name.length < 2) return { ok: false, error: 'name' };
  if (phone.replace(/\D/g, '').length < 7 || phone.replace(/\D/g, '').length > 15) return { ok: false, error: 'phone' };
  if (email && !validEmail_(email)) return { ok: false, error: 'email' };
  const cache = CacheService.getScriptCache();
  const g = Number(cache.get('pj:all') || 0);
  if (g >= 30) return { ok: false, error: 'busy' };
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const ss = SpreadsheetApp.getActive();
    const sh = ss.getSheetByName(PARTNERS_SHEET);
    if (!sh) return { ok: false, error: 'server' };
    const rows = sh.getRange(1, 1, Math.max(sh.getLastRow(), 1), 10).getValues();
    const digits = phone.replace(/\D/g, '').slice(-8);
    let last = 1;
    for (let r = 1; r < rows.length; r++) {
      if (String(rows[r][0]).trim()) last = r + 1;
      if (digits && String(rows[r][1]).replace(/\D/g, '').slice(-8) === digits && String(rows[r][3]).trim())
        return { ok: true, code: String(rows[r][3]).trim().toLowerCase(), existing: true };
    }
    const taken = partnerCodes_();
    try { const t = clientRows_(); const ic = t.c('Referral Code'); if (ic >= 0) t.rows.slice(1).forEach(function (r) { taken.push(String(r[ic]).trim().toLowerCase()); }); } catch (e) {}
    const base = refSlug_(name.split(' ')[0]) || 'partner';
    let code = base, n = 2;
    while (taken.indexOf(code) >= 0) code = base + n++;
    const row = last + 1;
    sh.getRange(row, 1, 1, 4).setValues([[safeCell_(name), "'" + phone, email, code]]);
    sh.getRange(row, 10).setValue('Joined from the website ' + Utilities.formatDate(new Date(), 'Asia/Beirut', 'yyyy-MM-dd'));
    cache.put('pj:all', String(g + 1), 3600);
    const link = 'https://vylelb.com/?ref=' + code;
    try {
      MailApp.sendEmail({ to: Session.getEffectiveUser().getEmail(), name: 'VYLE website', subject: 'New referral partner: ' + name,
        htmlBody: vyleEmail_('NEW PARTNER', name + ' joined Refer & earn.', ['WhatsApp: <b>' + phone + '</b>' + (email ? '<br>Email: ' + email : ''), 'Their link: <b>' + link.replace('https://', '') + '</b>', 'They are in the Partners tab. They earn 20% of the first package of each business that signs through their link.'], '', '') });
      logEmail_('New partner', name, Session.getEffectiveUser().getEmail(), 'New referral partner: ' + name);
      if (email) MailApp.sendEmail({ to: email, name: 'VYLE', subject: 'Your VYLE referral link',
        htmlBody: vyleEmail_('REFER & EARN', 'Here is your link, ' + (name.split(' ')[0]) + '.', ['<b>' + link.replace('https://', '') + '</b>', 'Send it to any business that needs content. When they start a paid VYLE package, you get 20% of it in cash. Once per business, after they pay.'], 'VISIT VYLE', 'https://vylelb.com') });
    } catch (e) { Logger.log('partner mail: ' + e); }
    return { ok: true, code: code };
  } finally { lock.releaseLock(); }
}

/* ---------- package builder log ---------- */
// Every package someone builds on the website (or asks for in the portal) is saved here,
// so we can see how many videos people want and what kind.
const BUILDS_SHEET = 'Package Builds';
const BUILD_TYPES = { edited: 'Edited videos', ai_video: 'AI videos', ai_image: 'AI images' };
function packageBuilt_(b) {
  const n = Math.round(Number(b.videos));
  if (!(n >= 1 && n <= 30)) return { ok: false, error: 'bad' };
  const cache = CacheService.getScriptCache();
  const g = Number(cache.get('pb:all') || 0);
  if (g >= 300) return { ok: true };                                    // quietly ignore floods
  const types = (Array.isArray(b.types) ? b.types : []).map(function (t) { return BUILD_TYPES[t]; }).filter(Boolean).join(', ');
  const plan = ['Starter', 'Growth', 'Pro'].indexOf(String(b.plan)) >= 0 ? String(b.plan) : '';
  const portal = b.source === 'portal';
  const when = portal ? (b.when === 'monthly' ? 'Every month (upgrade)' : 'This month only') : '';
  const ref = String(b.ref || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20);
  let client = '';
  if (portal && b.token) {
    const email = cache.get('t:' + b.token);
    if (email) { try { const c = findClient_(email); client = (c && c.name) || email; } catch (e) { client = email; } }
  }
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const ss = SpreadsheetApp.getActive();
    let sh = ss.getSheetByName(BUILDS_SHEET);
    if (!sh) {
      sh = ss.insertSheet(BUILDS_SHEET);
      sh.getRange(1, 1, 1, 9).setValues([['Date', 'Where', 'Language', 'Videos / month', 'What they need', 'Started from', 'Extra or upgrade', 'Referred by', 'Client']]).setFontWeight('bold');
      sh.setFrozenRows(1);
    }
    sh.appendRow([Utilities.formatDate(new Date(), 'Asia/Beirut', 'yyyy-MM-dd HH:mm'), portal ? 'Client portal' : 'Website',
      b.lang === 'ar' ? 'Arabic' : 'English', n, types, plan ? plan + ' package' : (portal ? '' : 'Build my package'), when, ref, safeCell_(client)]);
    cache.put('pb:all', String(g + 1), 3600);
  } finally { lock.releaseLock(); }
  return { ok: true };
}

/* ---------- approvals ---------- */
// A client presses "Approve" on a finished video in the portal: it is saved in the Approvals tab
// (a written record that they accepted the work) and VYLE gets an email.
const APPROVALS_SHEET = 'Approvals';
function approvalsSheet_() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(APPROVALS_SHEET);
  if (!sh) {
    sh = ss.insertSheet(APPROVALS_SHEET);
    sh.getRange(1, 1, 1, 5).setValues([['Approved on', 'Client', 'Client Email', 'Video', 'File ID']]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}
function approvalsFor_(email) {
  const map = {};
  try {
    const sh = SpreadsheetApp.getActive().getSheetByName(APPROVALS_SHEET);
    if (!sh || sh.getLastRow() < 2) return map;
    sh.getRange(2, 1, sh.getLastRow() - 1, 5).getValues().forEach(function (r) {
      if (String(r[2]).trim().toLowerCase() === email && r[4]) map[String(r[4])] = r[0] instanceof Date ? Utilities.formatDate(r[0], 'Asia/Beirut', 'yyyy-MM-dd') : String(r[0]).slice(0, 10);
    });
  } catch (e) {}
  return map;
}
function approve_(b) {
  if (!b.token) return { ok: false, error: 'signed_out' };
  const email = CacheService.getScriptCache().get('t:' + b.token);
  if (!email) return { ok: false, error: 'signed_out' };
  const client = findClient_(email);
  if (!client) return { ok: false, error: 'signed_out' };
  const id = String(b.id || '');
  if (!/^[A-Za-z0-9_-]{10,}$/.test(id)) return { ok: false, error: 'bad' };
  const m = String(client.drive || '').match(/folders\/([A-Za-z0-9_-]+)/);
  if (!m) return { ok: false, error: 'bad' };
  // Only a video that sits in this client's own Final Delivery folder can be approved.
  let file, mine = false;
  try { file = DriveApp.getFileById(id); const ps = file.getParents(); while (ps.hasNext()) if (ps.next().getId() === m[1]) mine = true; } catch (e) {}
  if (!mine) return { ok: false, error: 'bad' };
  const done = approvalsFor_(email);
  if (done[id]) return { ok: true, approved: done[id] };
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  const today = Utilities.formatDate(new Date(), 'Asia/Beirut', 'yyyy-MM-dd');
  const name = file.getName().replace(/\.[^.]+$/, '');
  try {
    approvalsSheet_().appendRow([Utilities.formatDate(new Date(), 'Asia/Beirut', 'yyyy-MM-dd HH:mm'), safeCell_(client.name), email, safeCell_(name), id]);
  } finally { lock.releaseLock(); }
  try {
    const me = Session.getEffectiveUser().getEmail();
    MailApp.sendEmail({ to: me, name: 'VYLE portal', subject: client.name + ' approved "' + name + '"',
      htmlBody: vyleEmail_('APPROVED', client.name + ' approved a video.', ['<b>' + name + '</b>', 'Approved in the client portal on ' + today + '. It is saved in the Approvals tab of the client tracker.'], '', '') });
    logEmail_('Video approved', client.name, me, client.name + ' approved "' + name + '"');
  } catch (e) { Logger.log('approve mail: ' + e); }
  return { ok: true, approved: today };
}

/* ---------- Shop (shop.vylelb.com): email the buyer their download ---------- */
/* The shop's server calls this once a Whop payment is confirmed as paid.
   Every payment is emailed once only, and logged in the "Shop Orders" tab. */
const SHOP_KEY = 'SET_IN_APPS_SCRIPT'; // the real key lives only in the Apps Script editor (this file is public)
const SHOP_PRODUCTS = {
  prod_57TSypALmZUab: {
    name: 'VYLE Sound FX Pack Vol. 1', nameAr: 'VYLE Sound FX Pack Vol. 1',
    link: 'https://drive.google.com/drive/folders/1urF5xsqqpMTb6DixJ-Y43ItJXsK12AU7?usp=sharing',
    info: '1,000 sounds in 12 folders, MP3 320 kbps.', infoAr: '1,000 صوت في 12 مجلداً بصيغة MP3 بجودة 320 kbps.',
    ready: 'Your sounds are ready', readyAr: 'أصواتك جاهزة',
    save: 'Download the folders and save them to your computer.', saveAr: 'حمّل المجلدات واحفظها على جهازك.',
    licence: 'use the sounds in your own and client work, including monetised content. Don\'t resell, share or give away the sounds themselves.',
    licenceAr: 'استخدم الأصوات في أعمالك وأعمال عملائك، بما في ذلك المحتوى الذي يحقق دخلاً. لا تُعِد بيع الأصوات نفسها ولا تشاركها.'
  },
  prod_HTH877elQOlMg: {
    name: 'VYLE Luxury Clips Pack', nameAr: 'VYLE Luxury Clips Pack',
    link: 'https://drive.google.com/drive/folders/1Q_JGf_NB3AyUw67JFCPAh7Hi5pew0sCa?usp=sharing',
    info: '15,000+ luxury clips plus a Canva crash course.', infoAr: 'أكثر من 15,000 مقطع فاخر مع دورة Canva مكثّفة.',
    ready: 'Your clips are ready', readyAr: 'مقاطعك جاهزة',
    save: 'Open the access guide in the folder to get the clips and the course.', saveAr: 'افتح دليل الوصول داخل المجلد لتحصل على المقاطع والدورة.',
    licence: 'use the clips in your own and client work, including monetised content. Don\'t resell, share or give away the clips themselves.',
    licenceAr: 'استخدم المقاطع في أعمالك وأعمال عملائك، بما في ذلك المحتوى الذي يحقق دخلاً. لا تُعِد بيع المقاطع نفسها ولا تشاركها.'
  }
};
const SHOP_SHEET = 'Shop Orders';

function shopOrder_(b) {
  if (String(b.key || '') !== SHOP_KEY) return { ok: false, error: 'unknown' };
  const pay = String(b.payment || '').trim();
  if (!/^pay_[A-Za-z0-9]+$/.test(pay)) return { ok: false, error: 'payment' };
  const prod = SHOP_PRODUCTS[String(b.product || '')];
  if (!prod) return { ok: false, error: 'product' };
  const email = clean_(b.email);
  if (!email || !validEmail_(email)) return { ok: false, error: 'email' };
  const ar = b.lang === 'ar';
  const name = String(b.name || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 60);
  const first = name.split(' ')[0];
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const ss = SpreadsheetApp.getActive();
    let sh = ss.getSheetByName(SHOP_SHEET);
    if (!sh) {
      sh = ss.insertSheet(SHOP_SHEET);
      sh.appendRow(['Date', 'Payment', 'Product', 'Buyer', 'Email', 'Amount', 'Language', 'Download email', 'Meta']);
      sh.setFrozenRows(1);
    }
    const ids = sh.getRange(1, 2, Math.max(sh.getLastRow(), 1), 1).getValues().map(function (r) { return String(r[0]); });
    if (ids.indexOf(pay) >= 0) return { ok: true, already: true };
    const amount = b.amount ? String(b.amount) + ' ' + String(b.currency || 'USD').toUpperCase() : '';
    sh.appendRow([Utilities.formatDate(new Date(), 'Asia/Beirut', 'yyyy-MM-dd HH:mm'), pay, prod.name, safeCell_(name), email, amount, ar ? 'Arabic' : 'English', 'Sending']);
    const row = sh.getLastRow();
    let sent = 'Sent';
    try {
      const subject = ar ? 'تحميلك من VYLE: ' + prod.nameAr : 'Your VYLE download: ' + prod.name;
      let html = ar
        ? vyleEmail_('متجر VYLE', prod.readyAr + (first ? '، ' + first : '') + '.', [
            'شكراً لشرائك <b>' + prod.nameAr + '</b>.',
            prod.infoAr + ' ' + prod.saveAr,
            '<b>الرخصة:</b> ' + prod.licenceAr,
            'تحتاج مساعدة؟ رُدّ على هذا البريد.'
          ], 'افتح مجلد التحميل', prod.link)
        : vyleEmail_('VYLE SHOP', prod.ready + (first ? ', ' + first : '') + '.', [
            'Thank you for buying the <b>' + prod.name + '</b>.',
            prod.info + ' ' + prod.save,
            '<b>Licence:</b> ' + prod.licence,
            'Need help? Just reply to this email.'
          ], 'OPEN THE DOWNLOAD FOLDER', prod.link);
      if (ar) html = '<div dir="rtl" style="text-align:right">' + html + '</div>';
      MailApp.sendEmail({ to: email, name: 'VYLE', replyTo: 'info.vyle.lb@gmail.com', subject: subject, htmlBody: html });
      logEmail_('Shop download', name || email, email, subject);
    } catch (e) { sent = 'Failed: ' + e; Logger.log('shop mail: ' + e); }
    sh.getRange(row, 8).setValue(sent);
    try {
      const me = Session.getEffectiveUser().getEmail();
      MailApp.sendEmail({ to: me, name: 'VYLE shop', subject: 'New shop sale: ' + prod.name + (amount ? ' (' + amount + ')' : ''),
        htmlBody: vyleEmail_('NEW SALE', prod.name + ' sold.', ['Buyer: <b>' + (name || '—') + '</b><br>Email: ' + email + (amount ? '<br>Amount: ' + amount : ''), 'Download email: ' + sent + '. Every sale is in the Shop Orders tab.'], '', '') });
    } catch (e) { Logger.log('shop notify: ' + e); }
    try { sh.getRange(row, 9).setValue(metaPurchase_(b, pay, prod, email, name)); } catch (e) { Logger.log('meta capi: ' + e); }
    return { ok: sent === 'Sent' };
  } finally { lock.releaseLock(); }
}

// Sends the sale to Meta (Conversions API) so ads count purchases the browser pixel misses.
// Needs the Script Property CAPI_TOKEN (Events Manager > Data source > Settings > Conversions API > Generate access token).
// event_id is the Whop payment id, the same id the shop's browser pixel sends, so Meta counts the sale once.
const META_PIXEL = '1663689204719617';
function metaPurchase_(b, pay, prod, email, name) {
  if (String(b.internal || '') === '1') return 'Meta: skipped (VYLE device)';
  const token = PropertiesService.getScriptProperties().getProperty('CAPI_TOKEN');
  if (!token) return 'Meta: no token';
  const h = function (v) {
    v = String(v || '').trim().toLowerCase();
    if (!v) return undefined;
    return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, v, Utilities.Charset.UTF_8)
      .map(function (x) { return ('0' + (x & 0xff).toString(16)).slice(-2); }).join('');
  };
  const noEmail = /^NO BUYER EMAIL/.test(String(name || ''));
  const first = noEmail ? '' : String(name || '').split(' ')[0];
  const user = noEmail ? {} : { em: [h(email)] };
  if (first) user.fn = [h(first)];
  if (b.uid) user.external_id = [h(b.uid)];
  if (b.ip) user.client_ip_address = String(b.ip);
  if (b.ua) user.client_user_agent = String(b.ua);
  if (b.fbp) user.fbp = String(b.fbp);
  if (b.fbc) user.fbc = String(b.fbc);
  const value = Number(b.amount) || 0;
  const ev = {
    event_name: 'Purchase', event_time: Math.floor(Date.now() / 1000), event_id: pay, action_source: 'website',
    event_source_url: String(b.url || 'https://shop.vylelb.com/'), user_data: user,
    custom_data: { value: value, currency: String(b.currency || 'USD').toUpperCase(), content_ids: [String(b.product)], content_type: 'product', content_name: prod.name }
  };
  const r = UrlFetchApp.fetch('https://graph.facebook.com/v21.0/' + META_PIXEL + '/events?access_token=' + encodeURIComponent(token), {
    method: 'post', contentType: 'application/json', payload: JSON.stringify(b.testCode ? { data: [ev], test_event_code: String(b.testCode) } : { data: [ev] }), muteHttpExceptions: true
  });
  const code = r.getResponseCode();
  if (code !== 200) Logger.log('meta capi ' + code + ': ' + r.getContentText().slice(0, 300));
  return code === 200 ? 'Meta: sent' : 'Meta: error ' + code;
}

