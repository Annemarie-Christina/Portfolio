const { spawn } = require('child_process');

async function test() {
  const edge = spawn('C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', [
    '--headless', '--disable-gpu', '--remote-debugging-port=9114', '--user-data-dir=c:\\dev\\Portfolio\\scratch\\edge-both-gaps',
    'http://localhost:4200/'
  ]);
  await new Promise(r => setTimeout(r, 2000));
  const tabs = await (await fetch('http://127.0.0.1:9114/json')).json();
  const pageTab = tabs.find(t => t.type === 'page' && t.url.includes('4200')) || tabs[0];
  const ws = new WebSocket(pageTab.webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);

  const send = (method, params = {}) => new Promise(res => {
    const id = Math.floor(Math.random() * 100000);
    const handler = (e) => {
      const m = JSON.parse(e.data);
      if (m.id === id) {
        ws.removeEventListener('message', handler);
        res(m.result);
      }
    };
    ws.addEventListener('message', handler);
    ws.send(JSON.stringify({ id, method, params }));
  });

  const css = `
    @media (max-width: 960px) {
      .hero {
        min-height: auto !important;
        height: auto !important;
        padding-bottom: 0 !important;
      }
      .hero-content {
        flex: none !important;
      }
      .scroll-box {
        margin-bottom: 0 !important;
      }
      .why-me-section {
        padding-top: 80px !important;
      }
      .why-me-section h2 {
        margin-top: 0 !important;
      }
    }
  `;

  await send('Runtime.evaluate', {
    expression: `(() => {
      const style = document.createElement('style');
      style.textContent = \`${css}\`;
      document.head.appendChild(style);
    })()`
  });

  for (const width of [360, 480, 768, 960]) {
    await send('Emulation.setDeviceMetricsOverride', {
      width, height: 800, deviceScaleFactor: 1, mobile: true
    });
    await new Promise(r => setTimeout(r, 300));

    const res = await send('Runtime.evaluate', {
      expression: `(() => {
        const photo = document.querySelector('.photo-container');
        const name = document.querySelector('.name');
        const arrowBtn = document.querySelector('.arrow-btn');
        const h2 = document.querySelector('#why-me h2');

        const pRect = photo.getBoundingClientRect();
        const nRect = name.getBoundingClientRect();
        const aRect = arrowBtn.getBoundingClientRect();
        const hRect = h2.getBoundingClientRect();

        return {
          width: window.innerWidth,
          photoToNameGap: nRect.top - pRect.bottom,
          arrowToWhyMeGap: hRect.top - aRect.bottom
        };
      })()`,
      returnByValue: true
    });
    console.log(res.result.value);
  }

  // Take screenshot at 360 width
  await send('Emulation.setDeviceMetricsOverride', {
    width: 360, height: 1200, deviceScaleFactor: 1, mobile: true
  });
  await new Promise(r => setTimeout(r, 300));
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  require('fs').writeFileSync('scratch/shot_80px_verify.png', Buffer.from(shot.data, 'base64'));

  ws.close();
  edge.kill();
}
test();
