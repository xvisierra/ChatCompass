(() => {
  window.ChatCompass = window.ChatCompass || {};

  const COMPASS_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>';
  const SEARCH_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>';

  class ChatCompassWidget {
    constructor(adapter) {
      this.adapter = adapter;
      this.isOpen = false;
      this.activeTab = 'outline';
      this.outlineFilter = '';
      this.platformFilter = 'all';
      this.folderFilter = 'all';
      this.selectedFolderId = 'default';
      this.activeMsgId = null;
      this.messages = [];
      this._lastPromptsSig = '';
      this._highlightTarget = null;
      this._highlightOrigOutline = '';
      this._highlightTimer = null;
      this.rootHost = null;
      this.shadow = null;
      this.mount();
    }

    detectDarkTheme() {
      try {
        const bg = window.getComputedStyle(document.body).backgroundColor;
        const m = bg && bg.match(/\d+/g);
        if (m && m.length >= 3) {
          const lum = (0.299 * Number(m[0]) + 0.587 * Number(m[1]) + 0.114 * Number(m[2])) / 255;
          return lum < 0.5;
        }
      } catch {}
      return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    }

    syncTheme() {
      if (!this.rootHost) return;
      if (this.detectDarkTheme()) {
        this.rootHost.setAttribute('data-cc-theme', 'dark');
      } else {
        this.rootHost.removeAttribute('data-cc-theme');
      }
    }

    mount() {
      if (document.getElementById('chatcompass-root')) return;
      this.rootHost = document.createElement('div');
      this.rootHost.id = 'chatcompass-root';
      this.syncTheme();
      this.shadow = this.rootHost.attachShadow({ mode: 'open' });

      const style = document.createElement('style');
      style.textContent = window.ChatCompass.Styles.getShadowStyles();
      this.shadow.appendChild(style);

      this.pill = document.createElement('button');
      this.pill.className = 'cc-pill';
      this.pill.type = 'button';
      this.pill.setAttribute('aria-label', 'Open ChatCompass');
      this.pill.innerHTML = `<span class="cc-pill-icon">${COMPASS_SVG}</span><span>Compass</span><span class="cc-pill-badge" id="cc-count">0</span>`;
      this.pill.addEventListener('click', () => this.toggle(true));
      this.shadow.appendChild(this.pill);

      this.drawer = document.createElement('aside');
      this.drawer.className = 'cc-drawer';
      this.drawer.innerHTML = `
        <div class="cc-header">
          <div class="cc-brand"><span class="cc-brand-icon">${COMPASS_SVG}</span><span>ChatCompass</span></div>
          <div class="cc-header-right">
            <span class="cc-turn-count" id="cc-turn-count">0 turns</span>
            <button class="cc-close" id="cc-close" type="button" aria-label="Close">×</button>
          </div>
        </div>
        <div class="cc-tabs">
          <button class="cc-tab active" data-tab="outline" type="button">Outline</button>
          <button class="cc-tab" data-tab="folders" type="button">Folders</button>
          <button class="cc-tab" data-tab="export" type="button">Export</button>
        </div>
        <div class="cc-body" id="cc-body"></div>
      `;
      this.shadow.appendChild(this.drawer);

      this.toastEl = document.createElement('div');
      this.toastEl.className = 'cc-toast';
      this.shadow.appendChild(this.toastEl);

      this.shadow.getElementById('cc-close').addEventListener('click', () => this.toggle(false));
      this.shadow.querySelectorAll('.cc-tab').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.activeTab = btn.dataset.tab;
          this.shadow.querySelectorAll('.cc-tab').forEach((b) => b.classList.toggle('active', b === btn));
          this.renderBody();
        });
      });

      document.body.appendChild(this.rootHost);

      const themeObserver = new MutationObserver(() => this.syncTheme());
      themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme', 'style'] });
      if (document.body) {
        themeObserver.observe(document.body, { attributes: true, attributeFilter: ['class', 'data-theme', 'style'] });
      }

      this.refreshMessages();
    }

    showToast(msg) {
      this.toastEl.textContent = msg;
      this.toastEl.classList.add('show');
      clearTimeout(this._toastTimer);
      this._toastTimer = setTimeout(() => this.toastEl.classList.remove('show'), 2000);
    }

    toggle(forceState) {
      this.isOpen = typeof forceState === 'boolean' ? forceState : !this.isOpen;
      if (this.isOpen) this.syncTheme();
      this.drawer.classList.toggle('open', this.isOpen);
      this.pill.style.display = this.isOpen ? 'none' : 'flex';
      if (this.isOpen) {
        this.renderBody();
      }
      window.ChatCompass.Storage.updateSettings({ panelOpen: this.isOpen }).catch(() => {});
    }

    refreshMessages(forceRender = false) {
      try {
        this.messages = this.adapter.getMessages() || [];
      } catch {
        this.messages = [];
      }
      const userPrompts = this.messages.filter((m) => m.role === 'user');
      const userCount = userPrompts.length;
      const badge = this.shadow.getElementById('cc-count');
      if (badge) badge.textContent = String(userCount);
      const turnBadge = this.shadow.getElementById('cc-turn-count');
      if (turnBadge) turnBadge.textContent = `${userCount} ${userCount === 1 ? 'prompt' : 'prompts'}`;

      const sig = userPrompts.map((p) => `${p.id}:${p.text.slice(0, 40)}`).join('|');
      const changed = sig !== this._lastPromptsSig;
      this._lastPromptsSig = sig;

      if (this.isOpen && this.activeTab === 'outline' && (changed || forceRender)) {
        const listEl = this.shadow.getElementById('cc-outline-list');
        if (listEl) {
          this.renderOutlineList(listEl);
        } else {
          this.renderBody();
        }
      }
    }

    async renderBody() {
      const body = this.shadow.getElementById('cc-body');
      if (!body) return;
      body.innerHTML = '';

      if (this.activeTab === 'outline') {
        this.renderOutline(body);
      } else if (this.activeTab === 'folders') {
        await this.renderFolders(body);
      } else {
        this.renderExport(body);
      }
    }

    renderOutline(body) {
      const searchWrap = document.createElement('div');
      searchWrap.className = 'cc-search-wrap';
      const icon = document.createElement('span');
      icon.className = 'cc-search-icon';
      icon.innerHTML = SEARCH_SVG;

      const search = document.createElement('input');
      search.className = 'cc-input';
      search.type = 'search';
      search.placeholder = 'Filter prompts...';
      search.value = this.outlineFilter;
      search.addEventListener('input', (e) => {
        this.outlineFilter = e.target.value.toLowerCase();
        this.renderOutlineList(listEl);
      });
      searchWrap.appendChild(icon);
      searchWrap.appendChild(search);
      body.appendChild(searchWrap);

      const listEl = document.createElement('div');
      listEl.id = 'cc-outline-list';
      listEl.className = 'cc-outline-list';
      body.appendChild(listEl);
      this.renderOutlineList(listEl);
    }

    renderOutlineList(container) {
      container.innerHTML = '';
      const prompts = this.messages
        .filter((m) => m.role === 'user')
        .map((m, i) => ({ ...m, turnIndex: i + 1 }));
      const filtered = prompts.filter((p) => !this.outlineFilter || p.text.toLowerCase().includes(this.outlineFilter));

      if (!filtered.length) {
        const empty = document.createElement('div');
        empty.className = 'cc-empty';
        empty.textContent = prompts.length ? 'No matching prompts.' : 'No prompts detected yet.';
        container.appendChild(empty);
        return;
      }

      filtered.forEach((msg) => {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'cc-outline-item' + (this.activeMsgId === msg.id ? ' is-active' : '');
        item.title = msg.text;

        const num = document.createElement('span');
        num.className = 'cc-outline-num';
        num.textContent = String(msg.turnIndex);

        const textSpan = document.createElement('span');
        textSpan.className = 'cc-outline-text';
        textSpan.textContent = msg.text;

        item.appendChild(num);
        item.appendChild(textSpan);
        item.addEventListener('click', () => {
          this.activeMsgId = msg.id;
          container.querySelectorAll('.cc-outline-item').forEach((el) => el.classList.remove('is-active'));
          item.classList.add('is-active');

          if (msg.element && typeof msg.element.scrollIntoView === 'function') {
            msg.element.scrollIntoView({ behavior: 'smooth', block: 'center' });
            if (this._highlightTimer) {
              clearTimeout(this._highlightTimer);
              if (this._highlightTarget) {
                this._highlightTarget.style.outline = this._highlightOrigOutline;
              }
            }
            this._highlightTarget = msg.element;
            this._highlightOrigOutline = msg.element.style.outline;
            msg.element.style.outline = '2px solid #0F766E';
            this._highlightTimer = setTimeout(() => {
              if (this._highlightTarget) {
                this._highlightTarget.style.outline = this._highlightOrigOutline;
                this._highlightTarget = null;
              }
            }, 1400);
          }
        });
        container.appendChild(item);
      });
    }

    async renderFolders(body) {
      const data = await window.ChatCompass.Storage.getData();
      const folderMap = new Map(data.folders.map((f) => [f.id, f.name]));

      const saveCard = document.createElement('div');
      saveCard.className = 'cc-card';

      const select = document.createElement('select');
      select.className = 'cc-input';
      data.folders.forEach((f) => {
        const opt = document.createElement('option');
        opt.value = f.id;
        opt.textContent = f.name;
        if (f.id === this.selectedFolderId) opt.selected = true;
        select.appendChild(opt);
      });
      select.addEventListener('change', (e) => {
        this.selectedFolderId = e.target.value;
      });

      const saveBtn = document.createElement('button');
      saveBtn.className = 'cc-btn cc-btn-primary';
      saveBtn.type = 'button';
      saveBtn.textContent = 'Save Chat';
      saveBtn.addEventListener('click', async () => {
        await window.ChatCompass.Storage.saveChatToFolder({
          platform: this.adapter.platform,
          chatId: this.adapter.getChatId(),
          title: this.adapter.getChatTitle(),
          url: window.location.href
        }, select.value);
        this.showToast('Chat saved!');
        this.renderBody();
      });

      const saveRow = document.createElement('div');
      saveRow.className = 'cc-row';
      saveRow.appendChild(select);
      saveRow.appendChild(saveBtn);
      saveCard.appendChild(saveRow);

      const newFolderRow = document.createElement('div');
      newFolderRow.className = 'cc-row';
      const folderInput = document.createElement('input');
      folderInput.className = 'cc-input';
      folderInput.placeholder = 'New folder name...';
      const addFolderBtn = document.createElement('button');
      addFolderBtn.className = 'cc-btn';
      addFolderBtn.type = 'button';
      addFolderBtn.textContent = '+ Folder';
      addFolderBtn.addEventListener('click', async () => {
        const name = folderInput.value.trim();
        if (!name) return;
        const created = await window.ChatCompass.Storage.createFolder(name);
        if (created && created.id) {
          this.selectedFolderId = created.id;
        }
        this.showToast('Folder created');
        this.renderBody();
      });
      newFolderRow.appendChild(folderInput);
      newFolderRow.appendChild(addFolderBtn);
      saveCard.appendChild(newFolderRow);
      body.appendChild(saveCard);

      const filterRow = document.createElement('div');
      filterRow.className = 'cc-row';

      const filterSelect = document.createElement('select');
      filterSelect.className = 'cc-input';
      [['all', 'All Platforms'], ['chatgpt', 'ChatGPT'], ['gemini', 'Gemini'], ['claude', 'Claude']].forEach(([val, lbl]) => {
        const o = document.createElement('option');
        o.value = val;
        o.textContent = lbl;
        if (val === this.platformFilter) o.selected = true;
        filterSelect.appendChild(o);
      });
      filterSelect.addEventListener('change', (e) => {
        this.platformFilter = e.target.value;
        this.renderBody();
      });

      const folderFilterSelect = document.createElement('select');
      folderFilterSelect.className = 'cc-input';
      const allFoldersOpt = document.createElement('option');
      allFoldersOpt.value = 'all';
      allFoldersOpt.textContent = 'All Folders';
      if (this.folderFilter === 'all') allFoldersOpt.selected = true;
      folderFilterSelect.appendChild(allFoldersOpt);
      data.folders.forEach((f) => {
        const o = document.createElement('option');
        o.value = f.id;
        o.textContent = f.name;
        if (f.id === this.folderFilter) o.selected = true;
        folderFilterSelect.appendChild(o);
      });
      folderFilterSelect.addEventListener('change', (e) => {
        this.folderFilter = e.target.value;
        this.renderBody();
      });

      filterRow.appendChild(filterSelect);
      filterRow.appendChild(folderFilterSelect);

      if (this.folderFilter !== 'all' && this.folderFilter !== 'default') {
        const delFolderBtn = document.createElement('button');
        delFolderBtn.className = 'cc-btn cc-btn-danger';
        delFolderBtn.type = 'button';
        delFolderBtn.textContent = 'Delete';
        delFolderBtn.title = 'Delete selected folder';
        delFolderBtn.addEventListener('click', async () => {
          await window.ChatCompass.Storage.deleteFolder(this.folderFilter);
          this.folderFilter = 'all';
          if (this.selectedFolderId === delFolderBtn.dataset.id) {
            this.selectedFolderId = 'default';
          }
          this.showToast('Folder deleted');
          this.renderBody();
        });
        filterRow.appendChild(delFolderBtn);
      }

      body.appendChild(filterRow);

      const chats = Object.values(data.chats || {})
        .filter((c) => this.platformFilter === 'all' || c.platform === this.platformFilter)
        .filter((c) => this.folderFilter === 'all' || c.folderId === this.folderFilter)
        .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || (b.savedAt || 0) - (a.savedAt || 0));

      if (!chats.length) {
        const empty = document.createElement('div');
        empty.className = 'cc-empty';
        empty.textContent = 'No saved chats yet.';
        body.appendChild(empty);
        return;
      }

      chats.forEach((chat) => {
        const card = document.createElement('div');
        card.className = 'cc-card';
        const top = document.createElement('div');
        top.className = 'cc-row';
        top.style.justifyContent = 'space-between';

        const metaLeft = document.createElement('div');
        metaLeft.className = 'cc-row';
        const badge = document.createElement('span');
        badge.className = `cc-badge cc-badge-${chat.platform}`;
        badge.textContent = chat.platform;
        const folderPill = document.createElement('span');
        folderPill.className = 'cc-folder-pill';
        folderPill.textContent = folderMap.get(chat.folderId) || 'Unfiled';
        metaLeft.appendChild(badge);
        metaLeft.appendChild(folderPill);

        const actionsRight = document.createElement('div');
        actionsRight.className = 'cc-row';
        const pinBtn = document.createElement('button');
        pinBtn.className = 'cc-btn';
        pinBtn.type = 'button';
        pinBtn.textContent = chat.pinned ? 'Pinned' : 'Pin';
        pinBtn.addEventListener('click', async () => {
          await window.ChatCompass.Storage.togglePin(chat.key);
          this.renderBody();
        });

        const delBtn = document.createElement('button');
        delBtn.className = 'cc-btn cc-btn-danger';
        delBtn.type = 'button';
        delBtn.textContent = 'Remove';
        delBtn.addEventListener('click', async () => {
          await window.ChatCompass.Storage.removeChat(chat.key);
          this.renderBody();
        });

        actionsRight.appendChild(pinBtn);
        actionsRight.appendChild(delBtn);

        top.appendChild(metaLeft);
        top.appendChild(actionsRight);

        const link = document.createElement('a');
        link.className = 'cc-chat-link';
        link.href = chat.url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = chat.title || 'Untitled Chat';

        card.appendChild(top);
        card.appendChild(link);
        body.appendChild(card);
      });
    }

    renderExport(body) {
      const Exporter = window.ChatCompass.Exporter;
      const currentMsgs = this.adapter.getMessages() || [];
      const summary = document.createElement('div');
      summary.className = 'cc-export-summary';
      summary.textContent = `${currentMsgs.length} ${currentMsgs.length === 1 ? 'message' : 'messages'} ready to export`;
      body.appendChild(summary);

      const getContext = () => ({
        title: this.adapter.getChatTitle(),
        platform: this.adapter.platform,
        url: window.location.href,
        msgs: this.adapter.getMessages() || []
      });

      const actions = [
        [
          'MD',
          'Copy Markdown',
          'Copy formatted conversation to clipboard',
          async () => {
            const { title, platform, url, msgs } = getContext();
            if (!msgs.length) return this.showToast('No messages to export');
            await Exporter.copyMarkdown(title, platform, url, msgs);
            this.showToast('Copied!');
          }
        ],
        [
          '.MD',
          'Download Markdown',
          'Save as .md file with YAML frontmatter',
          () => {
            const { title, platform, url, msgs } = getContext();
            if (!msgs.length) return this.showToast('No messages to export');
            Exporter.exportMarkdown(title, platform, url, msgs);
            this.showToast('Downloaded .md');
          }
        ],
        [
          'PDF',
          'Export PDF',
          'Open clean print-ready document',
          () => {
            const { title, platform, url, msgs } = getContext();
            if (!msgs.length) return this.showToast('No messages to export');
            Exporter.exportPDF(title, platform, url, msgs);
          }
        ],
        [
          'JSON',
          'Download JSON',
          'Structured turns with text and Markdown',
          () => {
            const { title, platform, url, msgs } = getContext();
            if (!msgs.length) return this.showToast('No messages to export');
            Exporter.exportJSON(title, platform, url, msgs);
            this.showToast('Downloaded .json');
          }
        ]
      ];

      actions.forEach(([iconText, label, sub, handler]) => {
        const btn = document.createElement('button');
        btn.className = 'cc-btn cc-export-btn';
        btn.type = 'button';
        btn.innerHTML = `
          <span class="cc-export-icon">${iconText}</span>
          <span class="cc-export-meta">
            <span class="cc-export-title">${label}</span>
            <span class="cc-export-sub">${sub}</span>
          </span>
        `;
        btn.addEventListener('click', () => {
          try {
            const res = handler();
            if (res && typeof res.catch === 'function') {
              res.catch((e) => this.showToast(e.message || 'Export failed'));
            }
          } catch (e) {
            this.showToast(e.message || 'Export failed');
          }
        });
        body.appendChild(btn);
      });
    }
  }

  window.ChatCompass.Widget = ChatCompassWidget;
})();
