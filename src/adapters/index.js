(() => {
  window.ChatCompass = window.ChatCompass || {};

  function getActiveAdapter(hostname = window.location.hostname) {
    const adapters = [
      new window.ChatCompass.ChatGPTAdapter(),
      new window.ChatCompass.GeminiAdapter(),
      new window.ChatCompass.ClaudeAdapter()
    ];
    return adapters.find((adapter) => adapter.matches(hostname)) || null;
  }

  window.ChatCompass.Adapters = { getActiveAdapter };
})();
