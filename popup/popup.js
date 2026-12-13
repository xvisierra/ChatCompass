const STORAGE_KEY = 'cc_data_v1';

async function loadState() {
  const res = await chrome.storage.local.get(STORAGE_KEY);
  const data = (res && res[STORAGE_KEY]) || { folders: [], chats: {} };
  const chats = Object.values(data.chats || {}).sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
  const folders = Array.isArray(data.folders) ? data.folders : [];

  document.getElementById('chatCount').textContent = String(chats.length);
  document.getElementById('folderCount').textContent = String(folders.length);
  return chats;
}

function renderChats(chats, query = '') {
  const listEl = document.getElementById('chatList');
  listEl.innerHTML = '';
  const q = query.trim().toLowerCase();
  const filtered = chats.filter((c) => !q || (c.title || '').toLowerCase().includes(q) || (c.platform || '').toLowerCase().includes(q));

  if (!filtered.length) {
    const empty = document.createElement('div');
    empty.className = 'pp-empty';
    empty.textContent = chats.length ? 'No matching chats.' : 'No saved chats yet.';
    listEl.appendChild(empty);
    return;
  }

  filtered.forEach((chat) => {
    const a = document.createElement('a');
    a.className = 'pp-item';
    a.href = chat.url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';

    const title = document.createElement('span');
    title.className = 'pp-item-title';
    title.textContent = chat.title || 'Untitled Chat';

    const badge = document.createElement('span');
    badge.className = `pp-badge pp-${chat.platform}`;
    badge.textContent = chat.platform;

    a.appendChild(title);
    a.appendChild(badge);
    listEl.appendChild(a);
  });
}

document.addEventListener('DOMContentLoaded', async () => {
  let chats = await loadState();
  renderChats(chats);

  document.getElementById('quickSearch').addEventListener('input', (e) => {
    renderChats(chats, e.target.value);
  });

  document.getElementById('togglePanelBtn').addEventListener('click', () => {
    if (chrome.tabs && chrome.tabs.query) {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs && tabs[0] && tabs[0].id) {
          chrome.tabs.sendMessage(tabs[0].id, { type: 'CC_TOGGLE_PANEL' }, () => {
            if (chrome.runtime.lastError) {
              const listEl = document.getElementById('chatList');
              const note = document.createElement('div');
              note.className = 'pp-empty';
              note.textContent = 'Open ChatGPT, Gemini, or Claude to use the side panel.';
              listEl.prepend(note);
              return;
            }
            window.close();
          });
        }
      });
    }
  });

  if (chrome.storage && chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener(async () => {
      chats = await loadState();
      const q = document.getElementById('quickSearch').value;
      renderChats(chats, q);
    });
  }
});
