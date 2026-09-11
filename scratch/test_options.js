const { spawn } = require('child_process');
const fs = require('fs');

async function test(name, css) {
  const edge = spawn('C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', [
    '--headless', '--disable-gpu', '--remote-debugging-port=9444', '--user-data-dir=c:\\dev\\Portfolio\\scratch\\edge-meas',
    'http://127.0.0.1:4242/'
  ]);
  await new Promise(r => setTimeout(r, 2000));
  const tabs = await (await fetch('http://127.0.0.1:9444/json')).json();
  const pageTab = tabs.find(t => t.type === 'page' && t.url.includes('4242')) || tabs[0];
  const ws = new WebSocket(pageTab.webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);
  const send = (method, params = {}) => new Promise(res => {
    const id = Math.floor(Math.random() * 100000);
    ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id === id) res(m.result); };
    ws.send(JSON.stringify({ id, method, params }));
  });
  await send('Emulation.setDeviceMetricsOverride', { width: 360, height: 800, deviceScaleFactor: 1, mobile: true });
  await new Promise(r => setTimeout(r, 500));

  const injectExpr = `
    (() => {
      const s = document.createElement('style');
      s.textContent = \`${css}\`;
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
        rightRect: { top: rightR.top, bottom: rightR.bottom, height: rightR.height },
        nameRect: { top: nameR.top, bottom: nameR.bottom, height: nameR.height },
        nameLineHeight: window.getComputedStyle(name).lineHeight,
        gapPhotoToName: nameR.top - photoR.bottom
      };
    })()
  `;
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
  console.log(name, r.result.value);

  const shotRes = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`scratch/${name}.png`, Buffer.from(shotRes.data, 'base64'));

  ws.close();
  edge.kill();
}

async function run() {
  // Test A: photo margin-top: 6px, hero_right margin-top: 8px (default line-height)
  await test('test_A', `
    @media (max-width: 960px) {
      .hero_left {
        flex: none !important;
        align-items: flex-start !important;
      }
      .hero_left .photo-container {
        margin-top: 6px !important;
      }
      .hero_right {
        margin-top: 8px !important;
      }
    }
  `);

  // Test B: Same, but with line-height: normal on .name
  await test('test_B', `
    @media (max-width: 960px) {
      .hero_left {
        flex: none !important;
        align-items: flex-start !important;
      }
      .hero_left .photo-container {
        margin-top: 6px !important;
      }
      .hero_right {
        margin-top: 8px !important;
      }
      .hero_right .info-box .name {
        line-height: normal !important;
      }
    }
  `);
}

run();
