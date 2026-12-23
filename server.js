const http = require('http'), fs = require('fs'), { spawn } = require('child_process'), { WebSocketServer } = require('ws');
const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(fs.readFileSync(__dirname + '/index.html'));
});
new WebSocketServer({ server, maxPayload: 4e6 }).on('connection', ws => {
  let ff;
  console.log('Page connected');
  ws.on('error', e => console.log('Socket error: ' + e.message));
  ws.on('message', (data, binary) => {
    if (binary) { if (ff && ff.stdin.writable) ff.stdin.write(data); return; }
    if (ff) return;
    let m; try { m = JSON.parse(data); } catch { return ws.close(); }
    if (!process.env.PASSWORD || m.password !== process.env.PASSWORD) return ws.close(1008, 'Wrong relay password.');
    if (!/^[\w-]{10,60}$/.test(m.key)) return ws.close(1008, 'That stream key looks wrong.');
    console.log('Password and key format OK. Starting ffmpeg');
    ff = spawn('ffmpeg', ['-loglevel', 'error', '-i', 'pipe:0', '-c:v', 'copy', '-c:a', 'aac', '-ar', '44100', '-b:a', '128k',
      '-f', 'flv', 'rtmps://a.rtmps.youtube.com:443/live2/' + m.key]);
    ff.stdin.on('error', () => {});
    ff.stderr.on('data', d => console.log('ffmpeg: ' + String(d).split(m.key).join('[key hidden]')));
    ff.on('error', () => ws.close(1011, 'The video tool did not start.'));
    ff.on('exit', (code, signal) => console.log('ffmpeg stopped, code ' + code + ', signal ' + signal));
    ff.on('close', () => ws.close(1011, 'The YouTube connection stopped. Check your key.'));
    ws.send('ok');
  });
  ws.on('close', code => { console.log('Page disconnected, code ' + code); if (ff) ff.kill('SIGKILL'); });
});
server.listen(process.env.PORT || 3000);
