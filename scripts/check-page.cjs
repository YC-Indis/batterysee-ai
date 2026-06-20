const http = require('http');
const WebSocket = require('ws');

http.request({ host:'127.0.0.1', port:4021, path:'/json/new?' + encodeURIComponent('http://127.0.0.1:5180/'), method:'PUT' }, (res) => {
  let d = '';
  res.on('data', c => d += c);
  res.on('end', () => {
    const tab = JSON.parse(d);
    console.log('Tab:', tab.url);
    setTimeout(() => {
      const ws = new WebSocket(tab.webSocketDebuggerUrl, { perMessageDeflate: false });
      let id = 0;
      function send(method, params) { return new Promise((resolve, reject) => { id++; const handler = (msg) => { try { const r = JSON.parse(msg.toString()); if(r.id===id){ws.off('message',handler);resolve(r);} } catch(e){} }; ws.on('message', handler); ws.send(JSON.stringify({id,method,params})); setTimeout(()=>reject(new Error('timeout '+method)), 15000); }); }
      ws.on('open', async () => {
        await send('Runtime.enable');
        await new Promise(r=>setTimeout(r,5000));
        const r = await send('Runtime.evaluate',{expression:'JSON.stringify({cards:document.querySelectorAll(".dashboard-card").length, filters:document.querySelectorAll(".filter-bar").length, rows:document.querySelectorAll(".post-table .row").length, radarCanvas:!!document.querySelector(".chart-container canvas"), headerTitle:document.querySelector(".app-header .title")?.textContent, filterBtns:document.querySelectorAll(".filter-btn").length})',returnByValue:true});
        console.log('Result:', r.result?.result?.value);
        process.exit(0);
      });
      ws.on('error', e => { console.error(e.message); process.exit(1); });
    }, 6000);
  });
}).on('error', e => console.error(e));
