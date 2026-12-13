(() => {
  window.ChatCompass = window.ChatCompass || {};

  class BaseAdapter {
    constructor() {
      this.platform = 'base';
    }

    matches(_hostname) {
      return false;
    }

    hashString(str) {
      let hash = 0;
      for (let i = 0; i < str.length; i += 1) {
        hash = ((hash << 5) - hash + str.charCodeAt(i)) | 0;
      }
      return Math.abs(hash).toString(36);
    }

    getChatId(url = window.location.href) {
      try {
        const parsed = new URL(url);
        return `path-${this.hashString(parsed.pathname)}`;
      } catch {
        return `path-${this.hashString(String(url))}`;
      }
    }

    getChatTitle() {
      return (document.title || 'Untitled Chat').trim();
    }

    safeQueryAll(selector) {
      try {
        return Array.from(document.querySelectorAll(selector));
      } catch {
        return [];
      }
    }

    dedupeNested(elements) {
      const set = new Set(elements);
      return elements.filter((el) => {
        let parent = el.parentElement;
        while (parent) {
          if (set.has(parent)) return false;
          parent = parent.parentElement;
        }
        return true;
      });
    }

    stripHiddenAndUiNodes(root) {
      if (!root || !root.querySelectorAll) return root;
      const noiseSelector = [
        'button',
        '[role="button"]',
        'svg',
        'style',
        'script',
        'noscript',
        'template',
        'textarea',
        'input',
        'select',
        '.cdk-visually-hidden',
        '.sr-only',
        '.visually-hidden',
        '.mat-visually-hidden',
        '[hidden]',
        '[aria-hidden="true"]',
        '.katex-html',
        '[style*="display: none"]',
        '[style*="display:none"]',
        '[style*="visibility: hidden"]',
        '[style*="visibility:hidden"]'
      ].join(', ');
      root.querySelectorAll(noiseSelector).forEach((n) => n.remove());
      return root;
    }

    extractCleanText(element) {
      if (!element) return '';
      try {
        const clone = element.cloneNode(true);
        this.stripHiddenAndUiNodes(clone);
        clone.querySelectorAll('br').forEach((br) => br.replaceWith('\n'));
        clone.querySelectorAll('p, li, h1, h2, h3, h4, h5, h6, blockquote, pre, tr').forEach((block) => {
          if (block.textContent && !block.textContent.endsWith('\n')) {
            block.appendChild(document.createTextNode('\n'));
          }
        });
        return (clone.textContent || '').replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
      } catch {
        return (element.innerText || element.textContent || '').trim();
      }
    }

    getMessages() {
      return [];
    }
  }

  window.ChatCompass.BaseAdapter = BaseAdapter;
})();
