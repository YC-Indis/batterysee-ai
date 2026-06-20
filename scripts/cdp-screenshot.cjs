const http = require('http');
const WebSocket = require('ws');

const CDP = '127.0.0.1:4021';
const URL = 'http://127.0.0.1:5180/';

function cdpGet(path) {
  return new Promise((resolve, reject) => {
    http.get(`http://${CDP}${path}`, (res) => {
      let d = '';
      res.on('data', c => d += c);
      res.on('end', () => { try { resolve(JSON.parse(d)); } catch (e) { reject(e); } });
    }).on('error', reject);
  });
}

function cdpPut(path) {
  return new Promise((resolve, reject) => {
    const req = http.request({ hostname: '127.0.0.1', port: 4021, path, method: 'PUT' }, (res) => {
      let d = '';
      res.on('data', c => d += c);
      res.on('end', () => { try { resolve(JSON.parse(d)); } catch (e) { resolve(d); } });
    });
    req.on('error', reject);
    req.end();
  });
}

(async () => {
  const tabs = await cdpGet('/json');
  let tab = tabs.find(t => t.url && t.url.includes('5180'));
  if (!tab) tab = await cdpPut('/json/new?' + encodeURIComponent(URL));
  try { await cdpPut('/json/activate/' + tab.id); } catch(e) {}

  const ws = new WebSocket(tab.webSocketDebuggerUrl, { perMessageDeflate: false });
  let id = 0;
  function send(method, params = {}) {
    return new Promise((res, rej) => {
      id++; const cid = id;
      const h = (msg) => { try { const r = JSON.parse(msg.toString()); if (r.id === cid) { ws.off('message', h); res(r); } } catch(e) {} };
      ws.on('message', h);
      ws.send(JSON.stringify({ id: cid, method, params }));
      setTimeout(() => rej(new Error('timeout')), 20000);
    });
  }

  await new Promise(r => ws.on('open', r));
  await send('Page.enable');
  await send('Page.navigate', { url: URL });
  
  // 等待完全渲染
  await new Promise(r => setTimeout(r, 10000));
  
  // 截图
  const sr = await send('Page.captureScreenshot', { format: 'png' });
  const buf = Buffer.from(sr.result.data, 'base64');
  require('fs').writeFileSync('E:\\Battery overseas AI\\preview-screenshot.png', buf);
  console.log('Screenshot saved:', buf.length, 'bytes');
  process.exit(0);
})().catch(e => { console.error(e.message); process.exit(1); });
