const http = require('http'), fs = require('fs'), { spawn } = require('child_process'), { WebSocketServer } = require('ws');
const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(fs.readFileSync(__dirname + '/index.html'));
});
new WebSocketServer({ server, maxPayload: 4e6 }).on('connection', ws => {
  let ff;
  ws.on('message', (data, binary) => {
    if (binary) { if (ff && ff.stdin.writable) ff.stdin.write(data); return; }
    if (ff) return;
    let m; try { m = JSON.parse(data); } catch { return ws.close(); }
    if (!process.env.PASSWORD || m.password !== process.env.PASSWORD) return ws.close(1008, 'Wrong relay password.');
    if (!/^[\w-]{10,60}$/.test(m.key)) return ws.close(1008, 'That stream key looks wrong.');
    ff = spawn('ffmpeg', ['-loglevel', 'quiet', '-i', 'pipe:0', '-c:v', 'copy', '-c:a', 'aac', '-ar', '44100', '-b:a', '128k',
      '-f', 'flv', 'rtmps://a.rtmps.youtube.com:443/live2/' + m.key]);
    ff.stdin.on('error', () => {});
    ff.on('error', () => ws.close(1011, 'The video tool did not start.'));
    ff.on('close', () => ws.close(1011, 'The YouTube connection stopped. Check your key.'));
    ws.send('ok');
  });
  ws.on('close', () => ff && ff.kill('SIGKILL'));
});
server.listen(process.env.PORT || 3000);
