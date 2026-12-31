import { escapeHtml } from '../icons.js';

/**
 * Right Outline / Table of Contents Panel (H1-H4 hierarchy + Scroll-Spy).
 */
export class OutlinePanel {
  constructor(container, callbacks) {
    this.container = container;
    this.cb = callbacks;
    this.toc = [];
    this.activeId = null;
    this.lang = 'zh';
    this.tr = (k, fb) => fb;
  }

  update({ toc, activeId, lang, tr }) {
    if (toc !== undefined) this.toc = Array.isArray(toc) ? toc.filter((h) => h.level <= 4) : [];
    if (activeId !== undefined) this.activeId = activeId;
    if (lang !== undefined) this.lang = lang;
    if (tr !== undefined) this.tr = tr;
    this.render();
  }

  setActiveId(id) {
    if (this.activeId === id) return;
    this.activeId = id;
    this.container.querySelectorAll('.outline-link').forEach((btn) => {
      const match = btn.dataset.headingId === id;
      btn.classList.toggle('active', match);
      if (match) {
        // Scroll outline container gently without calling scrollIntoView
        const list = this.container.querySelector('.outline-list');
        if (list) {
          const itemTop = btn.offsetTop;
          const itemBottom = itemTop + btn.offsetHeight;
          if (itemTop < list.scrollTop + 20) {
            list.scrollTop = Math.max(0, itemTop - 24);
          } else if (itemBottom > list.scrollTop + list.clientHeight - 20) {
            list.scrollTop = itemBottom - list.clientHeight + 24;
          }
        }
      }
    });
  }

  render() {
    const en = this.lang === 'en';
    const title = this.tr('outlineTitle', en ? 'On This Page' : '文档大纲');

    const bodyHtml = this.toc.length === 0
      ? `<div class="outline-empty">${escapeHtml(this.tr('outlineEmpty', en ? 'No headings in this document.' : '当前文档没有标题层级'))}</div>`
      : `<ul class="outline-list">
          ${this.toc.map((item) => `
            <li class="outline-item">
              <button
                type="button"
                class="outline-link level-${Math.min(4, Math.max(1, item.level))} ${item.id === this.activeId ? 'active' : ''}"
                data-heading-id="${escapeHtml(item.id)}"
                title="${escapeHtml(item.text)}"
              >${escapeHtml(item.text)}</button>
            </li>
          `).join('')}
        </ul>`;

    this.container.innerHTML = `
      <div class="outline-header">
        <span>${escapeHtml(title)}</span>
      </div>
      ${bodyHtml}
    `;

    this.container.querySelectorAll('.outline-link').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.headingId;
        this.setActiveId(id);
        this.cb.onSelectHeading?.(id);
      });
    });
  }
}
