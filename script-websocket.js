let ws = null;

function connectWebSocket() {
  ws = new WebSocket('ws://localhost:3000');
  
  ws.onopen = () => {
    console.log('✅ WebSocket connecté');
  };
  
  ws.onclose = () => {
    console.log('❌ WebSocket déconnecté');
    // Reconnexion automatique après 3s
    setTimeout(connectWebSocket, 3000);
  };
  
  ws.onerror = (error) => {
    console.error('Erreur WebSocket:', error);
  };
}

connectWebSocket();

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const text = input.value.trim();
  if (!text) return;
  
  if (ws.readyState !== WebSocket.OPEN) {
    addBubble('❌ Connexion perdue, reconnexion...', 'assistant');
    return;
  }
  
  input.value = '';
  addBubble(text, 'user');
  
  const assistantBubble = addBubble('', 'assistant');
  
  // Gestionnaire temporaire pour cette réponse
  const messageHandler = (event) => {
    const data = JSON.parse(event.data);
    
    if (data.type === 'token') {
      assistantBubble.innerText += data.content;
      chat.scrollTop = chat.scrollHeight;
    } else if (data.type === 'done') {
      ws.removeEventListener('message', messageHandler);
      addMessageToConversation('assistant', assistantBubble.innerText);
    } else if (data.type === 'error') {
      assistantBubble.innerText = '❌ Erreur : ' + data.message;
      ws.removeEventListener('message', messageHandler);
    }
  };
  
  ws.addEventListener('message', messageHandler);
  
  // Envoyer le message
  ws.send(JSON.stringify({ 
    message: text,
    model: 'llama3.2'
  }));
});