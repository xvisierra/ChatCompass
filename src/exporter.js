(() => {
  window.ChatCompass = window.ChatCompass || {};

  function sanitizeFilename(name) {
    return String(name || 'chat-export')
      .replace(/[<>:"/\\|?*\x00-\x1F]/g, '')
      .replace(/\s+/g, '-')
      .slice(0, 80) || 'chat-export';
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function stripUiButtons(root) {
    const noiseSelector = [
      'button',
      '[role="button"]',
      '.copy-code-btn',
      'svg',
      'style',
      'script',
      'noscript',
      'template',
      'textarea',
      '.cdk-visually-hidden',
      '.sr-only',
      '.visually-hidden',
      '.mat-visually-hidden',
      '[hidden]',
      '[aria-hidden="true"]',
      '.katex-html'
    ].join(', ');
    root.querySelectorAll(noiseSelector).forEach((el) => el.remove());
  }

  function wrapInline(text, marker) {
    const raw = String(text || '');
    const core = raw.trim();
    if (!core) return '';
    const lead = /^\s/.test(raw) ? ' ' : '';
    const trail = /\s$/.test(raw) ? ' ' : '';
    return `${lead}${marker}${core}${marker}${trail}`;
  }

  function formatInlineCode(rawText) {
    const text = String(rawText || '').replace(/\r?\n+/g, ' ');
    if (!text) return '';
    const runs = text.match(/`+/g) || [];
    const maxRun = runs.reduce((m, r) => Math.max(m, r.length), 0);
    const fence = '`'.repeat(maxRun + 1);
    const pad = text.startsWith('`') || text.endsWith('`') ? ' ' : '';
    return `${fence}${pad}${text}${pad}${fence}`;
  }

  function tableToMarkdown(tableEl) {
    const rows = Array.from(tableEl.querySelectorAll('tr'));
    if (!rows.length) return '';
    const matrix = rows.map((tr) =>
      Array.from(tr.children)
        .filter((c) => {
          const t = c.tagName.toLowerCase();
          return t === 'th' || t === 'td';
        })
        .map((cell) =>
          Array.from(cell.childNodes)
            .map((ch) => nodeToMarkdown(ch, 0))
            .join('')
            .replace(/\s+/g, ' ')
            .replace(/\|/g, '\\|')
            .trim()
        )
    );
    const colCount = matrix.reduce((max, r) => Math.max(max, r.length), 0);
    if (!colCount) return '';
    const normalizeRow = (r) => {
      const padded = r.slice();
      while (padded.length < colCount) padded.push('');
      return `| ${padded.join(' | ')} |`;
    };
    const header = normalizeRow(matrix[0]);
    const sep = `| ${Array(colCount).fill('---').join(' | ')} |`;
    const body = matrix.slice(1).map(normalizeRow);
    return `\n\n${[header, sep, ...body].join('\n')}\n\n`;
  }

  function nodeToMarkdown(node, listDepth = 0) {
    if (!node) return '';
    if (node.nodeType === Node.TEXT_NODE) {
      const val = node.nodeValue || '';
      const parentTag = node.parentElement ? node.parentElement.tagName.toLowerCase() : '';
      if (!val.trim() && /^(ul|ol|table|thead|tbody|tr)$/.test(parentTag)) {
        return '';
      }
      return val;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) {
      return '';
    }

    const tag = node.tagName.toLowerCase();
    if (tag === 'button' || tag === 'svg' || tag === 'style' || tag === 'script' || tag === 'textarea') {
      return '';
    }

    if (tag === 'pre') {
      const clone = node.cloneNode(true);
      stripUiButtons(clone);
      const codeEl = clone.querySelector('code');
      const cls = (codeEl && codeEl.className) || clone.className || '';
      const dataLang =
        (codeEl && (codeEl.getAttribute('data-language') || codeEl.getAttribute('data-code-language'))) ||
        clone.getAttribute('data-language') ||
        clone.getAttribute('data-code-language') ||
        '';
      const langMatch = String(cls).match(/(?:language|lang)-([a-zA-Z0-9_+-]+)/);
      const lang = (langMatch ? langMatch[1] : dataLang || '').trim();
      const codeText = (codeEl ? codeEl.textContent : clone.textContent || '').replace(/\n$/, '');
      const runs = codeText.match(/`+/g) || [];
      const maxRun = runs.reduce((m, r) => Math.max(m, r.length), 0);
      const fence = '`'.repeat(Math.max(3, maxRun + 1));
      return `\n\n${fence}${lang}\n${codeText}\n${fence}\n\n`;
    }

    if (tag === 'code') {
      return formatInlineCode(node.textContent || '');
    }

    if (tag === 'br') return '\n';
    if (tag === 'hr') return '\n\n---\n\n';
    if (tag === 'img') {
      const src = (node.getAttribute('src') || '').trim();
      if (!src || src.startsWith('data:image/gif')) return '';
      const alt = (node.getAttribute('alt') || '').replace(/[\[\]]/g, '').trim();
      return `![${alt}](${src})`;
    }
    if (tag === 'table') {
      return tableToMarkdown(node);
    }

    const childrenMd = Array.from(node.childNodes)
      .map((child) => nodeToMarkdown(child, listDepth))
      .join('');

    if (/^h[1-6]$/.test(tag)) {
      const level = Number(tag[1]);
      const core = childrenMd.trim();
      return core ? `\n\n${'#'.repeat(level)} ${core}\n\n` : '';
    }
    if (tag === 'strong' || tag === 'b') return wrapInline(childrenMd, '**');
    if (tag === 'em' || tag === 'i') return wrapInline(childrenMd, '*');
    if (tag === 'del' || tag === 's') return wrapInline(childrenMd, '~~');
    if (tag === 'a') {
      const href = (node.getAttribute('href') || '').trim();
      if (!href) return childrenMd;
      const safeHref = /[\s()]/.test(href) ? `<${href}>` : href;
      return `[${childrenMd.trim() || href}](${safeHref})`;
    }
    if (tag === 'blockquote') {
      const core = childrenMd.trim();
      if (!core) return '';
      const quoted = core
        .split('\n')
        .map((line) => `> ${line}`)
        .join('\n');
      return `\n\n${quoted}\n\n`;
    }
    if (tag === 'ul' || tag === 'ol') {
      const items = Array.from(node.children)
        .filter((c) => c.tagName.toLowerCase() === 'li')
        .map((li, idx) => {
          const prefix = tag === 'ol' ? `${idx + 1}. ` : '- ';
          const indent = '  '.repeat(listDepth);
          const contIndent = '  '.repeat(listDepth + 1);
          const content = Array.from(li.childNodes)
            .map((ch) => nodeToMarkdown(ch, listDepth + 1))
            .join('')
            .trim()
            .replace(/\n{3,}/g, '\n\n')
            .replace(/\n(?!\s*(?:-|\d+\.)\s)/g, `\n${contIndent}`);
          return `${indent}${prefix}${content}`;
        })
        .join('\n');
      return listDepth === 0 ? `\n\n${items}\n\n` : `\n${items}`;
    }
    if (tag === 'p' || tag === 'div') {
      const trimmed = childrenMd.trim();
      return trimmed ? `${trimmed}\n\n` : '';
    }

    return childrenMd;
  }

  function htmlToMarkdown(elementOrHtml) {
    if (!elementOrHtml) return '';
    try {
      let root;
      if (typeof elementOrHtml === 'string') {
        root = document.createElement('div');
        root.innerHTML = elementOrHtml;
      } else {
        root = elementOrHtml.cloneNode(true);
      }
      stripUiButtons(root);
      return nodeToMarkdown(root).replace(/\n{3,}/g, '\n\n').trim();
    } catch {
      return typeof elementOrHtml === 'string'
        ? elementOrHtml
        : (elementOrHtml.innerText || elementOrHtml.textContent || '').trim();
    }
  }

  function yamlEscape(val) {
    return String(val || '')
      .replace(/\r?\n/g, ' ')
      .replace(/\\/g, '\\\\')
      .replace(/"/g, '\\"')
      .trim();
  }

  function buildMarkdownDocument(title, platform, url, messages) {
    const exportedAt = new Date().toISOString();
    const rawTitle = String(title || 'Untitled Chat').trim() || 'Untitled Chat';
    const validTurns = (messages || [])
      .map((msg) => {
        const heading = msg.role === 'user' ? '## User' : '## Assistant';
        const content = (msg.html ? htmlToMarkdown(msg.html) : '') || (msg.text || '').trim();
        return content ? `${heading}\n\n${content}` : '';
      })
      .filter(Boolean);

    const frontmatter = [
      '---',
      `title: "${yamlEscape(rawTitle)}"`,
      `platform: "${yamlEscape(platform)}"`,
      `url: "${yamlEscape(url)}"`,
      `exported_at: "${yamlEscape(exportedAt)}"`,
      `message_count: ${validTurns.length}`,
      '---',
      ''
    ].join('\n');

    const body = validTurns.join('\n\n---\n\n');
    return `${frontmatter}\n# ${rawTitle}\n\n${body}\n`;
  }

  function triggerDownload(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportMarkdown(title, platform, url, messages) {
    const md = buildMarkdownDocument(title, platform, url, messages);
    triggerDownload(md, `${sanitizeFilename(title)}.md`, 'text/markdown;charset=utf-8');
  }

  function exportJSON(title, platform, url, messages) {
    const payload = {
      title,
      platform,
      url,
      exportedAt: new Date().toISOString(),
      messageCount: (messages || []).length,
      messages: (messages || []).map((m) => ({
        id: m.id,
        role: m.role,
        text: m.text,
        markdown: m.html ? htmlToMarkdown(m.html) : m.text
      }))
    };
    triggerDownload(JSON.stringify(payload, null, 2), `${sanitizeFilename(title)}.json`, 'application/json;charset=utf-8');
  }

  function exportPDF(title, platform, url, messages) {
    const printWin = window.open('', '_blank', 'width=900,height=720');
    if (!printWin) {
      throw new Error('Popup blocked. Allow popups to export PDF.');
    }

    const turnsHtml = (messages || [])
      .map((msg) => {
        const isUser = msg.role === 'user';
        const badgeClass = isUser ? 'badge-user' : 'badge-assistant';
        const badgeLabel = isUser ? 'User' : 'Assistant';
        let bodyHtml = msg.html || `<p>${escapeHtml(msg.text)}</p>`;
        const tmp = document.createElement('div');
        tmp.innerHTML = bodyHtml;
        stripUiButtons(tmp);
        bodyHtml = tmp.innerHTML;
        return `
          <section class="turn ${isUser ? 'turn-user' : 'turn-assistant'}">
            <div class="turn-header"><span class="badge ${badgeClass}">${badgeLabel}</span></div>
            <div class="turn-body">${bodyHtml}</div>
          </section>
        `;
      })
      .join('');

    printWin.document.open();
    printWin.document.write(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>${escapeHtml(title)}</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #111827; max-width: 820px; margin: 0 auto; padding: 32px 24px; line-height: 1.6; }
    header { border-bottom: 2px solid #e5e7eb; padding-bottom: 16px; margin-bottom: 24px; }
    h1 { font-size: 22px; margin: 0 0 6px; }
    .meta { font-size: 12px; color: #6b7280; word-break: break-all; }
    .turn { margin-bottom: 20px; padding: 14px 16px; border: 1px solid #e5e7eb; border-radius: 10px; }
    .turn-user { background: #f8fafc; }
    .turn-header { margin-bottom: 8px; break-after: avoid; }
    .badge { display: inline-block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; padding: 2px 8px; border-radius: 999px; }
    .badge-user { background: #e0e7ff; color: #3730a3; }
    .badge-assistant { background: #dcfce7; color: #166534; }
    h1, h2, h3, h4 { break-after: avoid; }
    pre { background: #0f172a; color: #f8fafc; padding: 12px; border-radius: 8px; white-space: pre-wrap; word-break: break-word; font-size: 12px; break-inside: avoid; }
    code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.9em; }
    blockquote { margin: 12px 0; padding: 8px 14px; border-left: 3px solid #94a3b8; color: #475569; background: #f8fafc; break-inside: avoid; }
    table { width: 100%; border-collapse: collapse; margin: 12px 0; font-size: 13px; break-inside: avoid; }
    th, td { border: 1px solid #cbd5e1; padding: 6px 10px; text-align: left; }
    th { background: #f1f5f9; font-weight: 600; }
    img { max-width: 100%; height: auto; break-inside: avoid; }
    a { color: #0f766e; word-break: break-word; }
    @media print { body { padding: 0; } .turn { border-color: #d1d5db; } }
  </style>
</head>
<body>
  <header>
    <h1>${escapeHtml(title)}</h1>
    <div class="meta">Platform: ${escapeHtml(platform)} &bull; Exported: ${escapeHtml(new Date().toLocaleString())} &bull; ${escapeHtml(url)}</div>
  </header>
  ${turnsHtml}
</body>
</html>`);
    printWin.document.close();
    printWin.focus();
    setTimeout(() => printWin.print(), 250);
  }

  async function copyMarkdown(title, platform, url, messages) {
    const md = buildMarkdownDocument(title, platform, url, messages);
    await navigator.clipboard.writeText(md);
  }

  window.ChatCompass.Exporter = {
    htmlToMarkdown,
    exportMarkdown,
    exportJSON,
    exportPDF,
    copyMarkdown
  };
})();
