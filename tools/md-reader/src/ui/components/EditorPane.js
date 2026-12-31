import { icon, escapeHtml } from '../icons.js';

/**
 * Clean Monospace Markdown Editor Pane (Split & Source Modes)
 * - Formatting toolbar (Bold, Italic, Heading, Code, Link, Table, Quote, Checkbox)
 * - Tab / Shift+Tab indentation
 * - Live debounced input event
 * - Synchronized scroll with ReaderView
 * - Ctrl+S save shortcut
 */
export class EditorPane {
  constructor(container, callbacks) {
    this.container = container;
    this.cb = callbacks;
    this.value = '';
    this.canWrite = true;
    this.lang = 'zh';
    this.inputTimer = null;
    this.ignoreNextScroll = false;
    this.textarea = null;

    this.render();
  }

  setState({ value, canWrite, lang, dirty }) {
    const needFullRender =
      (canWrite !== undefined && canWrite !== this.canWrite) ||
      (lang !== undefined && lang !== this.lang);

    if (canWrite !== undefined) this.canWrite = canWrite;
    if (lang !== undefined) this.lang = lang;

    if (needFullRender || !this.textarea) {
      this.render();
    }

    if (value !== undefined && value !== this.value) {
      this.value = value;
      if (this.textarea && this.textarea.value !== value) {
        const start = this.textarea.selectionStart;
        const end = this.textarea.selectionEnd;
        this.textarea.value = value;
        try {
          this.textarea.setSelectionRange(start, end);
        } catch {
          // ignore if unfocused
        }
      }
    }

    const statusEl = this.container.querySelector('[data-editor-status]');
    if (statusEl && dirty !== undefined) {
      const en = this.lang === 'en';
      statusEl.textContent = dirty
        ? (en ? 'Unsaved changes' : '未保存')
        : (en ? 'Saved' : '已保存');
    }
  }

  focus() {
    this.textarea?.focus();
  }

  setScrollRatio(ratio) {
    if (!this.textarea) return;
    const maxScroll = Math.max(0, this.textarea.scrollHeight - this.textarea.clientHeight);
    this.ignoreNextScroll = true;
    this.textarea.scrollTop = maxScroll * Math.max(0, Math.min(1, ratio));
    requestAnimationFrame(() => {
      this.ignoreNextScroll = false;
    });
  }

  scrollToLine(line) {
    if (!this.textarea || !line) return;
    const lines = this.textarea.value.split('\n');
    const ratio = Math.max(0, Math.min(1, (line - 1) / Math.max(1, lines.length)));
    this.setScrollRatio(ratio);
  }

  render() {
    const en = this.lang === 'en';
    this.container.innerHTML = `
      <div class="editor-toolbar">
        <button type="button" class="icon-btn" data-fmt="bold" title="${en ? 'Bold' : '粗体'}">${icon('bold', 14)}</button>
        <button type="button" class="icon-btn" data-fmt="italic" title="${en ? 'Italic' : '斜体'}">${icon('italic', 14)}</button>
        <button type="button" class="icon-btn" data-fmt="heading" title="${en ? 'Heading' : '标题'}">${icon('heading', 14)}</button>
        <span class="editor-toolbar-sep"></span>
        <button type="button" class="icon-btn" data-fmt="code" title="${en ? 'Code Block' : '代码块'}">${icon('code', 14)}</button>
        <button type="button" class="icon-btn" data-fmt="link" title="${en ? 'Link' : '链接'}">${icon('link', 14)}</button>
        <button type="button" class="icon-btn" data-fmt="quote" title="${en ? 'Blockquote' : '引用'}">${icon('quote', 14)}</button>
        <button type="button" class="icon-btn" data-fmt="checkbox" title="${en ? 'Task List' : '待办复选框'}">${icon('checkSquare', 14)}</button>
        <button type="button" class="icon-btn" data-fmt="table" title="${en ? 'Table' : '表格'}">${icon('table', 14)}</button>
        <div class="editor-toolbar-right">
          ${this.canWrite
            ? `<span data-editor-status>${en ? 'Saved' : '已保存'}</span>`
            : `<span class="editor-readonly-badge">${escapeHtml(en ? 'Preview Only (Editable in Memory)' : '内存编辑模式')}</span>`}
        </div>
      </div>
      <div class="editor-textarea-wrap">
        <textarea
          class="editor-textarea"
          spellcheck="false"
          placeholder="${escapeHtml(en ? 'Write Markdown here...' : '在此编写 Markdown 内容…')}"
        ></textarea>
      </div>
    `;

    this.textarea = this.container.querySelector('.editor-textarea');
    this.textarea.value = this.value;

    this.textarea.addEventListener('input', () => {
      this.value = this.textarea.value;
      clearTimeout(this.inputTimer);
      this.inputTimer = setTimeout(() => {
        this.cb.onChange?.(this.value);
      }, 90);
    });

    this.textarea.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        this.cb.onSave?.();
        return;
      }

