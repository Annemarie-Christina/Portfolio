const { spawn } = require('child_process');

async function test() {
  const ng = spawn('npx.cmd', ['ng', 'serve', '--port', '4200'], { shell: true });
  await new Promise(r => setTimeout(r, 6000));
  const fonts = [
    '/fonts/Anta-Regular.ttf',
    '/fonts/JosefinSans-Regular.ttf',
    '/fonts/JosefinSans-Medium.ttf',
    '/fonts/JosefinSans-Bold.ttf'
  ];
  for (const f of fonts) {
    try {
      const res = await fetch('http://localhost:4200' + f);
      console.log(f, res.status, res.headers.get('content-type'));
    } catch(e) {
      console.log(f, e.message);
    }
  }
  ng.kill();
}

test();
