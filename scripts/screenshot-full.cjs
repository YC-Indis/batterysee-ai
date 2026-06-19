// scripts/screenshot-full.cjs
const WebSocket = require('ws');
const fs = require('fs');
const http = require('http');

const CDP_PORT = 4021;
const TARGET_URL = 'http://127.0.0.1:5173';
const OUT_PATH = 'E:\\Battery overseas AI\\preview-screenshot-full.png';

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

function sendCmd(ws, cmd) {
  return new Promise((resolve, reject) => {
    const handler = (msg) => {
      try {
        const resp = JSON.parse(msg.toString());
        if (resp.id === cmd.id) {
          ws.off('message', handler);
          resolve(resp);
        }
      } catch (e) { /* ignore */ }
    };
    ws.on('message', handler);
    ws.send(JSON.stringify(cmd));
    setTimeout(() => { ws.off('message', handler); reject(new Error('timeout')); }, 15000);
  });
}

async function capture(wsUrl) {
  const ws = new WebSocket(wsUrl, { perMessageDeflate: false, maxPayload: 50 * 1024 * 1024 });
  await new Promise((r) => ws.on('open', r));

  // Set viewport to capture full page
  await sendCmd(ws, { id: 1, method: 'Emulation.setDeviceMetricsOverride', params: { width: 1920, height: 1080, deviceScaleFactor: 2, mobile: false } });
  
  // Wait for render
  await new Promise((r) => setTimeout(r, 5000));

  // Capture full page screenshot
  const resp = await sendCmd(ws, { id: 2, method: 'Page.captureScreenshot', params: { format: 'png', captureBeyondViewport: true } });
  ws.close();

  if (resp.result && resp.result.data) {
    return Buffer.from(resp.result.data, 'base64');
  }
  throw new Error('no data');
}

(async () => {
  try {
    const tab = await newTab();
    console.log('Tab opened:', tab.url);
    const imgBuf = await capture(tab.webSocketDebuggerUrl);
    fs.writeFileSync(OUT_PATH, imgBuf);
    console.log(`Screenshot saved: ${OUT_PATH} (${imgBuf.length} bytes)`);
    process.exit(0);
  } catch (e) {
    console.error('ERROR:', e.message);
    process.exit(1);
  }
})();
