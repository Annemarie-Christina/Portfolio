(async () => {
  const edge = require('child_process').spawn('C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', [
    '--headless', '--disable-gpu', '--remote-debugging-port=9444', '--user-data-dir=c:\\dev\\Portfolio\\scratch\\edge-meas',
    'http://127.0.0.1:4242/'
  ]);
  await new Promise(r => setTimeout(r, 2000));
  const tabs = await (await fetch('http://127.0.0.1:9444/json')).json();
  const pageTab = tabs.find(t => t.type === 'page' && t.url.includes('4242')) || tabs[0];
  const ws = new WebSocket(pageTab.webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);
  const send = (method, params = {}) => new Promise(res => {
    const id = 1;
    ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id === 1) res(m.result); };
    ws.send(JSON.stringify({ id, method, params }));
  });
  await send('Emulation.setDeviceMetricsOverride', { width: 360, height: 800, deviceScaleFactor: 1, mobile: true });
  await new Promise(r => setTimeout(r, 500));
  const expr = '(() => { const el = document.querySelector(".photo-container"); const p = el.parentElement; return { elTop: el.offsetTop, pHeight: p.offsetHeight, elHeight: el.offsetHeight, pAlign: window.getComputedStyle(p).alignItems, pDisplay: window.getComputedStyle(p).display, elMarginTop: window.getComputedStyle(el).marginTop, heroContentHeight: el.closest(".hero-content").offsetHeight }; })()';
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
  console.log(r.result.value);
  ws.close();
  edge.kill();
})();
