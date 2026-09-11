const { spawn } = require('child_process');

async function test() {
  const edge = spawn('C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', [
    '--headless', '--disable-gpu', '--remote-debugging-port=9118', '--user-data-dir=c:\\dev\\Portfolio\\scratch\\edge-meas-all',
    'http://localhost:4200/'
  ]);
  await new Promise(r => setTimeout(r, 2000));
  const tabs = await (await fetch('http://127.0.0.1:9118/json')).json();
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
    await new Promise(r => setTimeout(r, 200));

    const res = await send('Runtime.evaluate', {
      expression: `(() => {
        const photo = document.querySelector('.photo-container');
        const name = document.querySelector('.name');
        const arrowBtn = document.querySelector('.arrow-btn');
        const whyMeH2 = document.querySelector('#why-me h2');
        const desc = document.querySelector('#why-me .description');
        const skillsH2 = document.querySelector('#skills h2');

        return {
          width: window.innerWidth,
          gap_1_PhotoToName: Math.round(name.getBoundingClientRect().top - photo.getBoundingClientRect().bottom),
          gap_2_ArrowToWhyMe: Math.round(whyMeH2.getBoundingClientRect().top - arrowBtn.getBoundingClientRect().bottom),
          gap_3_DescToSkills: Math.round(skillsH2.getBoundingClientRect().top - desc.getBoundingClientRect().bottom)
        };
      })()`,
      returnByValue: true
    });
    console.log(res.result.value);
  }

  ws.close();
  edge.kill();
}
test();
