(() => {
  window.ChatCompass = window.ChatCompass || {};
  const BaseAdapter = window.ChatCompass.BaseAdapter;

  class ClaudeAdapter extends BaseAdapter {
    constructor() {
      super();
      this.platform = 'claude';
      this.combinedSelector = [
        '[data-testid="user-message"]',
        '.font-claude-message',
        '[data-is-streaming]',
        '.font-user-message'
      ].join(', ');
    }

    matches(hostname) {
      return hostname === 'claude.ai';
    }

    getChatId(url = window.location.href) {
      try {
        const parsed = new URL(url);
        const match = parsed.pathname.match(/\/chat\/([a-zA-Z0-9-]+)/);
        if (match && match[1]) return match[1];
        return super.getChatId(url);
      } catch {
        return super.getChatId(url);
      }
    }

    getChatTitle() {
      const raw = (document.title || '').replace(/\s*[-|]\s*Claude\s*$/i, '').trim();
      if (raw && raw.toLowerCase() !== 'claude') return raw;
      try {
        const active = document.querySelector('[data-testid="chat-title-button"], nav a[aria-current="page"]');
        if (active && active.textContent.trim()) return active.textContent.trim();
      } catch {}
      return raw || 'Claude Conversation';
    }

    getMessages() {
      const matched = this.dedupeNested(this.safeQueryAll(this.combinedSelector));
      return matched.map((el, idx) => {
        const testId = (el.getAttribute('data-testid') || '').toLowerCase();
        const cls = (el.className && typeof el.className === 'string' ? el.className : '').toLowerCase();
        const isUser = testId === 'user-message' || cls.includes('font-user-message');
        return {
          id: el.getAttribute('data-testid') || `msg-${idx}`,
          role: isUser ? 'user' : 'assistant',
          text: this.extractCleanText(el),
          html: el.innerHTML || '',
          element: el
        };
      }).filter((m) => m.text.length > 0);
    }
  }

  window.ChatCompass.ClaudeAdapter = ClaudeAdapter;
})();
