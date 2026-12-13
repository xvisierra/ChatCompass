const STORAGE_KEY = 'cc_data_v1';

const DEFAULT_DATA = {
  folders: [
    { id: 'default', name: 'Starred Chats', color: '#6366f1', createdAt: 1700000000000 }
  ],
  chats: {},
  settings: {
    panelOpen: false,
    position: 'right',
    theme: 'auto'
  }
};

chrome.runtime.onInstalled.addListener(async () => {
  try {
    const res = await chrome.storage.local.get(STORAGE_KEY);
    if (!res || !res[STORAGE_KEY]) {
      await chrome.storage.local.set({ [STORAGE_KEY]: DEFAULT_DATA });
    }
  } catch (err) {
    console.error('[ChatCompass] Failed to initialize storage:', err);
  }
});
