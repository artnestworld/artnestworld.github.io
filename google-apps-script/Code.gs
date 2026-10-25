/* Standalone Google Apps Script. Run setup() once, then deploy as a web app.
 * Keep the spreadsheet and Drive folder private. Only this script reads them.
 * This small-gallery prototype serves encoded images, not public Drive links.
 */
var HEADERS = ['id', 'created', 'artist', 'title', 'place', 'location', 'displayFile', 'thumbnailFile', 'status', 'country'];
var DAILY_LIMIT = 40;

function setup() {
  var properties = PropertiesService.getScriptProperties();
  if (properties.getProperty('SHEET_ID')) throw new Error('Already configured. Use the existing spreadsheet.');
  var book = SpreadsheetApp.create('ArtNestWorld — Your gallery');
  var sheet = book.getSheets()[0];
  sheet.setName('Artworks'); sheet.appendRow(HEADERS); sheet.setFrozenRows(1);
  sheet.getRange('A:J').setNumberFormat('@');
  var folder = DriveApp.createFolder('ArtNestWorld — Gallery images');
  properties.setProperties({ SHEET_ID: book.getId(), FOLDER_ID: folder.getId() });
  console.log('Manage artwork here: ' + book.getUrl());
}

// For an existing nine-column gallery, run once before accepting country fields.
function addCountryColumn() {
  var sheet = gallerySheet();
  sheet.getRange('J1').setValue('country');
  sheet.getRange('J:J').setNumberFormat('@');
}

function gallerySheet() {
  var id = PropertiesService.getScriptProperties().getProperty('SHEET_ID');
  if (!id) throw new Error('Gallery setup is incomplete.');
  return SpreadsheetApp.openById(id).getSheetByName('Artworks');
}

function json(value) { return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON); }
function clean(value, length) {
  if (typeof value !== 'string') throw new Error('Please complete the artwork details.');
  var text = value.trim();
  if (text.length > length || /[\x00-\x1f]/.test(text)) throw new Error('Please shorten the artwork details.');
  return text;
}
function sheetText(value) { return /^[=+\-@']/.test(value) ? "'" + value : value; }
function imageBlob(value, limit) {
  if (typeof value !== 'string' || value.length > Math.ceil(limit * 4 / 3) + 100) throw new Error('Image is too large.');
  var match = /^data:image\/(webp|jpeg);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match) throw new Error('Only optimized JPG or WebP images are accepted.');
  var bytes = Utilities.base64Decode(match[2]);
  if (bytes.length < 20 || bytes.length > limit) throw new Error('Invalid image size.');
  var b = bytes.map(function(n) { return n & 255; });
  var valid = match[1] === 'jpeg' ? b[0] === 255 && b[1] === 216 && b[2] === 255 :
    b[0] === 82 && b[1] === 73 && b[2] === 70 && b[3] === 70 && b[8] === 87 && b[9] === 69 && b[10] === 66 && b[11] === 80;
  if (!valid) throw new Error('The image format could not be verified.');
  return Utilities.newBlob(bytes, 'image/' + match[1]);
}
function imageData(id) {
  var file = DriveApp.getFileById(id);
  return 'data:' + file.getMimeType() + ';base64,' + Utilities.base64Encode(file.getBlob().getBytes());
}
function artwork(row) {
  return { id: row[0], created: row[1], artist: row[2], title: row[3], place: [row[4], row[5]].filter(Boolean).join(' · '), country: row[9] || '', image: imageData(row[7]) };
}

function doGet(e) {
  try {
    var parameters = e && e.parameter || {};
    var rows = gallerySheet().getDataRange().getDisplayValues().slice(1);
    if (parameters.action === 'image') {
      var row = rows.find(function(r) { return r[0] === parameters.id && r[8] === 'visible'; });
      if (!row) return json({ ok: false, error: 'Artwork is unavailable.' });
      return json({ ok: true, image: imageData(row[6]) });
    }
    var visible = rows.filter(function(r) { return r[8] === 'visible'; }).reverse().slice(0, 24);
    return json({ ok: true, artworks: visible.map(artwork) });
  } catch (err) {
    console.error(err);
    return json({ ok: false, error: 'The gallery is temporarily unavailable. Please try again later.' });
  }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  var files = [];
  var saved = false;
  try {
    if (!e || !e.postData || e.postData.contents.length > 690000) throw new Error('Submission is too large.');
    var input = JSON.parse(e.postData.contents);
    if (input.website || input.consent !== true) throw new Error('Please confirm you have permission to share this artwork.');
    var id = clean(input.id, 36);
    if (!/^[a-f0-9-]{36}$/.test(id)) throw new Error('Please select your image again.');
    var artist = clean(input.artist, 60), title = clean(input.title, 100), place = clean(input.place, 80), location = clean(input.location, 40);
    var country = clean(input.country === undefined ? '' : input.country, 60);
    if (!artist || !title) throw new Error('Please add your name and artwork title.');
    if (location) {
      if (!/^-?\d{1,3}\.\d{2}, -?\d{1,3}\.\d{2}$/.test(location)) throw new Error('Invalid location.');
      var coordinates = location.split(', ').map(Number);
      if (Math.abs(coordinates[0]) > 90 || Math.abs(coordinates[1]) > 180) throw new Error('Invalid location.');
    }
    var display = imageBlob(input.display, 450000), thumbnail = imageBlob(input.image, 55000);
    if (!lock.tryLock(10000)) throw new Error('The wall is busy. Please try again shortly.');
    var sheet = gallerySheet();
    var rows = sheet.getDataRange().getDisplayValues().slice(1);
    var existing = rows.find(function(r) { return r[0] === id; });
    if (existing) {
      if (existing[8] !== 'visible') throw new Error('This submission is no longer available.');
      return json({ ok: true, artwork: artwork(existing) });
    }
    var today = new Date().toISOString().slice(0, 10);
    if (rows.filter(function(r) { return r[1].slice(0, 10) === today; }).length >= DAILY_LIMIT) throw new Error('The wall has reached today’s submission limit. Please come back tomorrow.');
    var folder = DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('FOLDER_ID'));
    var displayFile = folder.createFile(display.setName(id + '-display')); files.push(displayFile);
    var thumbFile = folder.createFile(thumbnail.setName(id + '-thumbnail')); files.push(thumbFile);
    var row = [id, new Date().toISOString(), artist, title, place, location, displayFile.getId(), thumbFile.getId(), 'visible', country];
    sheet.appendRow(row.map(sheetText)); SpreadsheetApp.flush(); saved = true;
    return json({ ok: true, artwork: artwork(row) });
  } catch (err) {
    if (!saved) files.forEach(function(file) { try { file.setTrashed(true); } catch (_) {} });
    console.error(err);
    var message = err && err.message || '';
    var safe = /^(Please |Image |Only |Invalid |The image |The wall |Submission |This submission )/.test(message);
    return json({ ok: false, error: safe ? message : 'Could not save your artwork. Please try again later.' });
  } finally { if (lock.hasLock()) lock.releaseLock(); }
}
