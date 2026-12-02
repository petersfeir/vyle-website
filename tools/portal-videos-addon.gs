/* ============================================================
   VYLE portal: "Your videos" add-on
   Paste this whole block at the BOTTOM of Code.gs, then add ONE
   line inside doPost (see step 2 in the instructions).
   ============================================================ */

// Lists the video files in the client's Final Delivery folder (newest first).
function videos_(token) {
  if (!token) return { ok: false, error: 'signed_out' };
  const email = CacheService.getScriptCache().get('t:' + token);
  if (!email) return { ok: false, error: 'signed_out' };
  const client = findClient_(email);
  if (!client) return { ok: false, error: 'signed_out' };

  const m = String(client.drive || '').match(/folders\/([A-Za-z0-9_-]+)/);
  if (!m) return { ok: true, videos: [] };

  const out = [];
  let files;
  try { files = DriveApp.getFolderById(m[1]).getFiles(); }
  catch (err) { return { ok: true, videos: [] }; }  // bad or missing folder link
  while (files.hasNext()) {
    const f = files.next();
    if (String(f.getMimeType()).indexOf('video/') !== 0) continue;
    // Lets the portal player show it. Only someone with the file's ID can find it.
    try {
      if (f.getSharingAccess() !== DriveApp.Access.ANYONE_WITH_LINK) {
        f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      }
    } catch (err) { /* keep going; client still sees it if signed in to Google */ }
    out.push({
      id: f.getId(),
      name: f.getName().replace(/\.[^.]+$/, ''),
      date: f.getDateCreated().toISOString()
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
