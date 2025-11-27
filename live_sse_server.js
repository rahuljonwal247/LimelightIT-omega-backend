// Live SSE simulator
// Usage: `node live_sse_server.js` then GET http://localhost:8080/stream
const http = require('http');
const fs = require('fs');
const path = require('path');

const DATA_PATH = path.join(__dirname, 'device_stream_20min.jsonl');

// Check if file exists
if (!fs.existsSync(DATA_PATH)) {
  console.error('ERROR: device_stream_20min.jsonl not found!');
  console.error('Please place the JSONL file in the same directory as this script.');
  process.exit(1);
}

const lines = fs.readFileSync(DATA_PATH, 'utf-8').trim().split('\n');
console.log(`Loaded ${lines.length} records from JSONL file`);

const server = http.createServer((req, res) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(200, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    res.end();
    return;
  }

  if (req.url === '/stream') {
    console.log('Client connected to SSE stream');
    
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'Access-Control-Allow-Origin': '*'
    });
    
    let i = 0;
    const send = () => {
      if (i < lines.length) {
        res.write(`data: ${lines[i]}\n\n`);
        console.log(`Sent record ${i + 1}/${lines.length}`);
      }
      i = (i + 1) % lines.length;
      if (i === 0) {
        console.log('Restarting stream from beginning...');
      }
    };
    
    // Send first record immediately
    send();
    
    // Then send one record per second
    const interval = setInterval(send, 1000);
    
    // Clean up on disconnect
    req.on('close', () => {
      clearInterval(interval);
      console.log('Client disconnected');
    });
  } else if (req.url === '/') {
    res.writeHead(200, { 
      'Content-Type': 'text/html',
      'Access-Control-Allow-Origin': '*'
    });
    res.end(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>SSE Server Status</title>
        <style>
          body { font-family: Arial; max-width: 600px; margin: 50px auto; padding: 20px; }
          .status { padding: 15px; background: #e8f5e9; border-left: 4px solid #4caf50; margin: 20px 0; }
          code { background: #f5f5f5; padding: 2px 6px; border-radius: 3px; }
        </style>
      </head>
      <body>
        <h1>🟢 SSE Server Running</h1>
        <div class="status">
          <strong>Status:</strong> Active<br>
          <strong>Records:</strong> ${lines.length}<br>
          <strong>Stream endpoint:</strong> <code>http://localhost:8080/stream</code>
        </div>
        <h2>Test Stream:</h2>
        <pre id="output" style="background: #f5f5f5; padding: 15px; max-height: 300px; overflow: auto;"></pre>
        <script>
          const output = document.getElementById('output');
          const eventSource = new EventSource('/stream');
          let count = 0;
          eventSource.onmessage = (e) => {
            count++;
            const data = JSON.parse(e.data);
            output.textContent = \`Record #\${count}\\n\${JSON.stringify(data, null, 2)}\`;
          };
        </script>
      </body>
      </html>
    `);
  } else {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not Found. Use /stream for SSE endpoint.');
  }
});

server.listen(8080, () => {
  console.log('╔════════════════════════════════════════════╗');
  console.log('║  SSE Server Running Successfully! 🚀       ║');
  console.log('╚════════════════════════════════════════════╝');
  console.log('');
  console.log('📡 Stream endpoint: http://localhost:8080/stream');
  console.log('🌐 Status page:     http://localhost:8080');
  console.log('');
  console.log('Streaming', lines.length, 'records at 1 Hz...');
  console.log('Press Ctrl+C to stop');
  console.log('');
});