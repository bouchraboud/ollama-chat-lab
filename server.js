import express from 'express';
import fetch from 'node-fetch'; // ✅ utiliser import à la place de require
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = 3000;

// Middleware
app.use(express.json());
app.use(express.static('public'));

const OLLAMA_URL = 'http://localhost:11434/api/generate';

// Route de streaming pour communiquer avec Ollama
app.post('/api/stream', async (req, res) => {
  const { message, model = 'llama3.2' } = req.body;

  if (!message) {
    return res.status(400).json({ error: 'Message requis' });
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  try {
    const response = await fetch(OLLAMA_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, prompt: message, stream: true }),
    });

    if (!response.ok) throw new Error(`Ollama API error: ${response.statusText}`);

    const reader = response.body.getReader();
    const decoder = new TextDecoder();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value, { stream: true });
      const lines = chunk.split('\n').filter(line => line.trim());

      for (const line of lines) {
        try {
          const json = JSON.parse(line);
          if (json.response) res.write(`data: ${json.response}\n\n`);
          if (json.done) {
            res.write('data: [DONE]\n\n');
            res.end();
          }
        } catch (e) {
          console.error('Erreur de parsing JSON:', e);
        }
      }
    }
  } catch (error) {
    console.error('Erreur:', error);
    res.write(`data: Erreur de connexion à Ollama\n\n`);
    res.write('data: [DONE]\n\n');
    res.end();
  }
});

// Route de santé
app.get('/api/health', async (req, res) => {
  try {
    const response = await fetch('http://localhost:11434/api/tags');
    if (response.ok) {
      const data = await response.json();
      res.json({ status: 'ok', models: data.models });
    } else {
      res.status(503).json({ status: 'error', message: 'Ollama non disponible' });
    }
  } catch (error) {
    res.status(503).json({ status: 'error', message: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Serveur démarré sur http://localhost:${PORT}`);
  console.log(`📡 Vérifiez qu'Ollama tourne sur http://localhost:11434`);
});
