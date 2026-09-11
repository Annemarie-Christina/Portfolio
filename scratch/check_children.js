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

  const expr = `
    (() => {
      const photo = document.querySelector('.photo-container');
      const img = document.querySelector('.profile-img');
      const name = document.querySelector('.name');
      const left = document.querySelector('.hero_left');
      const right = document.querySelector('.hero_right');
      const photoR = photo.getBoundingClientRect();
      const imgR = img.getBoundingClientRect();
      const nameR = name.getBoundingClientRect();
      const leftR = left.getBoundingClientRect();
      const rightR = right.getBoundingClientRect();
      return {
        leftRect: { top: leftR.top, bottom: leftR.bottom, height: leftR.height },
        photoRect: { top: photoR.top, bottom: photoR.bottom, height: photoR.height },
        imgRect: { top: imgR.top, bottom: imgR.bottom, height: imgR.height },
        rightRect: { top: rightR.top, bottom: rightR.bottom, height: rightR.height },
        nameRect: { top: nameR.top, bottom: nameR.bottom, height: nameR.height },
        gapPhotoToName: nameR.top - photoR.bottom
      };
    })()
  `;
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
  console.log(r.result.value);
  ws.close();
  edge.kill();
})();
