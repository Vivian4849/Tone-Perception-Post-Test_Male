// ==== Tone Test collector · POST-TEST build (2026-10-31) · paste into the NEW post-test spreadsheet's Apps Script, Ctrl+S, run authorize, then DEPLOY A NEW VERSION ====
/**
 * ============================================================================
 * Google Apps Script collector for the Mandarin Tone Perception Test
 * ----------------------------------------------------------------------------
 * Field names below are the SAME strings the page sends in its JSON payload,
 * so the sheet columns and the payload are one-to-one:
 *
 *   testType  testLabel  studentName  major  submittedAt
 *   nationality  yearsStudy  hsk
 *   session  listenDevice  answerDevice
 *   maxPlays  totalItems  scoredItems  correctCount  scorePercent
 *   question  shownAs  syllable  audioFile  response  responseLabel
 *   answerKey  answerKeyLabel  correct  result  playsUsed  timeSeconds
 *
 * One ITEM has two syllables, so each submission writes TWO rows per item
 * (one row per syllable). "totalItems" counts syllables / trials.
 *
 * "question" is the item's ORIGINAL position in config.js — stable even when
 * the page shuffles items. "shownAs" is where this student actually saw it.
 * Analyse per-item accuracy with "question" (or audioFile), never "shownAs".
 *
 * SETUP
 *  1. Open your Google Sheet. Extensions > Apps Script. Select all, delete,
 *     paste this file. Ctrl+S to save (the function list only refreshes after
 *     a save).
 *  2. In the function dropdown pick "authorize", then Run. Approve the
 *     permissions (Review permissions > account > Advanced > Go to project).
 *  3. Deploy > Manage deployments > pencil > Version: NEW VERSION > Deploy.
 *     (Editing the EXISTING deployment keeps the same /exec URL, so the page
 *     does not have to be changed.)
 *  4. Self-check in a browser:
 *       .../exec            -> {"ok":true, ...}       deployment is live
 *       .../exec?diag=1     -> which spreadsheet, which tabs, how many rows,
 *                              and the LAST upload error if one happened
 *       .../exec?probe=1    -> writes one throw-away row, reads it back and
 *                              deletes it. ok:true means the sheet side is
 *                              fine and the problem (if any) is on the page.
 *     If ?diag=1 shows a sign-in page, the deployment is NOT shared with
 *     "Anyone" — fix that in Manage deployments, it is the #1 cause of
 *     "the page says it sent, but the sheet stays empty".
 *
 *  NOTE: doPost is called by the web page. Running it by hand can never work
 *  ("empty request body") — use authorize() or open the /exec URL instead.
 *
 *  Tabs used:
 *    responses    one row per syllable (28 payload fields)
 *    submissions  one row per submission (16 envelope fields)
 *  POST-TEST build: data only — no menu, no summary tab.
 *  Belongs to its OWN spreadsheet and its OWN deployment. Never paste this
 *  over the pre-test project: the pre-test must stay exactly as it is.
 *  /exec answers {"ok":true,"version":8,"testBuild":"post",...} — use that
 *  to prove you are looking at the post-test deployment, not the pre-test.
 *
 *  Both tabs are created automatically, and any MISSING column is appended to
 *  row 1 automatically (e.g. if your sheet was made before "syllable" existed).
 *  Columns are matched by NAME, so order in the sheet does not matter.
 * ============================================================================
 */

/** Bumped whenever the column set changes, so /exec can prove which file is live. */
const FIELDS_REVISION = "2026-10-31 · POST build · 28 columns";

/** Leave "" to use the spreadsheet this script is bound to. */
const SHEET_ID = "";

const RESPONSES_SHEET = "responses";
const SUBMISSIONS_SHEET = "submissions";

const RESPONSE_HEADER = [
  "testType", "testLabel", "studentName", "major",
  "nationality", "yearsStudy", "hsk",
  "session", "listenDevice", "answerDevice", "submittedAt",
  "maxPlays", "totalItems", "scoredItems", "correctCount", "scorePercent",
  "question", "shownAs", "syllable", "audioFile", "response", "responseLabel",
  "answerKey", "answerKeyLabel", "correct", "result", "playsUsed", "timeSeconds"
];

