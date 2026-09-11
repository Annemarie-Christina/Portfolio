const { spawn } = require('child_process');

async function diagnose() {
  const edge = spawn('C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', [
    '--headless', '--disable-gpu', '--remote-debugging-port=9666', '--user-data-dir=c:\\dev\\Portfolio\\scratch\\edge-meas5',
    'http://localhost:4200/'
  ]);
  await new Promise(r => setTimeout(r, 2000));
  const tabs = await (await fetch('http://127.0.0.1:9666/json')).json();
  const pageTab = tabs.find(t => t.type === 'page' && t.url.includes('4200')) || tabs[0];
  const ws = new WebSocket(pageTab.webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);

  const entries = [];

  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.method === 'Console.messageAdded' && msg.params.message.level !== 'debug') {
      entries.push({ type: 'Console.messageAdded', level: msg.params.message.level, text: msg.params.message.text, url: msg.params.message.url });
    }
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type !== 'debug') {
      entries.push({ type: 'consoleAPICalled', level: msg.params.type, args: msg.params.args });
    }
    if (msg.method === 'Log.entryAdded') {
      entries.push({ type: 'Log.entryAdded', level: msg.params.entry.level, text: msg.params.entry.text });
    }
    if (msg.method === 'Runtime.exceptionThrown') {
      entries.push({ type: 'exceptionThrown', details: msg.params.exceptionDetails });
    }
    if (msg.method === 'Network.responseReceived') {
      if (msg.params.response.status >= 400) {
        entries.push({ type: 'HTTP_ERROR', status: msg.params.response.status, url: msg.params.response.url });
      }
    }
  };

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

  await send('Console.enable');
  await send('Runtime.enable');
  await send('Log.enable');
  await send('Network.enable');

  // Trigger interactions
  const interact = `
    (() => {
      const errors = [];
      try {
        // 1. Click all nav links
        document.querySelectorAll('a').forEach(a => {
          try { a.click(); } catch(e) { errors.push({ link: a.href, err: e.message }); }
        });

        // 2. Click project selectors
        document.querySelectorAll('.project-card, .project-tab, [class*=\"project\"]').forEach(p => {
          try { p.click(); } catch(e) {}
        });

        // 3. Submit contact form
        const submitBtn = document.querySelector('button[type=\"submit\"], .submit-btn');
        if (submitBtn) submitBtn.click();

        // 4. Toggle modal
        const priv = document.querySelector('.privacy-link');
        if (priv) priv.click();
        const back = document.querySelector('.legal-back-btn');
        if (back) back.click();

        // 5. Toggle mobile menu
        const menu = document.querySelector('.menu-toggle');
        if (menu) { menu.click(); menu.click(); }
      } catch(e) {
        errors.push({ general: e.message });
      }
      return errors;
    })()
  `;

  const ir = await send('Runtime.evaluate', { expression: interact, returnByValue: true });
  console.log('Interaction errors:', ir.result.value);

  await new Promise(r => setTimeout(r, 2000));

  console.log('Entries captured:', JSON.stringify(entries, null, 2));

  ws.close();
  edge.kill();
}

diagnose();
