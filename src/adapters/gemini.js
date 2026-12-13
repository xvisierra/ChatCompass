(() => {
  window.ChatCompass = window.ChatCompass || {};
  const BaseAdapter = window.ChatCompass.BaseAdapter;

  class GeminiAdapter extends BaseAdapter {
    constructor() {
      super();
      this.platform = 'gemini';
      this.combinedSelector = [
        'user-query',
        'model-response',
        '.user-query-container',
        '.model-response-container',
        '[data-test-id="user-query"]',
        '[data-test-id="model-response"]'
      ].join(', ');
    }

    matches(hostname) {
      return hostname === 'gemini.google.com';
    }

    getChatId(url = window.location.href) {
      try {
        const parsed = new URL(url);
        const match = parsed.pathname.match(/\/app\/([a-zA-Z0-9_-]+)/);
        if (match && match[1]) return match[1];
        return super.getChatId(url);
      } catch {
        return super.getChatId(url);
      }
    }

    getChatTitle() {
      const raw = (document.title || '')
        .replace(/^(?:Google\s+)?Gemini\s*[-|]\s*/i, '')
        .replace(/\s*[-|]\s*(Google\s+)?Gemini\s*$/i, '')
        .trim();
      if (raw && raw.toLowerCase() !== 'gemini') return raw;
      try {
        const active = document.querySelector('.conversation.selected .conversation-title, [aria-current="page"]');
        if (active && active.textContent.trim()) return active.textContent.trim();
      } catch {}
      return raw || 'Gemini Conversation';
    }

    sanitizeMessageNode(contentNode, isUser) {
      const cleanNode = contentNode.cloneNode(true);
      this.stripHiddenAndUiNodes(cleanNode);

      // Remove screen-reader / label headings like "You said" or "Gemini said"
      cleanNode.querySelectorAll('h1, h2, h3, h4, h5, h6, span, div, p').forEach((n) => {
        if (n.children.length === 0 || /^H[1-6]$/.test(n.tagName)) {
          const txt = (n.textContent || '').trim();
          if (/^(you said|gemini said):?$/i.test(txt)) {
            n.remove();
          }
        }
      });

      // Deduplicate mirrored sibling query containers if present
      if (isUser) {
        const queryBlocks = Array.from(cleanNode.querySelectorAll('.query-text, .query-text-line'));
        const seen = new Set();
        queryBlocks.forEach((qb) => {
          const t = (qb.textContent || '').trim();
          if (!t) return;
          if (seen.has(t)) {
            qb.remove();
          } else {
            seen.add(t);
          }
        });
      }

      return cleanNode;
    }

    getMessages() {
      const matched = this.dedupeNested(this.safeQueryAll(this.combinedSelector));
      return matched.map((el, idx) => {
        const tag = (el.tagName || '').toLowerCase();
        const cls = (el.className && typeof el.className === 'string' ? el.className : '').toLowerCase();
        const testId = (el.getAttribute('data-test-id') || '').toLowerCase();
        const isUser = tag.includes('user') || cls.includes('user') || testId.includes('user');

        let contentNode = el;
        if (isUser) {
          const visibleQueryText = Array.from(el.querySelectorAll('.query-text')).find(
            (n) => !n.closest('[aria-hidden="true"], .cdk-visually-hidden')
          );
          contentNode = visibleQueryText || el.querySelector('.user-query-bubble-with-background, .query-content') || el;
        } else {
          contentNode = el.querySelector('message-content .markdown, .markdown, message-content') || el;
        }

        const cleanNode = this.sanitizeMessageNode(contentNode, isUser);
        return {
          id: el.id || `msg-${idx}`,
          role: isUser ? 'user' : 'assistant',
          text: this.extractCleanText(cleanNode),
          html: cleanNode.innerHTML || '',
          element: el
        };
      }).filter((m) => m.text.length > 0);
    }
  }

  window.ChatCompass.GeminiAdapter = GeminiAdapter;
})();
