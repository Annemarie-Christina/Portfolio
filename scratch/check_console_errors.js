const { spawn } = require('child_process');

async function checkConsole() {
  const edge = spawn('C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', [
    '--headless', '--disable-gpu', '--remote-debugging-port=9444', '--user-data-dir=c:\\dev\\Portfolio\\scratch\\edge-meas',
    'http://127.0.0.1:4242/'
  ]);
  await new Promise(r => setTimeout(r, 2000));
  const tabs = await (await fetch('http://127.0.0.1:9444/json')).json();
  const pageTab = tabs.find(t => t.type === 'page' && t.url.includes('4242')) || tabs[0];
  const ws = new WebSocket(pageTab.webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);

  const errors = [];
  const logs = [];

  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.method === 'Log.entryAdded') {
      logs.push({ source: 'Log', entry: msg.params.entry });
      if (msg.params.entry.level === 'error') {
        errors.push({ source: 'Log', entry: msg.params.entry });
      }
    }
    if (msg.method === 'Runtime.consoleAPICalled') {
      logs.push({ source: 'ConsoleAPI', type: msg.params.type, args: msg.params.args });
      if (msg.params.type === 'error') {
        errors.push({ source: 'ConsoleAPI', type: msg.params.type, args: msg.params.args });
      }
    }
    if (msg.method === 'Network.responseReceived') {
      if (msg.params.response.status >= 400) {
        errors.push({ source: 'Network', url: msg.params.response.url, status: msg.params.response.status, text: msg.params.response.statusText });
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

  await send('Log.enable');
  await send('Runtime.enable');
  await send('Network.enable');

  // Reload page to catch all startup events and network requests
  await send('Page.reload', { ignoreCache: true });

  await new Promise(r => setTimeout(r, 3000));

  console.log('=== ALL LOGS ===');
  console.log(JSON.stringify(logs, null, 2));

  console.log('=== ERRORS ===');
  console.log(JSON.stringify(errors, null, 2));

  ws.close();
  edge.kill();
}

checkConsole();
