(() => {
  window.ChatCompass = window.ChatCompass || {};
  const STORAGE_KEY = 'cc_data_v1';

  const DEFAULT_DATA = () => ({
    folders: [
      { id: 'default', name: 'Starred Chats', color: '#6366f1', createdAt: 1700000000000 }
    ],
    chats: {},
    settings: {
      panelOpen: false,
      position: 'right',
      theme: 'auto'
    }
  });

  async function getData() {
    try {
      const res = await chrome.storage.local.get(STORAGE_KEY);
      const raw = res && res[STORAGE_KEY];
      if (!raw || typeof raw !== 'object') {
        const def = DEFAULT_DATA();
        await saveData(def);
        return def;
      }
      return {
        folders: Array.isArray(raw.folders) ? raw.folders : DEFAULT_DATA().folders,
        chats: raw.chats && typeof raw.chats === 'object' ? raw.chats : {},
        settings: { ...DEFAULT_DATA().settings, ...(raw.settings || {}) }
      };
    } catch (err) {
      console.error('[ChatCompass] Storage getData error:', err);
      return DEFAULT_DATA();
    }
  }

  async function saveData(data) {
    await chrome.storage.local.set({ [STORAGE_KEY]: data });
    return data;
  }

  async function createFolder(name, color = '#6366f1') {
    const cleanName = String(name || '').trim();
    if (!cleanName) throw new Error('Folder name is required');
    const data = await getData();
    const folder = {
      id: `fld_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      color,
      createdAt: Date.now()
    };
    data.folders.push(folder);
    await saveData(data);
    return folder;
  }

  async function renameFolder(id, newName) {
    const cleanName = String(newName || '').trim();
    if (!cleanName) return null;
    const data = await getData();
    const folder = data.folders.find((f) => f.id === id);
    if (!folder) return null;
    folder.name = cleanName;
    await saveData(data);
    return folder;
  }

  async function deleteFolder(id) {
    if (!id || id === 'default') return false;
    const data = await getData();
    data.folders = data.folders.filter((f) => f.id !== id);
    for (const key of Object.keys(data.chats)) {
      if (data.chats[key].folderId === id) {
        data.chats[key].folderId = null;
      }
    }
    await saveData(data);
    return true;
  }

  async function saveChatToFolder(chatMeta, folderId = 'default') {
    if (!chatMeta || !chatMeta.platform || !chatMeta.chatId) {
      throw new Error('Invalid chat metadata');
    }
    const data = await getData();
    const key = `${chatMeta.platform}:${chatMeta.chatId}`;
    const existing = data.chats[key];
    data.chats[key] = {
      key,
      platform: chatMeta.platform,
      chatId: chatMeta.chatId,
      title: chatMeta.title || 'Untitled Chat',
      url: chatMeta.url || window.location.href,
      folderId: folderId === undefined ? 'default' : folderId,
      pinned: existing ? Boolean(existing.pinned) : Boolean(chatMeta.pinned),
      savedAt: existing ? existing.savedAt : Date.now()
    };
    await saveData(data);
    return data.chats[key];
  }

  async function removeChat(chatKey) {
    const data = await getData();
    if (data.chats[chatKey]) {
      delete data.chats[chatKey];
      await saveData(data);
      return true;
    }
    return false;
  }

  async function togglePin(chatKey) {
    const data = await getData();
    const chat = data.chats[chatKey];
    if (!chat) return null;
    chat.pinned = !chat.pinned;
    await saveData(data);
    return chat;
  }

  async function getSettings() {
    const data = await getData();
    return data.settings;
  }

  async function updateSettings(partial) {
    const data = await getData();
    data.settings = { ...data.settings, ...(partial || {}) };
    await saveData(data);
    return data.settings;
  }

  window.ChatCompass.Storage = {
    getData,
    saveData,
    createFolder,
    renameFolder,
    deleteFolder,
    saveChatToFolder,
    removeChat,
    togglePin,
    getSettings,
    updateSettings
  };
})();
