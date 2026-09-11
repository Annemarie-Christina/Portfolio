const { spawn } = require('child_process');

async function measure(width = 360, height = 800) {
  const edge = spawn('C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', [
    '--headless',
    '--disable-gpu',
    '--remote-debugging-port=9444',
    '--user-data-dir=c:\\dev\\Portfolio\\scratch\\edge-meas',
    'http://127.0.0.1:4242/'
  ]);

  await new Promise(r => setTimeout(r, 2000));

  try {
    const listRes = await fetch('http://127.0.0.1:9444/json');
    const tabs = await listRes.json();
    const pageTab = tabs.find(t => t.type === 'page' && t.url.includes('4242')) || tabs[0];
    const wsUrl = pageTab.webSocketDebuggerUrl;

    const ws = new WebSocket(wsUrl);
    await new Promise((resolve) => ws.onopen = resolve);

    const send = (method, params = {}) => new Promise((resolve) => {
      const id = Math.floor(Math.random() * 100000);
      const handler = (event) => {
        const msg = JSON.parse(event.data);
        if (msg.id === id) {
          ws.removeEventListener('message', handler);
          resolve(msg.result);
        }
      };
      ws.addEventListener('message', handler);
      ws.send(JSON.stringify({ id, method, params }));
    });

    await send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: true
    });

    await new Promise(r => setTimeout(r, 1000));

    const expr = `
      (() => {
        const getInfo = (sel) => {
          const el = document.querySelector(sel);
          if (!el) return null;
          const r = el.getBoundingClientRect();
          const s = window.getComputedStyle(el);
          return {
            rect: { top: r.top, bottom: r.bottom, height: r.height, left: r.left, right: r.right, width: r.width },
            marginTop: s.marginTop,
            marginBottom: s.marginBottom,
            paddingTop: s.paddingTop,
            paddingBottom: s.paddingBottom,
            fontSize: s.fontSize,
            lineHeight: s.lineHeight
          };
        };
        const photo = document.querySelector('.photo-container');
        const img = document.querySelector('.profile-img');
        const name = document.querySelector('.name');
        const photoRect = photo ? photo.getBoundingClientRect() : null;
        const imgRect = img ? img.getBoundingClientRect() : null;
        const nameRect = name ? name.getBoundingClientRect() : null;
        return {
          viewport: { width: window.innerWidth, height: window.innerHeight },
          hero: getInfo('.hero'),
          hero_left: getInfo('.hero_left'),
          photoContainer: getInfo('.photo-container'),
          profileImg: getInfo('.profile-img'),
          hero_right: getInfo('.hero_right'),
          infoBox: getInfo('.info-box'),
          name: getInfo('.name'),
          gapPhotoToName: (nameRect && photoRect) ? nameRect.top - photoRect.bottom : null,
          gapImgToName: (nameRect && imgRect) ? nameRect.top - imgRect.bottom : null
        };
      })()
    `;

    const res = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
    console.log(JSON.stringify(res.result.value, null, 2));

    // Also take screenshot
    const shotRes = await send('Page.captureScreenshot', { format: 'png' });
    const fs = require('fs');
    fs.writeFileSync(`scratch/shot_${width}.png`, Buffer.from(shotRes.data, 'base64'));

    ws.close();
  } finally {
    edge.kill();
  }
}

measure(process.argv[2] ? parseInt(process.argv[2]) : 360);
