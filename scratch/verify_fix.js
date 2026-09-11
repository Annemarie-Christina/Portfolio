const { spawn } = require('child_process');
const fs = require('fs');

async function testFix(width) {
  const edge = spawn('C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', [
    '--headless', '--disable-gpu', '--remote-debugging-port=9444', '--user-data-dir=c:\\dev\\Portfolio\\scratch\\edge-meas',
    'http://localhost:4200/'
  ]);
  await new Promise(r => setTimeout(r, 2000));
  const tabs = await (await fetch('http://127.0.0.1:9444/json')).json();
  const pageTab = tabs.find(t => t.type === 'page' && t.url.includes('4200')) || tabs[0];
  const ws = new WebSocket(pageTab.webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);
  const send = (method, params = {}) => new Promise(res => {
    const id = Math.floor(Math.random() * 100000);
    ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id === id) res(m.result); };
    ws.send(JSON.stringify({ id, method, params }));
  });
  await send('Emulation.setDeviceMetricsOverride', { width, height: 800, deviceScaleFactor: 1, mobile: true });
  await new Promise(r => setTimeout(r, 500));

  const injectExpr = `
    (() => {
      const s = document.createElement('style');
      s.id = 'fix-style';
      s.textContent = \`
        @media (max-width: 960px) {
          .hero_left {
            flex: none !important;
            height: auto !important;
            padding-bottom: 0 !important;
            margin-bottom: 0 !important;
          }
          .hero_left .photo-container {
            top: auto !important;
            bottom: auto !important;
            margin-top: 6px !important;
          }
          .hero_right {
            margin-top: 8px !important;
          }
          .hero_right .info-box .name {
            line-height: normal !important;
          }
        }
      \`;
      document.head.appendChild(s);
    })()
  `;
  await send('Runtime.evaluate', { expression: injectExpr });
  await new Promise(r => setTimeout(r, 500));

  const expr = `
    (() => {
      const photo = document.querySelector('.photo-container');
      const img = document.querySelector('.profile-img');
      const name = document.querySelector('.name');
      const photoR = photo.getBoundingClientRect();
      const nameR = name.getBoundingClientRect();
      return {
        width: window.innerWidth,
        gapPhotoToName: nameR.top - photoR.bottom
      };
    })()
  `;
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
  console.log(`Width ${width}:`, r.result.value);

  const shotRes = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`scratch/verified_fix_${width}.png`, Buffer.from(shotRes.data, 'base64'));

  ws.close();
  edge.kill();
}

async function runAll() {
  for (const w of [360, 480, 768, 960]) {
    await testFix(w);
  }
}

runAll();