const SUBMISSION_HEADER = [
  "testType", "testLabel", "studentName", "major",
  "nationality", "yearsStudy", "hsk",
  "session", "listenDevice", "answerDevice", "submittedAt",
  "maxPlays", "totalItems", "scoredItems", "correctCount", "scorePercent"
];

/** Written as real numbers, so SUM / sort / charts work straight away. */
const NUMERIC_KEYS = [
  "session", "maxPlays", "totalItems", "scoredItems", "correctCount", "scorePercent",
  "question", "shownAs", "syllable", "response", "answerKey", "correct", "playsUsed", "timeSeconds"
];

/** Remember the last N submission ids so a retried request cannot duplicate rows. */
const SEEN_KEY = "recent_sub_ids";
const SEEN_MAX = 60;

/** Temporary tab used by /exec?probe=1 — created, written, then deleted. */
const PROBE_TAB = "zz_tone_test_probe_DELETE_ME";

/** Where the last doPost failure is kept so ?diag=1 can report it later. */
const LAST_ERROR_KEY = "last_error";

/** How long a simultaneous submission waits for its turn to write (ms).
 *  Must stay comfortably below the page's 40 s request timeout. */
const LOCK_WAIT_MS = 25000;


/* ---------------------------------------------------------------------------
 *  Entry points
 * ------------------------------------------------------------------------- */

/**
 * Run this ONCE from the editor to grant permissions and create the tabs.
 * It also remembers WHICH spreadsheet to write to, so doPost keeps working even
 * when Google cannot work out the "active" spreadsheet inside a web app call.
 *
 * The remembered id is ALWAYS refreshed to the sheet this script is attached
 * to right now — that is what makes "I pasted the script into the new sheet"
 * actually take effect. (Before v7 it only remembered the id when none was
 * stored, so a script that had once been attached to an old sheet kept
 * writing to that old sheet forever.)
 */
function authorize() {
  var book = null;
  try { book = SpreadsheetApp.getActiveSpreadsheet(); } catch (err) { book = null; }

  var previous = null;
  try { previous = PropertiesService.getScriptProperties().getProperty("SHEET_ID"); } catch (err) { previous = null; }

  if (book) {
    PropertiesService.getScriptProperties().setProperty("SHEET_ID", book.getId());
  }

  book = resolveSpreadsheet();
  ensureSheet(book, RESPONSES_SHEET, RESPONSE_HEADER);
  ensureSheet(book, SUBMISSIONS_SHEET, SUBMISSION_HEADER);

  var msg = 'v8.1 · OK — connected to "' + book.getName() + '". Tabs ready: responses (' +
    RESPONSE_HEADER.length + ' columns), submissions (' + SUBMISSION_HEADER.length + ' columns).' +
    ' Sheet id: ' + book.getId() + '.';
  if (previous && previous !== book.getId()) {
    msg += ' (Was pointing at ' + previous + ' — now switched to this sheet.)';
  }
  Logger.log(msg);
  return msg;
}

/**
 * Run this ONLY if the script keeps writing to the wrong spreadsheet.
 * It forgets the remembered spreadsheet id, so the next authorize() / doPost
 * falls back to "the sheet this script is attached to".
 *
 * WHY IT MATTERS: authorize() remembers the spreadsheet id in
 * PropertiesService, and that memory WINS over the bound sheet. If this script
 * was ever authorized while attached to an OLD sheet, the memory keeps pointing
 * at the old sheet even after you move the script to a new one.
 */
function resetSheetId() {
  try {
    PropertiesService.getScriptProperties().deleteProperty("SHEET_ID");
    return "Forgotten the remembered spreadsheet id. Now run authorize() once.";
  } catch (err) {
    return "Could not reset: " + err;
  }
}

/**
 * Open the /exec URL in a browser to check that the deployment is live.
 *   /exec             -> is the deployment live, and which version
 *   /exec?diag=1      -> WHICH spreadsheet, which tabs, how many rows, last error
 *   /exec?probe=1     -> writes one throw-away row, reads it back, deletes it.
 *                        If probe=1 says ok, the sheet side is fine and any
 *                        problem left is on the page side.
 */