      if (e.key === 'Tab') {
        e.preventDefault();
        this._handleTabKey(e.shiftKey);
      }
    });

    this.textarea.addEventListener('scroll', () => {
      if (this.ignoreNextScroll) return;
      const maxScroll = Math.max(1, this.textarea.scrollHeight - this.textarea.clientHeight);
      const ratio = Math.max(0, Math.min(1, this.textarea.scrollTop / maxScroll));
      this.cb.onScroll?.({ scrollRatio: ratio });
    }, { passive: true });

    this.container.querySelectorAll('[data-fmt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this._applyFormat(btn.dataset.fmt);
      });
    });
  }

  _handleTabKey(isShift) {
    const ta = this.textarea;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const val = ta.value;

    if (!isShift && start === end) {
      this._replaceSelection('  ', 2, 2);
      return;
    }

    const lineStart = val.lastIndexOf('\n', start - 1) + 1;
    const block = val.slice(lineStart, end);
    const lines = block.split('\n');
    const updated = lines.map((line) => {
      if (isShift) {
        if (line.startsWith('  ')) return line.slice(2);
        if (line.startsWith('\t')) return line.slice(1);
        return line;
      }
      return '  ' + line;
    }).join('\n');

    ta.value = val.slice(0, lineStart) + updated + val.slice(end);
    ta.setSelectionRange(lineStart, lineStart + updated.length);
    this._emitImmediateChange();
  }

  _applyFormat(type) {
    const ta = this.textarea;
    if (!ta) return;
    ta.focus();
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const selected = ta.value.slice(start, end);

    switch (type) {
      case 'bold': {
        const inner = selected || '加粗文本';
        this._replaceSelection(`**${inner}**`, 2, 2 + inner.length);
        break;
      }
      case 'italic': {
        const inner = selected || '斜体文本';
        this._replaceSelection(`*${inner}*`, 1, 1 + inner.length);
        break;
      }
      case 'heading': {
        const inner = selected || '标题';
        this._replaceSelection(`\n## ${inner}\n`, 4, 4 + inner.length);
        break;
      }
      case 'code': {
        if (selected.includes('\n') || !selected) {
          const inner = selected || '// code';
          this._replaceSelection(`\n\`\`\`js\n${inner}\n\`\`\`\n`, 7, 7 + inner.length);
        } else {
          this._replaceSelection(`\`${selected}\``, 1, 1 + selected.length);
        }
        break;
      }
      case 'link': {
        const label = selected || '链接文字';
        this._replaceSelection(`[${label}](https://)`, label.length + 3, label.length + 11);
        break;
      }
      case 'quote': {
        const inner = selected || '引用内容';
        const quoted = inner.split('\n').map((l) => `> ${l}`).join('\n');
        this._replaceSelection(`\n${quoted}\n`, 1, 1 + quoted.length);
        break;
      }
      case 'checkbox': {
        const inner = selected || '待办事项';
        this._replaceSelection(`\n- [ ] ${inner}`, 7, 7 + inner.length);
        break;
      }
      case 'table': {
        const tpl = '\n| 列 1 | 列 2 | 列 3 |\n| --- | --- | --- |\n| 内容 | 内容 | 内容 |\n';
        this._replaceSelection(tpl, 3, 6);
        break;
      }
    }
  }

  _replaceSelection(text, selStartOffset, selEndOffset) {
    const ta = this.textarea;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    ta.value = ta.value.slice(0, start) + text + ta.value.slice(end);
    ta.setSelectionRange(start + selStartOffset, start + selEndOffset);
    this._emitImmediateChange();
  }

  _emitImmediateChange() {
    this.value = this.textarea.value;
    clearTimeout(this.inputTimer);
    this.cb.onChange?.(this.value);
  }
}
