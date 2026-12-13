(() => {
  if (document.getElementById('chatcompass-root')) return;

  const adapter = window.ChatCompass?.Adapters?.getActiveAdapter();
  if (!adapter) return;

  const widget = new window.ChatCompass.Widget(adapter);

  window.ChatCompass.Storage.getSettings().then((settings) => {
    if (settings && settings.panelOpen) {
      widget.toggle(true);
    }
  }).catch(() => {});

  // Keyboard shortcuts: Alt + Shift + C to toggle, Escape to close
  window.addEventListener('keydown', (e) => {
    if (e.altKey && e.shiftKey && (e.key === 'C' || e.key === 'c')) {
      e.preventDefault();
      widget.toggle();
    } else if (e.key === 'Escape' && widget.isOpen) {
      widget.toggle(false);
    }
  });

  // Popup message listener
  if (chrome.runtime && chrome.runtime.onMessage) {
    chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
      if (msg && msg.type === 'CC_TOGGLE_PANEL') {
        widget.toggle();
        sendResponse({ ok: true, isOpen: widget.isOpen });
      }
    });
  }

  // SPA navigation watcher
  let lastUrl = window.location.href;
  let navTimers = [];
  const checkUrlChange = () => {
    if (window.location.href !== lastUrl) {
      lastUrl = window.location.href;
      widget.outlineFilter = '';
      widget.activeMsgId = null;
      navTimers.forEach((t) => clearTimeout(t));
      navTimers = [
        setTimeout(() => widget.refreshMessages(true), 400),
        setTimeout(() => widget.refreshMessages(true), 1200)
      ];
    }
  };
  setInterval(checkUrlChange, 800);
  window.addEventListener('popstate', checkUrlChange);

  // Debounced MutationObserver (400ms) for new prompts without streaming lag
  let mutTimer = null;
  const observer = new MutationObserver(() => {
    if (mutTimer) clearTimeout(mutTimer);
    mutTimer = setTimeout(() => widget.refreshMessages(), 400);
  });
  observer.observe(document.body, { childList: true, subtree: true });
})();
