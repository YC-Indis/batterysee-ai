const http = require('http');
const WebSocket = require('ws');

const CDP = '127.0.0.1:4021';
const URL = 'http://127.0.0.1:5180/';

// Step 1: 列出所有 tabs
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
      res.on('end', () => { try { resolve(JSON.parse(d)); } catch (e) { reject(e); } });
    });
    req.on('error', reject);
    req.end();
  });
}

(async () => {
  try {
    // 找到已有的 tab 或新建
    const tabs = await cdpGet('/json');
    let tab = tabs.find(t => t.url && t.url.includes('5180'));
    if (!tab) {
      console.log('Creating new tab...');
      tab = await cdpPut('/json/new?' + encodeURIComponent(URL));
    }
    
    // 激活这个 tab（返回文本，忽略）
    try { await cdpPut('/json/activate/' + tab.id); } catch(e) { /* ignore text response */ }
    console.log('Tab:', tab.url, 'id:', tab.id);

    // 用 WebSocket 连接并导航
    const ws = new WebSocket(tab.webSocketDebuggerUrl, { perMessageDeflate: false });
    let id = 0;
    function send(method, params = {}) {
      return new Promise((res, rej) => {
        id++;
        const cid = id;
        const h = (msg) => {
          try { const r = JSON.parse(msg.toString()); if (r.id === cid) { ws.off('message', h); res(r); } } catch(e) {}
        };
        ws.on('message', h);
        ws.send(JSON.stringify({ id: cid, method, params }));
        setTimeout(() => rej(new Error('timeout: ' + method)), 20000);
      });
    }

    await new Promise(r => ws.on('open', r));
    
    // 强制导航（绕过缓存）
    console.log('Navigating to:', URL);
    await send('Page.enable');
    await send('Page.navigate', { url: URL });
    
    // 等待 load
    await new Promise(r => setTimeout(r, 8000));
    
    // 检查 DOM
    const r = await send('Runtime.evaluate', {
      expression: `JSON.stringify({
        headerTitle: document.querySelector('.app-header .title')?.textContent,
        filterBar: document.querySelectorAll('.filter-bar').length,
        filterBtns: document.querySelectorAll('.filter-btn').length,
        dashboardCards: document.querySelectorAll('.dashboard-card').length,
        postTableRows: document.querySelectorAll('.post-table .row').length,
        radarCanvas: !!document.querySelector('.chart-container canvas'),
        scoreCards: document.querySelector('.score-cards__total-value')?.textContent,
        url: location.href
      })`,
      returnByValue: true
    });
    
    console.log('\n=== PAGE STATE ===');
    console.log(r.result?.result?.value);
    process.exit(0);
  } catch (e) {
    console.error('ERROR:', e.message);
    process.exit(1);
  }
})();
