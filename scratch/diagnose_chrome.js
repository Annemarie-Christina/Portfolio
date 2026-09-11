const { spawn } = require('child_process');

async function diagnoseChrome() {
  const chrome = spawn('C:\\Users\\anneh\\AppData\\Local\\Google\\Chrome\\Application\\chrome.exe', [
    '--headless', '--disable-gpu', '--remote-debugging-port=9888', '--user-data-dir=c:\\dev\\Portfolio\\scratch\\chrome-meas',
    'http://localhost:4200/'
  ]);
  await new Promise(r => setTimeout(r, 2000));
  const tabs = await (await fetch('http://127.0.0.1:9888/json')).json();
  const pageTab = tabs.find(t => t.type === 'page' && t.url.includes('4200')) || tabs[0];
  const ws = new WebSocket(pageTab.webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);

  const entries = [];

  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.method === 'Console.messageAdded') {
      entries.push({ type: 'Console.messageAdded', level: msg.params.message.level, text: msg.params.message.text, url: msg.params.message.url });
    }
    if (msg.method === 'Runtime.consoleAPICalled') {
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

  await new Promise(r => setTimeout(r, 4000));

  console.log('Chrome entries:', JSON.stringify(entries, null, 2));

  ws.close();
  chrome.kill();
}

diagnoseChrome();
