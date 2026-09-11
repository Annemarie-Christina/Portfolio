const { spawn } = require('child_process');

async function measure() {
  const edge = spawn('C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', [
    '--headless', '--disable-gpu', '--remote-debugging-port=9116', '--user-data-dir=c:\\dev\\Portfolio\\scratch\\edge-meas-skills2',
    'http://localhost:4200/'
  ]);
  await new Promise(r => setTimeout(r, 2000));
  const tabs = await (await fetch('http://127.0.0.1:9116/json')).json();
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

  await send('Emulation.setDeviceMetricsOverride', {
    width: 360, height: 800, deviceScaleFactor: 1, mobile: true
  });
  await new Promise(r => setTimeout(r, 300));

  const res = await send('Runtime.evaluate', {
    expression: `(() => {
      const whyMeSec = document.querySelector('#why-me');
      const whyMeContent = document.querySelector('.why-me-content');
      const whyMeLeft = document.querySelector('.why-me-left');
      const whyMeRight = document.querySelector('.why-me-right');
      const whyMeDesc = document.querySelector('#why-me .description');

      return {
        whyMeSec: {
          height: whyMeSec.getBoundingClientRect().height,
          styleHeight: window.getComputedStyle(whyMeSec).height,
          minHeight: window.getComputedStyle(whyMeSec).minHeight,
          padding: window.getComputedStyle(whyMeSec).padding
        },
        whyMeContent: {
          height: whyMeContent.getBoundingClientRect().height,
          styleHeight: window.getComputedStyle(whyMeContent).height,
          minHeight: window.getComputedStyle(whyMeContent).minHeight
        },
        whyMeLeft: {
          height: whyMeLeft.getBoundingClientRect().height,
          bottom: whyMeLeft.getBoundingClientRect().bottom
        },
        whyMeRight: {
          height: whyMeRight.getBoundingClientRect().height,
          bottom: whyMeRight.getBoundingClientRect().bottom,
          styleHeight: window.getComputedStyle(whyMeRight).height,
          minHeight: window.getComputedStyle(whyMeRight).minHeight
        },
        whyMeDesc: {
          height: whyMeDesc.getBoundingClientRect().height,
          bottom: whyMeDesc.getBoundingClientRect().bottom
        }
      };
    })()`,
    returnByValue: true
  });
  console.log(JSON.stringify(res.result.value, null, 2));

  ws.close();
  edge.kill();
}
measure();