function doGet(e) {
  var p = (e && e.parameter) ? e.parameter : {};
  var flag = function (name) {
    if (!Object.prototype.hasOwnProperty.call(p, name)) return false;
    return !/^(0|false|no|off)$/i.test(String(p[name]));
  };

  if (flag("probe")) return json(probe());

  if (flag("diag")) return json(diagnostics());

  return json({
    ok: true,
    version: 8,
    testBuild: "post",
    fieldsRevision: FIELDS_REVISION,
    message: "Tone test endpoint is live. Add ?diag=1 to see which sheet it writes to, ?probe=1 to test a real write.",
    diagHint: "If you DID add ?diag=1 and still see this reply, the \"?diag=1\" part was lost on the way — " +
      "paste the whole link into the address bar again (or add &diag=1 if the URL already has a ?).",
    responsesHeader: RESPONSE_HEADER,
    submissionsHeader: SUBMISSION_HEADER
  });
}

/**
 * Called by the page with fetch(POST, text/plain body containing JSON).
 *
 * CONCURRENCY: a class of 15 finishes within the same minute, so several
 * requests arrive at once. Without a lock, Google Sheets can throw
 * "Service Spreadsheet is busy" or interleave two appends. Every write is
 * therefore serialised behind a script lock; the ones that arrive later wait
 * a few seconds instead of failing.
 */
function doPost(e) {
  var lock = null;
  try { lock = LockService.getScriptLock(); } catch (err) { lock = null; }

  var held = false;
  if (lock) {
    try { held = lock.tryLock(LOCK_WAIT_MS); } catch (err) { held = false; }
    if (!held) {
      // Hand it back to the page, which retries on its own. Losing a row is
      // worse than asking the student to wait a few more seconds.
      return json({
        ok: false, version: 8, busy: true, retryable: true,
        error: "The sheet is busy — several tests were submitted at the same moment. " +
          "Your page will retry automatically; the CSV has already been saved."
      });
    }
  }

  try {
    if (!e || !e.postData || !e.postData.contents) {
      throw new Error("Empty request body. This function is called by the web page — " +
        "open the /exec URL in a browser (add ?diag=1) instead of running doPost by hand.");
    }

    var payload = JSON.parse(e.postData.contents);
    var rows = Array.isArray(payload.responses) ? payload.responses : [];

    // A retried request must not create a second copy of the same submission.
    if (payload.subId && alreadySeen(String(payload.subId))) {
      return json({ ok: true, duplicate: true, rows: 0,
        message: "This submission was already stored — nothing written twice." });
    }

    var book = resolveSpreadsheet();
    var resSheet = ensureSheet(book, RESPONSES_SHEET, RESPONSE_HEADER);
    var subSheet = ensureSheet(book, SUBMISSIONS_SHEET, SUBMISSION_HEADER);

    var subRecord = {};
    Object.keys(payload).forEach(function (key) {
      if (key !== "responses") subRecord[key] = payload[key];
    });

    // Each response row only carries the trial fields (question, syllable,
    // response …). Copy the envelope onto every row so that the "responses"
    // tab is self-contained: one row really does say who, when and which test.
    var merged = rows.map(function (row) {
      var out = {};
      Object.keys(subRecord).forEach(function (key) { out[key] = subRecord[key]; });
      Object.keys(row).forEach(function (key) { out[key] = row[key]; });
      return out;
    });

    appendRecords(subSheet, readHeaders(subSheet), [subRecord]);
    appendRecords(resSheet, readHeaders(resSheet), merged);

    if (payload.subId) remember(String(payload.subId));
    clearLastError();

    return json({
      ok: true,
      version: 8,
      rows: rows.length,
      message: rows.length + " row(s) written",
      spreadsheet: book.getName(),
      responsesRows: resSheet.getLastRow(),
      submissionsRows: subSheet.getLastRow(),
      testType: payload.testType,
      studentName: payload.studentName
    });
  } catch (err) {
    var message = String(err && err.message ? err.message : err);
    // Remember it: the student's page may be closed before anyone reads the
    // red banner, but /exec?diag=1 will still show why the write failed.
    saveLastError(message, e);
    return json({ ok: false, version: 8, error: message });
  } finally {
    if (held && lock) { try { lock.releaseLock(); } catch (err2) { /* ignore */ } }
  }
}


