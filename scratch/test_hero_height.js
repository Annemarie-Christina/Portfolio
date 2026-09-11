const { spawn } = require('child_process');

async function test() {
  const edge = spawn('C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', [
    '--headless', '--disable-gpu', '--remote-debugging-port=9113', '--user-data-dir=c:\\dev\\Portfolio\\scratch\\edge-hero-test2',
    'http://localhost:4200/'
  ]);
  await new Promise(r => setTimeout(r, 2000));
  const tabs = await (await fetch('http://127.0.0.1:9113/json')).json();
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

  // Inject test style:
  // Under responsive (<= 960px):
  // .hero { min-height: auto !important; height: auto !important; padding-bottom: 0 !important; }
  // .hero-content { flex: none !important; }
  // .hero_right { gap: 0 !important; }
  // .scroll-box { margin-bottom: 0 !important; }
  // .why-me-section { padding-top: 80px !important; }
  // #why-me h2 { margin-top: 0 !important; }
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
    for (const height of [667, 800, 932]) {
      await send('Emulation.setDeviceMetricsOverride', {
        width, height, deviceScaleFactor: 1, mobile: true
      });
      await new Promise(r => setTimeout(r, 200));

      const res = await send('Runtime.evaluate', {
        expression: `(() => {
          const arrowBtn = document.querySelector('.arrow-btn');
          const arrowSvg = document.querySelector('.arrow-icon');
          const h2 = document.querySelector('#why-me h2');

          const abRect = arrowBtn.getBoundingClientRect();
          const asRect = arrowSvg.getBoundingClientRect();
          const h2Rect = h2.getBoundingClientRect();

          return {
            width: window.innerWidth,
            height: window.innerHeight,
            gapBtnToH2: h2Rect.top - abRect.bottom,
            gapSvgToH2: h2Rect.top - asRect.bottom
          };
        })()`,
        returnByValue: true
      });
      console.log(res.result.value);
    }
  }

  ws.close();
  edge.kill();
}
test();
