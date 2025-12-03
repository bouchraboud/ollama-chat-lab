import express from 'express';
import { WebSocketServer } from 'ws';
import http from 'http';

const app = express();
app.use(express.json());
app.use(express.static('public'));

const server = http.createServer(app);
const wss = new WebSocketServer({ server });

const OLLAMA_URL = 'http://127.0.0.1:11434/api/generate';

wss.on('connection', (ws) => {
  console.log('Client connecté');
  
  ws.on('message', async (data) => {
    try {
      const { message, model = 'llama3.2' } = JSON.parse(data);
      
      const r = await fetch(OLLAMA_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          prompt: message,
          stream: true
        })
      });

      const reader = r.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          ws.send(JSON.stringify({ type: 'done' }));
          break;
        }

        const text = decoder.decode(value);
        const lines = text.split('\n').filter(l => l.trim());
        
        for (const line of lines) {
          try {
            const json = JSON.parse(line);
            if (json.response) {
              ws.send(JSON.stringify({ 
                type: 'token', 
                content: json.response 
              }));
            }
          } catch (e) {
            console.error('Parse error:', e);
          }
        }
      }
    } catch (err) {
      ws.send(JSON.stringify({ 
        type: 'error', 
        message: err.message 
      }));
    }
  });

  ws.on('close', () => {
    console.log('Client déconnecté');
  });
});

server.listen(3000, () => {
  console.log('WebSocket server running on http://localhost:3000');
});
