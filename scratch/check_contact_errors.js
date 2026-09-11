const { spawn } = require('child_process');

async function checkContact() {
  const ng = spawn('npx.cmd', ['ng', 'serve', '--port', '4200'], { shell: true });
  await new Promise(r => setTimeout(r, 6000));

  const chrome = spawn('C:\\Users\\anneh\\AppData\\Local\\Google\\Chrome\\Application\\chrome.exe', [
    '--headless', '--disable-gpu', '--remote-debugging-port=9999', '--user-data-dir=c:\\dev\\Portfolio\\scratch\\chrome-meas7',
    'http://localhost:4200/#contact'
  ]);
  await new Promise(r => setTimeout(r, 3000));

  const tabs = await (await fetch('http://127.0.0.1:9999/json')).json();
  const pageTab = tabs.find(t => t.type === 'page') || tabs[0];
  const ws = new WebSocket(pageTab.webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);

  const entries = [];
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    entries.push(m);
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

  await new Promise(r => setTimeout(r, 3000));

  const filtered = entries.filter(e => 
    e.method === 'Console.messageAdded' || 
    e.method === 'Runtime.consoleAPICalled' || 
    e.method === 'Runtime.exceptionThrown' ||
    (e.method === 'Log.entryAdded' && e.params.entry.level === 'error') ||
    (e.method === 'Network.responseReceived' && e.params.response.status >= 400)
  );

  console.log('Filtered errors on #contact:', JSON.stringify(filtered, null, 2));

  ws.close();
  chrome.kill();
  ng.kill();
}

checkContact();
