// scripts/screenshot-v2.cjs - 临时截图脚本，端口5180
const WebSocket = require('ws');
const fs = require('fs');
const http = require('http');

const CDP_PORT = 4021;
const TARGET_URL = 'http://127.0.0.1:5180/';
const OUT_PATH = 'E:\\Battery overseas AI\\preview-screenshot.png';

async function listTabs() {
  return new Promise((resolve, reject) => {
    http.request({ host: '127.0.0.1', port: CDP_PORT, path: '/json', method: 'GET' }, (res) => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => { try { resolve(JSON.parse(data)); } catch (e) { reject(e); } });
    }).on('error', reject).end();
  });
}

async function newTab() {
  return new Promise((resolve, reject) => {
    http.request({ host: '127.0.0.1', port: CDP_PORT, path: `/json/new?${encodeURIComponent(TARGET_URL)}`, method: 'PUT' }, (res) => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => { try { resolve(JSON.parse(data)); } catch (e) { reject(e); } });
    }).on('error', reject).end();
  });
}

async function sendCmd(ws, id, method, params = {}) {
  return new Promise((resolve, reject) => {
    const onMsg = (msg) => {
      try {
        const r = JSON.parse(msg.toString());
        if (r.id === id) {
          ws.off('message', onMsg);
          resolve(r);
        }
      } catch (e) {}
    };
    ws.on('message', onMsg);
    ws.send(JSON.stringify({ id, method, params }));
    setTimeout(() => reject(new Error('timeout: ' + method)), 20000);
  });
}

async function capture(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl, { perMessageDeflate: false, maxPayload: 50 * 1024 * 1024 });
    let step = 0;
    ws.on('open', async () => {
      try {
        await sendCmd(ws, 1, 'Page.enable');
        await sendCmd(ws, 2, 'Runtime.enable');
        // wait for app render
        await new Promise(r => setTimeout(r, 5000));
        // Check for error overlay
        const evalRes = await sendCmd(ws, 3, 'Runtime.evaluate', {
          expression: `(() => {
            const ov = document.querySelector('vite-error-overlay');
            if (ov) return 'ERROR_OVERLAY: ' + (ov.shadowRoot?.querySelector('.message-body')?.textContent || '');
            const cards = document.querySelectorAll('.dashboard-card');
            const rows = document.querySelectorAll('.post-table .row');
            return 'OK cards=' + cards.length + ' rows=' + rows.length;
          })()`,
          returnByValue: true,
        });
        console.log('Status:', evalRes?.result?.result?.value || evalRes?.result);
        const shot = await sendCmd(ws, 4, 'Page.captureScreenshot', { format: 'jpeg', quality: 80 });
        ws.close();
        resolve(Buffer.from(shot.result.data, 'base64'));
      } catch (e) {
        ws.close();
        reject(e);
      }
    });
    ws.on('error', reject);
    setTimeout(() => reject(new Error('timeout')), 60000);
  });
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
