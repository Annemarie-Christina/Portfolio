const { spawn } = require('child_process');

async function check() {
  const edge = spawn('C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', [
    '--headless', '--disable-gpu', '--remote-debugging-port=9555', '--user-data-dir=c:\\dev\\Portfolio\\scratch\\edge-meas2',
    'about:blank'
  ]);
  await new Promise(r => setTimeout(r, 2000));
  const tabs = await (await fetch('http://127.0.0.1:9555/json')).json();
  const pageTab = tabs.find(t => t.type === 'page') || tabs[0];
  const ws = new WebSocket(pageTab.webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);

  const events = [];

  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.method === 'Runtime.exceptionThrown') {
      events.push({ type: 'EXCEPTION', data: msg.params });
    }
    if (msg.method === 'Runtime.consoleAPICalled') {
      events.push({ type: 'CONSOLE', level: msg.params.type, args: msg.params.args });
    }
    if (msg.method === 'Log.entryAdded') {
      events.push({ type: 'LOG', data: msg.params.entry });
    }
    if (msg.method === 'Network.responseReceived') {
      if (msg.params.response.status >= 400) {
        events.push({ type: 'HTTP_ERROR', status: msg.params.response.status, url: msg.params.response.url });
      }
    }
    if (msg.method === 'Network.loadingFailed') {
      events.push({ type: 'LOAD_FAILED', error: msg.params.errorText, url: msg.params.requestId });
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

  await send('Runtime.enable');
  await send('Log.enable');
  await send('Network.enable');
  await send('Page.enable');

  await send('Page.navigate', { url: 'http://127.0.0.1:4242/' });

  await new Promise(r => setTimeout(r, 4000));

  console.log('Detected events:', JSON.stringify(events, null, 2));

  ws.close();
  edge.kill();
}

check();
