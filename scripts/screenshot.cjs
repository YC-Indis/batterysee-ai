// scripts/screenshot.cjs
const WebSocket = require('ws');
const fs = require('fs');
const http = require('http');

const CDP_PORT = 4021;
const TARGET_URL = 'http://127.0.0.1:5173';
const OUT_PATH = 'E:\\Battery overseas AI\\preview-screenshot.png';

async function newTab() {
  return new Promise((resolve, reject) => {
    http.request({
      host: '127.0.0.1', port: CDP_PORT,
      path: `/json/new?${TARGET_URL}`, method: 'PUT',
    }, (res) => {
      let data = '';
      res.on('data', (c) => data += c);
      res.on('end', () => {
        try { resolve(JSON.parse(data)); } catch (e) { reject(e); }
      });
    }).on('error', reject).end();
  });
}

async function capture(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl, { perMessageDeflate: false, maxPayload: 50 * 1024 * 1024 });
    ws.on('open', () => {
      ws.send(JSON.stringify({ id: 1, method: 'Page.captureScreenshot', params: { format: 'png' } }));
    });
    ws.on('message', (msg) => {
      try {
        const resp = JSON.parse(msg.toString());
        if (resp.id === 1 && resp.result && resp.result.data) {
          ws.close();
          resolve(Buffer.from(resp.result.data, 'base64'));
        }
      } catch (e) { /* ignore */ }
    });
    ws.on('error', reject);
    setTimeout(() => reject(new Error('timeout')), 15000);
  });
}

(async () => {
  try {
    const tab = await newTab();
    console.log('Tab opened:', tab.url);
    // wait for render
    await new Promise((r) => setTimeout(r, 4000));
    const imgBuf = await capture(tab.webSocketDebuggerUrl);
    fs.writeFileSync(OUT_PATH, imgBuf);
    console.log(`Screenshot saved: ${OUT_PATH} (${imgBuf.length} bytes)`);
    process.exit(0);
  } catch (e) {
    console.error('ERROR:', e.message);
    process.exit(1);
  }
})();
