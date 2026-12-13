(() => {
  window.ChatCompass = window.ChatCompass || {};

  function getShadowStyles() {
    return `
      :host {
        --cc-bg: rgba(251, 251, 250, 0.96);
        --cc-surface: #F3F2EE;
        --cc-surface-elevated: #FFFFFF;
        --cc-text: #18181B;
        --cc-muted: #5F5F5A;
        --cc-border: rgba(24, 24, 27, 0.11);
        --cc-accent: #0F766E;
        --cc-accent-hover: #0D5D57;
        --cc-accent-soft: rgba(15, 118, 110, 0.11);
        --cc-danger: #DC2626;
        --cc-shadow: 0 14px 36px rgba(24, 24, 27, 0.14);
        font-family: 'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif;
        font-size: 16px;
        line-height: 1.4;
      }
      :host([data-cc-theme="dark"]) {
        --cc-bg: rgba(20, 22, 25, 0.96);
        --cc-surface: #1C1F24;
        --cc-surface-elevated: #23272D;
        --cc-text: #F3F4F6;
        --cc-muted: #9CA3AF;
        --cc-border: rgba(255, 255, 255, 0.11);
        --cc-accent: #2DD4BF;
        --cc-accent-hover: #14B8A6;
        --cc-accent-soft: rgba(45, 212, 191, 0.14);
        --cc-danger: #F87171;
        --cc-shadow: 0 16px 40px rgba(0, 0, 0, 0.48);
      }
      * { box-sizing: border-box; margin: 0; padding: 0; }

      .cc-pill:focus-visible,
      .cc-close:focus-visible,
      .cc-tab:focus-visible,
      .cc-outline-item:focus-visible,
      .cc-btn:focus-visible,
      .cc-chat-link:focus-visible,
      .cc-input:focus-visible {
        outline: 2px solid var(--cc-accent);
        outline-offset: 2px;
      }

      .cc-pill {
        position: fixed;
        right: 16px;
        top: 50%;
        transform: translateY(-50%);
        z-index: 2147483640;
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 8px 12px;
        border-radius: 999px;
        background: var(--cc-bg);
        color: var(--cc-text);
        border: 1px solid var(--cc-border);
        box-shadow: var(--cc-shadow);
        backdrop-filter: blur(14px);
        cursor: pointer;
        font-size: 12.5px;
        font-weight: 600;
        transition: border-color 0.15s ease, transform 0.15s ease;
      }
      .cc-pill:hover {
        border-color: var(--cc-accent);
        transform: translateY(calc(-50% - 1px));
      }
      .cc-pill-icon {
        display: inline-flex;
        color: var(--cc-accent);
      }
      .cc-pill-badge {
        background: var(--cc-accent);
        color: #0F172A;
        border-radius: 999px;
        padding: 1px 7px;
        font-size: 11px;
        font-weight: 700;
        font-variant-numeric: tabular-nums;
      }
      :host(:not([data-cc-theme="dark"])) .cc-pill-badge {
        color: #FFFFFF;
      }

      .cc-drawer {
        position: fixed;
        top: 0;
        right: 0;
        width: 352px;
        max-width: calc(100vw - 16px);
        height: 100vh;
        z-index: 2147483641;
        background: var(--cc-bg);
        color: var(--cc-text);
        border-left: 1px solid var(--cc-border);
        box-shadow: var(--cc-shadow);
        backdrop-filter: blur(18px);
        display: flex;
        flex-direction: column;
        transform: translateX(100%);
        transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .cc-drawer.open { transform: translateX(0); }

      .cc-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 13px 14px;
        border-bottom: 1px solid var(--cc-border);
      }
      .cc-brand {
        display: flex;
        align-items: center;
        gap: 8px;
        font-weight: 650;
        font-size: 14px;
        letter-spacing: -0.015em;
      }
      .cc-brand-icon {
        display: inline-flex;
        color: var(--cc-accent);
      }
      .cc-header-right {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .cc-turn-count {
        font-size: 11px;
        font-weight: 600;
        color: var(--cc-muted);
        background: var(--cc-surface);
        border: 1px solid var(--cc-border);
        border-radius: 999px;
        padding: 2px 8px;
        font-variant-numeric: tabular-nums;
      }
      .cc-close {
        background: transparent;
        border: 1px solid var(--cc-border);
        color: var(--cc-muted);
        border-radius: 7px;
        width: 28px;
        height: 28px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        font-size: 15px;
        transition: color 0.15s ease, border-color 0.15s ease, background-color 0.15s ease;
      }
      .cc-close:hover {
        color: var(--cc-text);
        border-color: var(--cc-accent);
        background: var(--cc-surface);
      }

      .cc-tabs {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 4px;
        padding: 6px 12px;
        border-bottom: 1px solid var(--cc-border);
        background: var(--cc-surface);
      }
      .cc-tab {
        padding: 7px 6px;
        border: none;
        border-radius: 7px;
        background: transparent;
        color: var(--cc-muted);
        font-size: 12.5px;
        font-weight: 600;
        cursor: pointer;
        transition: color 0.15s ease, background-color 0.15s ease;
      }
      .cc-tab:hover { color: var(--cc-text); }
      .cc-tab.active {
        color: var(--cc-text);
        background: var(--cc-surface-elevated);
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
      }

      .cc-body {
        flex: 1;
        overflow-y: auto;
        scrollbar-width: thin;
        scrollbar-gutter: stable;
        padding: 12px 14px;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .cc-body::-webkit-scrollbar { width: 6px; }
      .cc-body::-webkit-scrollbar-track { background: transparent; }
      .cc-body::-webkit-scrollbar-thumb {
        background: var(--cc-border);
        border-radius: 999px;
      }

      .cc-search-wrap {
        position: relative;
        display: flex;
        align-items: center;
      }
      .cc-search-icon {
        position: absolute;
        left: 10px;
        color: var(--cc-muted);
        pointer-events: none;
        display: inline-flex;
      }
      .cc-input {
        width: 100%;
        padding: 8px 10px;
        border-radius: 8px;
        border: 1px solid var(--cc-border);
        background: var(--cc-surface);
        color: var(--cc-text);
        font-size: 12.5px;
        font-family: inherit;
        transition: border-color 0.15s ease, background-color 0.15s ease;
      }
      .cc-search-wrap .cc-input { padding-left: 32px; }
      .cc-input:focus {
        border-color: var(--cc-accent);
        background: var(--cc-surface-elevated);
      }

      .cc-outline-list {
        display: flex;
        flex-direction: column;
        gap: 6px;
        min-width: 0;
      }
      .cc-outline-item {
        position: relative;
        display: flex;
        align-items: flex-start;
        gap: 10px;
        width: 100%;
        flex-shrink: 0;
        min-width: 0;
        padding: 10px 12px;
        border-radius: 8px;
        border: 1px solid transparent;
        background: var(--cc-surface);
        color: var(--cc-text);
        text-align: left;
        font-family: inherit;
        cursor: pointer;
        transition: background-color 0.15s ease, border-color 0.15s ease;
      }
      .cc-outline-item:hover {
        background: var(--cc-surface-elevated);
        border-color: var(--cc-border);
      }
      .cc-outline-item.is-active {
        background: var(--cc-surface-elevated);
        border-color: var(--cc-border);
        box-shadow: inset 3px 0 0 var(--cc-accent);
      }
      .cc-outline-num {
        flex-shrink: 0;
        min-width: 22px;
        height: 20px;
        padding: 0 6px;
        border-radius: 6px;
        background: var(--cc-accent-soft);
        color: var(--cc-accent);
        font-size: 11px;
        font-weight: 700;
        line-height: 20px;
        text-align: center;
        font-variant-numeric: tabular-nums;
        margin-top: 1px;
      }
      .cc-outline-text {
        flex: 1;
        min-width: 0;
        font-size: 13px;
        line-height: 1.45;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
        overflow-wrap: anywhere;
        word-break: break-word;
      }

      .cc-row { display: flex; gap: 6px; align-items: center; }
      .cc-btn {
        padding: 7px 10px;
        border-radius: 8px;
        border: 1px solid var(--cc-border);
        background: var(--cc-surface);
        color: var(--cc-text);
        font-size: 12px;
        font-weight: 600;
        font-family: inherit;
        cursor: pointer;
        transition: border-color 0.15s ease, background-color 0.15s ease;
      }
      .cc-btn:hover {
        border-color: var(--cc-accent);
        background: var(--cc-surface-elevated);
      }
      .cc-btn-primary {
        background: var(--cc-accent);
        border-color: transparent;
        color: #0F172A;
      }
      :host(:not([data-cc-theme="dark"])) .cc-btn-primary { color: #FFFFFF; }
      .cc-btn-primary:hover {
        background: var(--cc-accent-hover);
        border-color: transparent;
      }
      .cc-btn-danger { color: var(--cc-danger); }

      .cc-export-summary {
        font-size: 12px;
        color: var(--cc-muted);
        padding: 8px 10px;
        border-radius: 8px;
        background: var(--cc-surface);
        border: 1px solid var(--cc-border);
        font-variant-numeric: tabular-nums;
      }
      .cc-export-btn {
        width: 100%;
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 10px 12px;
        text-align: left;
      }
      .cc-export-icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 30px;
        height: 30px;
        border-radius: 7px;
        background: var(--cc-accent-soft);
        color: var(--cc-accent);
        flex-shrink: 0;
      }
      .cc-export-meta {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }
      .cc-export-title { font-size: 12.5px; font-weight: 600; color: var(--cc-text); }
      .cc-export-sub { font-size: 11px; color: var(--cc-muted); font-weight: 400; }

      .cc-card {
        padding: 10px 12px;
        border-radius: 8px;
        border: 1px solid var(--cc-border);
        background: var(--cc-surface);
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .cc-chat-link {
        font-size: 12.5px;
        font-weight: 600;
        color: var(--cc-text);
        text-decoration: none;
        cursor: pointer;
        overflow-wrap: anywhere;
      }
      .cc-chat-link:hover { color: var(--cc-accent); }
      .cc-badge {
        font-size: 10px;
        font-weight: 700;
        padding: 2px 7px;
        border-radius: 999px;
        text-transform: uppercase;
      }
      .cc-badge-chatgpt { background: rgba(16, 185, 129, 0.16); color: #10B981; }
      .cc-badge-gemini { background: rgba(59, 130, 246, 0.16); color: #3B82F6; }
      .cc-badge-claude { background: rgba(249, 115, 22, 0.16); color: #F97316; }
      .cc-folder-pill {
        font-size: 10px;
        font-weight: 600;
        padding: 2px 7px;
        border-radius: 999px;
        background: var(--cc-surface-elevated);
        color: var(--cc-muted);
        border: 1px solid var(--cc-border);
      }

      .cc-empty { font-size: 12.5px; color: var(--cc-muted); text-align: center; padding: 20px 10px; }
      .cc-toast {
        position: fixed;
        bottom: 16px;
        right: 16px;
        background: #18181B;
        color: #F4F4F5;
        padding: 8px 14px;
        border-radius: 8px;
        border: 1px solid rgba(255, 255, 255, 0.12);
        font-size: 12px;
        font-weight: 500;
        z-index: 2147483645;
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.2s ease;
      }
      .cc-toast.show { opacity: 1; }

      @media (prefers-reduced-motion: reduce) {
        .cc-pill, .cc-drawer, .cc-close, .cc-tab, .cc-input, .cc-outline-item, .cc-btn, .cc-toast {
          transition: none !important;
        }
      }
    `;
  }

  window.ChatCompass.Styles = { getShadowStyles };
})();