/* ---------------------------------------------------------------------------
 *  Diagnostics — open /exec?diag=1
 * ------------------------------------------------------------------------- */

function diagnostics() {
  var out = { ok: true, version: 8, mode: "diag" };
  try {
    var book = resolveSpreadsheet();
    out.spreadsheetName = book.getName();
    out.spreadsheetId = book.getId();
    out.spreadsheetUrl = book.getUrl();
    out.allTabs = book.getSheets().map(function (s) { return s.getName(); });
    out.openThisUrl = "Open spreadsheetUrl above — the data goes to the tabs named below, NOT to \"Sheet1\".";

    // Which script project is answering at all? Useful when several projects
    // exist (e.g. the one you pasted into the OLD sheet is still deployed).
    try { out.scriptId = ScriptApp.getScriptId(); } catch (err) { out.scriptId = null; }
    if (out.scriptId) out.scriptUrl = "https://script.google.com/d/" + out.scriptId + "/edit";

    // Where did the target sheet id come from? A stale remembered id is the
    // classic reason "I moved the script but it still writes to the old sheet".
    var storedId = "";
    try { storedId = PropertiesService.getScriptProperties().getProperty("SHEET_ID") || ""; } catch (err) { storedId = ""; }
    var boundId = null;
    try { var active = SpreadsheetApp.getActiveSpreadsheet(); boundId = active ? active.getId() : null; } catch (err) { boundId = null; }

    out.storedSheetId = storedId || null;
    out.boundSheetId = boundId;
    out.sheetIdSource = SHEET_ID ? "SHEET_ID constant at the top of the file"
      : (storedId ? "remembered by authorize()" : "the spreadsheet this script is attached to");

    if (SHEET_ID && boundId && SHEET_ID !== boundId) {
      out.warning = "SHEET_ID in the file points at a different spreadsheet than the one this script is attached to. " +
        "Data goes to the SHEET_ID one.";
    } else if (!SHEET_ID && storedId && boundId && storedId !== boundId) {
      out.warning = "The script REMEMBERS spreadsheet " + storedId + " but is now attached to " + boundId +
        ". Run resetSheetId() then authorize() once to move it.";
    }

    var resSheet = findSheet(book, RESPONSES_SHEET);
    if (resSheet) {
      var heads = readHeaders(resSheet);
      out.responsesTab = {
        name: resSheet.getName(),
        rows: resSheet.getLastRow(),
        dataRows: Math.max(0, resSheet.getLastRow() - 1),
        headers: heads,
        missingColumns: RESPONSE_HEADER.filter(function (h) { return heads.indexOf(h) === -1; })
      };
    } else {
      out.responsesTab = null;
      out.note = 'No "' + RESPONSES_SHEET + '" tab yet — it is created on the first successful post.';
    }

    var subSheet = findSheet(book, SUBMISSIONS_SHEET);
    out.submissionsTab = subSheet
      ? { name: subSheet.getName(), rows: subSheet.getLastRow(), dataRows: Math.max(0, subSheet.getLastRow() - 1) }
      : null;

    out.recentSubIds = (function () {
      try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(SEEN_KEY) || "[]").length; }
      catch (err) { return 0; }
    })();

    // Can the remembered spreadsheet actually still be opened? If a sheet was
    // deleted (or trashed) after authorize() ran, every write fails while the
    // page may still say "submitted" — surface it here instead.
    if (storedId) {
      try { SpreadsheetApp.openById(storedId); out.storedSheetOpens = true; }
      catch (err4) { out.storedSheetOpens = false; }
    }
    try {
      var recovered = PropertiesService.getScriptProperties().getProperty("RECOVERED_FROM") || "";
      if (recovered) out.recoveredFrom = recovered;
    } catch (err5) { /* ignore */ }

    out.lastError = getLastError();
  } catch (err) {
    out.ok = false;
    out.error = String(err && err.message ? err.message : err);
    out.lastError = getLastError();
  }
  return out;
}


/* ---------------------------------------------------------------------------
 *  Probe — /exec?probe=1  (真实写一行，读回来，再删掉)
 * ------------------------------------------------------------------------- */

