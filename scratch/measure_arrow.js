const { spawn } = require('child_process');

async function measure() {
  const edge = spawn('C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', [
    '--headless', '--disable-gpu', '--remote-debugging-port=9111', '--user-data-dir=c:\\dev\\Portfolio\\scratch\\edge-meas-arrow',
    'http://localhost:4200/'
  ]);
  await new Promise(r => setTimeout(r, 2000));
  const tabs = await (await fetch('http://127.0.0.1:9111/json')).json();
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

  for (const width of [360, 480, 768, 960]) {
    await send('Emulation.setDeviceMetricsOverride', {
      width, height: 800, deviceScaleFactor: 1, mobile: true
    });
    await new Promise(r => setTimeout(r, 300));
    const res = await send('Runtime.evaluate', {
      expression: `(() => {
        const arrowBtn = document.querySelector('.arrow-btn');
        const arrowSvg = document.querySelector('.arrow-icon');
        const scrollBox = document.querySelector('.scroll-box');
        const whyMeSec = document.querySelector('#why-me');
        const whyMeH2 = document.querySelector('#why-me h2');

        const abRect = arrowBtn.getBoundingClientRect();
        const asRect = arrowSvg.getBoundingClientRect();
        const sbRect = scrollBox.getBoundingClientRect();
        const secRect = whyMeSec.getBoundingClientRect();
        const h2Rect = whyMeH2.getBoundingClientRect();

        return {
          width: window.innerWidth,
          arrowBtnToSecTop: secRect.top - abRect.bottom,
          arrowBtnToH2Top: h2Rect.top - abRect.bottom,
          arrowSvgToH2Top: h2Rect.top - asRect.bottom,
          scrollBoxToSecTop: secRect.top - sbRect.bottom,
          scrollBoxToH2Top: h2Rect.top - sbRect.bottom,
          scrollBoxMargin: window.getComputedStyle(scrollBox).margin,
          secPadding: window.getComputedStyle(whyMeSec).padding,
          h2Margin: window.getComputedStyle(whyMeH2).margin
        };
      })()`,
      returnByValue: true
    });
    console.log(width, res.result.value);
  }

  ws.close();
  edge.kill();
}
measure();
