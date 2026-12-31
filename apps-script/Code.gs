// Simpan API key di Project Settings > Script Properties: GEMINI_API_KEY
// (opsional) GEMINI_MODEL untuk mengganti model.

function doGet(e) {
  var p = (e && e.parameter) || {};
  if (!p.prompt) return reply_({ status: 'success', reply: 'Asisten AI aktif.' });
  return jawab_(p.prompt);
}

function doPost(e) {
  try {
    var body = JSON.parse(e.postData.contents);
    return jawab_(body.prompt);
  } catch (err) {
    return reply_({ status: 'error', message: 'Body harus JSON: {"prompt":"..."}' });
  }
}

function jawab_(prompt) {
  try {
    if (!prompt) throw new Error('Prompt kosong.');
    var props = PropertiesService.getScriptProperties();
    var key = props.getProperty('GEMINI_API_KEY');
    if (!key) throw new Error('GEMINI_API_KEY belum diisi di Script Properties.');
    var model = props.getProperty('GEMINI_MODEL') || 'gemini-3.6-flash';

    var res = UrlFetchApp.fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent',
      {
        method: 'post',
        contentType: 'application/json',
        headers: { 'x-goog-api-key': key },
        payload: JSON.stringify({ contents: [{ parts: [{ text: String(prompt) }] }] }),
        muteHttpExceptions: true
      }
    );
    var data = JSON.parse(res.getContentText());
    if (res.getResponseCode() !== 200) {
      throw new Error((data.error && data.error.message) || 'Gemini HTTP ' + res.getResponseCode());
    }
    var parts = (((data.candidates || [])[0] || {}).content || {}).parts || [];
    var text = parts.filter(function (x) { return !x.thought; })
                    .map(function (x) { return x.text || ''; }).join('').trim();
    if (!text) throw new Error('Gemini tidak mengembalikan jawaban.');
    return reply_({ status: 'success', reply: text });
  } catch (err) {
    return reply_({ status: 'error', message: err.message });
  }
}

function reply_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
