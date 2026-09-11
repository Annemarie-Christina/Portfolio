const { spawn } = require('child_process');

async function measure() {
  const edge = spawn('C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', [
    '--headless', '--disable-gpu', '--remote-debugging-port=9115', '--user-data-dir=c:\\dev\\Portfolio\\scratch\\edge-meas-skills',
    'http://localhost:4200/'
  ]);
  await new Promise(r => setTimeout(r, 2000));
  const tabs = await (await fetch('http://127.0.0.1:9115/json')).json();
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
        const whyMeDesc = document.querySelector('#why-me .description');
        const whyMeSec = document.querySelector('#why-me');
        const skillsSec = document.querySelector('#skills');
        const skillsH2 = document.querySelector('#skills h2');

        const descRect = whyMeDesc.getBoundingClientRect();
        const whySecRect = whyMeSec.getBoundingClientRect();
        const skillsSecRect = skillsSec.getBoundingClientRect();
        const h2Rect = skillsH2.getBoundingClientRect();

        return {
          width: window.innerWidth,
          // Distance from description bottom to skills H2 top:
          descToSkillsH2Gap: h2Rect.top - descRect.bottom,
          // Distance from why-me section bottom to skills H2 top:
          whySecBottomToSkillsH2Top: h2Rect.top - whySecRect.bottom,
          // Distance from why-me desc bottom to why-me section bottom:
          descToWhySecBottom: whySecRect.bottom - descRect.bottom,
          skillsPaddingTop: window.getComputedStyle(skillsSec).paddingTop,
          whyMePaddingBottom: window.getComputedStyle(whyMeSec).paddingBottom,
          skillsH2MarginTop: window.getComputedStyle(skillsH2).marginTop,
          descMarginBottom: window.getComputedStyle(whyMeDesc).marginBottom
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
