(() => {
  window.ChatCompass = window.ChatCompass || {};
  const BaseAdapter = window.ChatCompass.BaseAdapter;

  class ChatGPTAdapter extends BaseAdapter {
    constructor() {
      super();
      this.platform = 'chatgpt';
      this.userSelectors = [
        '[data-message-author-role="user"]',
        'article[data-testid^="conversation-turn-"] [data-message-author-role="user"]'
      ];
      this.assistantSelectors = [
        '[data-message-author-role="assistant"]',
        'article[data-testid^="conversation-turn-"] [data-message-author-role="assistant"]'
      ];
    }

    matches(hostname) {
      return hostname === 'chatgpt.com' || hostname === 'chat.openai.com';
    }

    getChatId(url = window.location.href) {
      try {
        const parsed = new URL(url);
        const match = parsed.pathname.match(/\/(?:c|g\/[^/]+\/c)\/([a-zA-Z0-9-]+)/);
        if (match && match[1]) return match[1];
        return super.getChatId(url);
      } catch {
        return super.getChatId(url);
      }
    }

    getChatTitle() {
      const raw = (document.title || '').replace(/\s*[-|]\s*ChatGPT\s*$/i, '').trim();
      if (raw && raw.toLowerCase() !== 'chatgpt') return raw;
      try {
        const active = document.querySelector('nav a[aria-current="page"], nav li a.bg-token-sidebar-surface-secondary');
        if (active && active.textContent.trim()) return active.textContent.trim();
      } catch {}
      return raw || 'ChatGPT Conversation';
    }

    getMessages() {
      const combined = this.safeQueryAll('[data-message-author-role="user"], [data-message-author-role="assistant"]');
      const nodes = this.dedupeNested(combined);
      return nodes.map((el, idx) => {
        const roleAttr = el.getAttribute('data-message-author-role');
        const role = roleAttr === 'user' ? 'user' : 'assistant';
        const contentNode = el.querySelector('.markdown, .whitespace-pre-wrap') || el;
        return {
          id: el.getAttribute('data-message-id') || `msg-${idx}`,
          role,
          text: this.extractCleanText(contentNode),
          html: contentNode.innerHTML || '',
          element: el
        };
      }).filter((m) => m.text.length > 0);
    }
  }

  window.ChatCompass.ChatGPTAdapter = ChatGPTAdapter;
})();
