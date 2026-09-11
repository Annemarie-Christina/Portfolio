const { spawn } = require('child_process');

async function test() {
  const edge = spawn('C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', [
    '--headless', '--disable-gpu', '--remote-debugging-port=9120', '--user-data-dir=c:\\dev\\Portfolio\\scratch\\edge-16px',
    'http://localhost:4200/'
  ]);
  await new Promise(r => setTimeout(r, 2000));
  const tabs = await (await fetch('http://127.0.0.1:9120/json')).json();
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
      .hero_right .info-box {
        gap: 0 !important;
      }
      .hero_right .info-box .name {
        margin-bottom: 16px !important;
      }
      .hero_right .info-box .title {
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
    await new Promise(r => setTimeout(r, 200));

    const res = await send('Runtime.evaluate', {
      expression: `(() => {
        const photo = document.querySelector('.photo-container');
        const name = document.querySelector('.name');
        const title = document.querySelector('.title');
        const arrowBtn = document.querySelector('.arrow-btn');
        const whyMeH2 = document.querySelector('#why-me h2');
        const desc = document.querySelector('#why-me .description');
        const skillsH2 = document.querySelector('#skills h2');

        const pRect = photo.getBoundingClientRect();
        const nRect = name.getBoundingClientRect();
        const tRect = title.getBoundingClientRect();
        const aRect = arrowBtn.getBoundingClientRect();
        const wRect = whyMeH2.getBoundingClientRect();
        const dRect = desc.getBoundingClientRect();
        const sRect = skillsH2.getBoundingClientRect();

        return {
          width: window.innerWidth,
          gapPhotoToName: Math.round(nRect.top - pRect.bottom),
          gapNameToTitle: Math.round(tRect.top - nRect.bottom),
          gapArrowToWhyMe: Math.round(wRect.top - aRect.bottom),
          gapDescToSkills: Math.round(sRect.top - dRect.bottom)
        };
      })()`,
      returnByValue: true
    });
    console.log(res.result.value);
  }

  // Take screenshot at 360 width
  await send('Emulation.setDeviceMetricsOverride', {
    width: 360, height: 1000, deviceScaleFactor: 1, mobile: true
  });
  await new Promise(r => setTimeout(r, 200));
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  require('fs').writeFileSync('scratch/shot_16px_verify.png', Buffer.from(shot.data, 'base64'));

  ws.close();
  edge.kill();
}
test();
