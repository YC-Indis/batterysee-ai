// scripts/screenshot-v3.cjs - 用原生 http + CDP fetch
const http = require('http');
const fs = require('fs');

const CDP_PORT = 4021;
const TARGET_URL = 'http://127.0.0.1:5180/';
const OUT_PATH = 'E:\\Battery overseas AI\\preview-screenshot.png';

function httpGet(path) {
  return new Promise((resolve, reject) => {
    http.request({ host: '127.0.0.1', port: CDP_PORT, path, method: 'GET' }, (res) => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => { try { resolve(JSON.parse(data)); } catch (e) { reject(e); } });
    }).on('error', reject).end();
  });
}

function httpPut(path) {
  return new Promise((resolve, reject) => {
    http.request({ host: '127.0.0.1', port: CDP_PORT, path, method: 'PUT' }, (res) => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => { try { resolve(JSON.parse(data)); } catch (e) { reject(e); } });
    }).on('error', reject).end();
  });
}

(async () => {
  try {
    // 列出现有 tabs，找到已打开的
    const tabs = await httpGet('/json');
    let target = tabs.find(t => t.url && t.url.includes('127.0.0.1:5180'));
    if (!target) {
      console.log('Opening new tab...');
      target = await httpPut('/json/new?' + encodeURIComponent(TARGET_URL));
    }
    console.log('Target tab:', target.url);
    // 等待渲染
    await new Promise(r => setTimeout(r, 6000));

    // 通过 CDP HTTP 协议触发 screenshot 不行，必须用 WebSocket。
    // 改为：通过 CDP 的 /json/activate 激活 tab，然后用 PowerShell 截图
    console.log('Tab ready. Use Win+Shift+S or another screenshot method.');
    console.log('Target URL:', target.url);
    console.log('Websocket:', target.webSocketDebuggerUrl);
    process.exit(0);
  } catch (e) {
    console.error('ERROR:', e.message);
    process.exit(1);
  }
})();
