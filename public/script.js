const form = document.getElementById('msgForm');
const chat = document.getElementById('chat');
const input = document.getElementById('msg');
const historyList = document.getElementById('history-list');
const newChatBtn = document.getElementById('new-chat-btn');
const sidebar = document.getElementById('sidebar');
const toggleBtn = document.getElementById('toggle-sidebar');

// Gestion de l'historique
let conversations = JSON.parse(localStorage.getItem('ollama-conversations') || '[]');
let currentConversationId = null;

// Structure d'une conversation
function createConversation() {
  return {
    id: Date.now().toString(),
    title: 'Nouvelle conversation',
    messages: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
}

// Initialiser ou charger la conversation
function initChat() {
  if (conversations.length === 0) {
    const newConv = createConversation();
    conversations.push(newConv);
    currentConversationId = newConv.id;
    saveConversations();
  } else {
    currentConversationId = conversations[0].id;
  }
  loadConversation(currentConversationId);
  renderHistory();
}

// Sauvegarder les conversations
function saveConversations() {
  localStorage.setItem('ollama-conversations', JSON.stringify(conversations));
}

// Obtenir la conversation actuelle
function getCurrentConversation() {
  return conversations.find(c => c.id === currentConversationId);
}

// Ajouter un message à la conversation
function addMessageToConversation(role, content) {
  const conv = getCurrentConversation();
  if (conv) {
    conv.messages.push({ role, content, timestamp: new Date().toISOString() });
    conv.updatedAt = new Date().toISOString();
    
    // Générer un titre basé sur le premier message
    if (conv.messages.length === 2 && role === 'assistant') {
      conv.title = conv.messages[0].content.substring(0, 50) + '...';
    }
    
    saveConversations();
    renderHistory();
  }
}

// Charger une conversation
function loadConversation(convId) {
  currentConversationId = convId;
  chat.innerHTML = '';
  
  const conv = getCurrentConversation();
  if (conv) {
    conv.messages.forEach(msg => {
      addBubble(msg.content, msg.role, false);
    });
  }
  
  renderHistory();
}

// Créer une nouvelle conversation
function startNewConversation() {
  const newConv = createConversation();
  conversations.unshift(newConv);
  currentConversationId = newConv.id;
  saveConversations();
  chat.innerHTML = '';
  renderHistory();
}

// Supprimer une conversation
function deleteConversation(convId, event) {
  event.stopPropagation();
  
  if (confirm('Voulez-vous vraiment supprimer cette conversation ?')) {
    conversations = conversations.filter(c => c.id !== convId);
    
    if (currentConversationId === convId) {
      if (conversations.length === 0) {
        startNewConversation();
      } else {
        loadConversation(conversations[0].id);
      }
    } else {
      saveConversations();
      renderHistory();
    }
  }
}

// Rendre l'historique
function renderHistory() {
  historyList.innerHTML = '';
  
  conversations.forEach(conv => {
    const item = document.createElement('div');
    item.className = 'history-item' + (conv.id === currentConversationId ? ' active' : '');
    
    const title = document.createElement('div');
    title.className = 'history-item-title';
    title.textContent = conv.title;
    
    const time = document.createElement('div');
    time.className = 'history-item-time';
    time.textContent = formatTime(conv.updatedAt);
    
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'history-item-delete';
    deleteBtn.textContent = '🗑️';
    deleteBtn.onclick = (e) => deleteConversation(conv.id, e);
    
    item.appendChild(title);
    item.appendChild(time);
    item.appendChild(deleteBtn);
    
    item.onclick = () => loadConversation(conv.id);
    
    historyList.appendChild(item);
  });
}

// Formater le temps
function formatTime(isoString) {
  const date = new Date(isoString);
  const now = new Date();
  const diff = now - date;
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  
  if (minutes < 1) return 'À l\'instant';
  if (minutes < 60) return `Il y a ${minutes} min`;
  if (hours < 24) return `Il y a ${hours}h`;
  if (days < 7) return `Il y a ${days}j`;
  return date.toLocaleDateString('fr-FR');
}

// Ajouter une bulle de message
function addBubble(text, cls = 'user', save = true) {
  const el = document.createElement('div');
  el.className = 'bubble ' + cls;
  el.innerText = text;
  chat.appendChild(el);
  chat.scrollTop = chat.scrollHeight;
  
  if (save) {
    addMessageToConversation(cls, text);
  }
  
  return el;
}

// Indicateur de frappe
function showTypingIndicator() {
  const el = document.createElement('div');
  el.className = 'bubble assistant typing-indicator';
  el.innerHTML = '<span></span><span></span><span></span>';
  el.id = 'typing-indicator';
  chat.appendChild(el);
  chat.scrollTop = chat.scrollHeight;
  return el;
}

function removeTypingIndicator() {
  const el = document.getElementById('typing-indicator');
  if (el) el.remove();
}

// Gestionnaire de soumission du formulaire
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const text = input.value.trim();
  if (!text) return;
  
  // Récupérer le modèle sélectionné
  const selectedModel = document.getElementById('model-select').value;
  
  input.value = '';
  addBubble(text, 'user');
  
  const typingIndicator = showTypingIndicator();

  try {
    const r = await fetch('/api/stream', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        message: text,
        model: selectedModel  // Envoyer le modèle sélectionné
      })
    });

    // ... reste du code inchangé
  } catch (err) {
    removeTypingIndicator();
    addBubble('❌ Erreur : ' + err.message, 'assistant');
  }
});

// Nouvelle conversation
newChatBtn.addEventListener('click', startNewConversation);

// Toggle sidebar mobile
toggleBtn.addEventListener('click', () => {
  sidebar.classList.toggle('open');
});

// Fermer la sidebar en cliquant en dehors (mobile)
document.addEventListener('click', (e) => {
  if (window.innerWidth <= 768 && 
      sidebar.classList.contains('open') && 
      !sidebar.contains(e.target) && 
      e.target !== toggleBtn) {
    sidebar.classList.remove('open');
  }
});

// Initialiser l'application
initChat();