/**
 * Exercises the exact same code path doPost uses (ensureSheet + appendRecords)
 * inside a throw-away tab, so it can never touch your real data.
 * ok:true  -> the sheet side works; anything still failing is on the page side.
 * ok:false -> the error text is the real reason the page's upload fails.
 */
function probe() {
  var out = { ok: false, version: 8, mode: "probe" };
  var tab = null;
  try {
    var book = resolveSpreadsheet();
    out.spreadsheetName = book.getName();
    out.spreadsheetId = book.getId();
    out.spreadsheetUrl = book.getUrl();

    tab = findSheet(book, PROBE_TAB) || book.insertSheet(PROBE_TAB);
    out.tabCreated = true;

    ensureSheet(book, PROBE_TAB, RESPONSE_HEADER);
    var heads = readHeaders(tab);

    var dummy = { testType: "probe", studentName: "__probe__", submittedAt: new Date().toISOString(), question: 1, syllable: 1 };
    var startRow = tab.getLastRow() + 1;
    appendRecords(tab, heads, [dummy]);

    var got = tab.getRange(startRow, 1, 1, heads.length).getValues()[0];
    out.writtenRow = startRow;
    out.readBack = {};
    out.readBack.studentName = got[heads.indexOf("studentName")];
    out.readBack.testType = got[heads.indexOf("testType")];
    out.ok = String(out.readBack.studentName) === "__probe__";
    out.message = out.ok
      ? "Write test passed — the script can write to this spreadsheet. Any remaining problem is on the page side."
      : "The row was written but read back differently — check the tab manually before trusting it.";
  } catch (err) {
    out.ok = false;
    out.error = String(err && err.message ? err.message : err);
    out.message = "This is the real reason the page's upload fails.";
    saveLastError(out.error, null);
  }

  // Always clean up: the probe must leave nothing behind.
  try {
    if (tab) { resolveSpreadsheet().deleteSheet(tab); out.cleanedUp = true; }
  } catch (err) {
    out.cleanedUp = false;
    out.cleanupError = 'Could not delete the temporary "' + PROBE_TAB + '" tab — you can delete it by hand.';
  }
  return out;
}


/* ---------------------------------------------------------------------------
 *  Spreadsheet helpers
 * ------------------------------------------------------------------------- */

function resolveSpreadsheet() {
  var stored = "";
  try { stored = PropertiesService.getScriptProperties().getProperty("SHEET_ID") || ""; } catch (err) { stored = ""; }
  var id = SHEET_ID || stored;

  if (id) {
    try {
      return SpreadsheetApp.openById(id);
    } catch (openErr) {
      // The remembered sheet may have been deleted or thrown into the trash.
      // Try the sheet this script is attached to, and repair the memory if it works.
      var fallback = null;
      try { fallback = SpreadsheetApp.getActiveSpreadsheet(); } catch (err2) { fallback = null; }
      if (fallback && fallback.getId() !== id) {
        try {
          PropertiesService.getScriptProperties().setProperty("SHEET_ID", fallback.getId());
          PropertiesService.getScriptProperties().setProperty(
            "RECOVERED_FROM",
            id + " @ " + new Date().toISOString() + " — " +
            String(openErr && openErr.message ? openErr.message : openErr)
          );
        } catch (err3) { /* not fatal */ }
        return fallback;
      }
      throw new Error(
        'The spreadsheet this script remembers is gone: "' + id + '" cannot be opened — it was ' +
        'probably deleted or moved to the trash. Nothing can be written until it is fixed. ' +
        'FIX: open the spreadsheet you want to use > Extensions > Apps Script > run authorize() once. ' +
        'Detail: ' + String(openErr && openErr.message ? openErr.message : openErr)
      );
    }
  }

  var active = null;
  try { active = SpreadsheetApp.getActiveSpreadsheet(); } catch (err) { active = null; }
  if (active) return active;

  throw new Error("This script is not attached to a spreadsheet. Open the sheet > " +
    "Extensions > Apps Script, or put the spreadsheet id into SHEET_ID at the top.");
}

