const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function backend() {
  const rows = [['id', 'created', 'artist', 'title', 'place', 'location', 'displayFile', 'thumbnailFile', 'status']];
  const files = new Map();
  let next = 0;
  const sheet = { getDataRange: () => ({ getDisplayValues: () => rows }), appendRow: row => rows.push(row) };
  const context = {
    console: { error() {} },
    PropertiesService: { getScriptProperties: () => ({ getProperty: key => key }) },
    SpreadsheetApp: { openById: () => ({ getSheetByName: () => sheet }), flush() {} },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: text => ({ setMimeType: () => JSON.parse(text) }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, hasLock: () => true, releaseLock() {} }) },
    Utilities: {
      base64Decode: value => [...Buffer.from(value, 'base64')],
      base64Encode: bytes => Buffer.from(bytes).toString('base64'),
      newBlob: (bytes, type) => ({ bytes, type, setName() { return this; }, getBytes() { return this.bytes; } }),
    },
    DriveApp: {
      getFileById: id => files.get(id),
      getFolderById: () => ({ createFile(blob) { const id = String(++next); const file = { getId: () => id, getMimeType: () => blob.type, getBlob: () => blob, setTrashed() { files.delete(id); } }; files.set(id, file); return file; } }),
    },
  };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync('google-apps-script/Code.gs', 'utf8'), context);
  const image = 'data:image/jpeg;base64,' + Buffer.from([255, 216, 255, ...Array(30).fill(0)]).toString('base64');
  const valid = { id: '12345678-1234-1234-1234-123456789012', artist: 'Artist', title: 'Sketch', place: 'Cafe', location: '', image, display: image, consent: true, website: '' };
  return { context, rows, files, valid, post: input => context.doPost({ postData: { contents: JSON.stringify(input) } }) };
}

test('successful anonymous submission, list, detail, and idempotent retry', () => {
  const b = backend();
  assert.equal(b.post(b.valid).ok, true);
  assert.equal(b.rows.length, 2);
  assert.equal(b.files.size, 2);
  assert.equal(b.context.doGet({ parameter: { action: 'list' } }).artworks[0].artist, 'Artist');
  assert.equal(b.context.doGet({ parameter: { action: 'image', id: b.valid.id } }).image, b.valid.image);
  assert.equal(b.post(b.valid).ok, true);
  assert.equal(b.rows.length, 2);
  assert.equal(b.files.size, 2);
});

test('hidden artwork disappears from list and cannot be requested or republished by retry', () => {
  const b = backend(); b.post(b.valid); b.rows[1][8] = 'hidden';
  assert.equal(b.context.doGet({ parameter: {} }).artworks.length, 0);
  assert.equal(b.context.doGet({ parameter: { action: 'image', id: b.valid.id } }).ok, false);
  assert.equal(b.post(b.valid).ok, false);
});

test('rejects missing consent, honeypot, oversized and spoofed image, and invalid location', () => {
  for (const change of [{ consent: false }, { website: 'spam' }, { display: 'x'.repeat(700000) }, { image: 'data:image/jpeg;base64,' + Buffer.alloc(40).toString('base64') }, { location: '99.00, 180.00' }, { artist: '' }]) {
    const b = backend(); assert.equal(b.post({ ...b.valid, ...change }).ok, false); assert.equal(b.rows.length, 1); assert.equal(b.files.size, 0);
  }
});

test('enforces daily storage cap but still allows retry of an existing submission', () => {
  const b = backend(); b.context.DAILY_LIMIT = 1;
  assert.equal(b.post(b.valid).ok, true);
  assert.equal(b.post(b.valid).ok, true);
  assert.equal(b.post({ ...b.valid, id: '22345678-1234-1234-1234-123456789012' }).ok, false);
  assert.equal(b.files.size, 2);
});

test('escapes spreadsheet formula input', () => {
  const b = backend(); assert.equal(b.post({ ...b.valid, artist: '=1+1' }).ok, true);
  assert.equal(b.rows[1][2], "'=1+1");
});

test('persists public country and keeps older submissions compatible', () => {
  const b = backend();
  assert.equal(b.post({ ...b.valid, country: 'Sri Lanka' }).artwork.country, 'Sri Lanka');
  assert.equal(b.context.doGet({ parameter: {} }).artworks[0].country, 'Sri Lanka');
  delete b.rows[1][9];
  assert.equal(b.context.doGet({ parameter: {} }).artworks[0].country, '');
  assert.equal(backend().post({ ...b.valid, country: 'x'.repeat(61) }).ok, false);
});
