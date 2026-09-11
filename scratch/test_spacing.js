const { spawn } = require('child_process');
const fs = require('fs');

async function testStyle(cssOverride, testName) {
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
    const ws = new WebSocket(pageTab.webSocketDebuggerUrl);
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
      width: 360,
      height: 800,
      deviceScaleFactor: 1,
      mobile: true
    });

    await new Promise(r => setTimeout(r, 500));

    // Inject override CSS
    const injectExpr = `
      (() => {
        const style = document.createElement('style');
        style.id = 'test-override';
        style.textContent = \`${cssOverride}\`;
        document.head.appendChild(style);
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
          photoBottom: photoR.bottom,
          imgBottom: imgR.bottom,
          leftBottom: leftR.bottom,
          rightTop: rightR.top,
          nameTop: nameR.top,
          nameHeight: nameR.height,
          nameLineHeight: window.getComputedStyle(name).lineHeight,
          gapPhotoToName: nameR.top - photoR.bottom,
          gapImgToName: nameR.top - imgR.bottom
        };
      })()
    `;

    const res = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
    console.log(testName, JSON.stringify(res.result.value, null, 2));

    const shotRes = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(`scratch/test_${testName}.png`, Buffer.from(shotRes.data, 'base64'));

    ws.close();
  } finally {
    edge.kill();
  }
}

async function run() {
  // Test 1: Fix hero_left flex layout, hero_right margin-top: 8px (box gap = 8px)
  await testStyle(`
    @media (max-width: 960px) {
      .hero_left {
        display: flex !important;
        flex-direction: column !important;
        align-items: center !important;
        justify-content: flex-start !important;
      }
      .hero_left .photo-container {
        margin-top: 6px !important;
      }
      .hero_right {
        margin-top: 8px !important;
      }
    }
  `, 'box_8px');

  // Test 2: Same + line-height: normal on .name
  await testStyle(`
    @media (max-width: 960px) {
      .hero_left {
        display: flex !important;
        flex-direction: column !important;
        align-items: center !important;
        justify-content: flex-start !important;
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
  `, 'box_8px_normal_lh');
}

run();