/** Exact name first, then a case-insensitive match ("Responses" vs "responses"). */
function findSheet(book, name) {
  var exact = book.getSheetByName(name);
  if (exact) return exact;
  var wanted = String(name).toLowerCase();
  var all = book.getSheets();
  for (var i = 0; i < all.length; i++) {
    if (String(all[i].getName()).toLowerCase() === wanted) return all[i];
  }
  return null;
}

function ensureSheet(book, name, header) {
  var sheet = findSheet(book, name);
  if (!sheet) sheet = book.insertSheet(name);

  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, header.length).setValues([header]);
    sheet.getRange(1, 1, 1, header.length).setFontWeight("bold");
    try { sheet.setFrozenRows(1); } catch (err) { /* not fatal */ }
    return sheet;
  }

  // A tab made by an older version may lack the newer columns. Append them so
  // no field is silently dropped (this is how "syllable" used to go missing).
  var current = readHeaders(sheet);
  var missing = header.filter(function (h) { return current.indexOf(h) === -1; });
  if (missing.length) {
    var startCol = current.length + 1;
    sheet.getRange(1, startCol, 1, missing.length).setValues([missing]);
    try { sheet.getRange(1, 1, 1, startCol + missing.length - 1).setFontWeight("bold"); } catch (err) { /* not fatal */ }
  }
  return sheet;
}

function readHeaders(sheet) {
  var lastCol = sheet.getLastColumn();
  if (lastCol < 1) return [];
  return sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(function (value) {
    return String(value).trim();
  });
}

function appendRecords(sheet, headers, records) {
  if (!records || !records.length) return 0;
  if (!headers || !headers.length) throw new Error('The "' + sheet.getName() + '" tab has no header row.');

  var values = records.map(function (record) {
    return headers.map(function (name) { return cellValue(record, name); });
  });

  var startRow = sheet.getLastRow() + 1;
  ensureCapacity(sheet, startRow + values.length - 1);
  sheet.getRange(startRow, 1, values.length, headers.length).setValues(values);
  return values.length;
}

function cellValue(record, name) {
  if (!record || !Object.prototype.hasOwnProperty.call(record, name)) return "";

  var value = record[name];
  if (value === null || value === undefined) return "";
  if (value === "") return "";

  if (NUMERIC_KEYS.indexOf(name) !== -1) {
    var num = Number(value);
    return isNaN(num) ? "" : num;
  }
  return String(value);
}

function ensureCapacity(sheet, neededRows) {
  var max = sheet.getMaxRows();
  if (max < neededRows) sheet.insertRowsAfter(max, Math.max(20, neededRows - max));
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}


/* ---------------------------------------------------------------------------
 *  Duplicate guard
 * ------------------------------------------------------------------------- */

function alreadySeen(subId) {
  try {
    var list = JSON.parse(PropertiesService.getScriptProperties().getProperty(SEEN_KEY) || "[]");
    return list.indexOf(subId) !== -1;
  } catch (err) {
    return false;
  }
}

function remember(subId) {
  try {
    var props = PropertiesService.getScriptProperties();
    var list = [];
    try { list = JSON.parse(props.getProperty(SEEN_KEY) || "[]"); } catch (err) { list = []; }
    list.push(subId);
    if (list.length > SEEN_MAX) list = list.slice(list.length - SEEN_MAX);
    props.setProperty(SEEN_KEY, JSON.stringify(list));
  } catch (err) { /* not fatal — a duplicate row is better than a lost one */ }
}


/* ---------------------------------------------------------------------------
 *  Last-error record — visible at /exec?diag=1
 * ------------------------------------------------------------------------- */

function saveLastError(message, e) {
  try {
    var info = {
      at: new Date().toISOString(),
      message: String(message),
      testType: (e && e.postData && e.postData.contents) ? "(payload received)" : "(no payload)"
    };
    PropertiesService.getScriptProperties().setProperty(LAST_ERROR_KEY, JSON.stringify(info));
  } catch (err) { /* ignore */ }
}

function getLastError() {
  try {
    var raw = PropertiesService.getScriptProperties().getProperty(LAST_ERROR_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (err) { return null; }
}

function clearLastError() {
  try { PropertiesService.getScriptProperties().deleteProperty(LAST_ERROR_KEY); } catch (err) { /* ignore */ }
}
