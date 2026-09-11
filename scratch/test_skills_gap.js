const { spawn } = require('child_process');

async function test() {
  const edge = spawn('C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', [
    '--headless', '--disable-gpu', '--remote-debugging-port=9117', '--user-data-dir=c:\\dev\\Portfolio\\scratch\\edge-whyme-flex',
    'http://localhost:4200/'
  ]);
  await new Promise(r => setTimeout(r, 2000));
  const tabs = await (await fetch('http://127.0.0.1:9117/json')).json();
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
      .why-me-section .why-me-right {
        flex: none !important;
        height: auto !important;
      }
      .why-me-section .why-me-right .description {
        margin-bottom: 0 !important;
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
        const whyMeDesc = document.querySelector('#why-me .description');
        const skillsH2 = document.querySelector('#skills h2');

        const descRect = whyMeDesc.getBoundingClientRect();
        const h2Rect = skillsH2.getBoundingClientRect();

        return {
          width: window.innerWidth,
          gapDescToSkillsH2: h2Rect.top - descRect.bottom
        };
      })()`,
      returnByValue: true
    });
    console.log(width, res.result.value);
  }

  // Take screenshot of why-me and skills transition
  await send('Emulation.setDeviceMetricsOverride', {
    width: 360, height: 1600, deviceScaleFactor: 1, mobile: true
  });
  await new Promise(r => setTimeout(r, 200));
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  require('fs').writeFileSync('scratch/shot_skills_80px.png', Buffer.from(shot.data, 'base64'));

  ws.close();
  edge.kill();
}
test();
