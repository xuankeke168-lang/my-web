/**
 * Search engine utilities for in-document highlighting, line search,
 * and Ctrl+P fuzzy file filtering.
 */

const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'SVG']);

function shouldSkipNode(node, root) {
  let curr = node.parentElement;
  while (curr && curr !== root) {
    if (SKIP_TAGS.has(curr.tagName)) return true;
    if (
      curr.classList &&
      (curr.classList.contains('katex-mathml') ||
        curr.classList.contains('mermaid-toolbar') ||
        curr.classList.contains('md-code-actions'))
    ) {
      return true;
    }
    curr = curr.parentElement;
  }
  return false;
}

function unwrapMarks(containerEl) {
  if (!containerEl) return;
  const marks = containerEl.querySelectorAll('mark.md-find-match');
  const parents = new Set();
  for (const mark of marks) {
    const parent = mark.parentNode;
    if (!parent) continue;
    parents.add(parent);
    while (mark.firstChild) {
      parent.insertBefore(mark.firstChild, mark);
    }
    parent.removeChild(mark);
  }
  for (const parent of parents) {
    if (typeof parent.normalize === 'function') {
      parent.normalize();
    }
  }
}

/**
 * Highlight all matches of `query` inside `containerEl` by wrapping text segments
 * in `<mark class="md-find-match">`, skipping scripts/styles/.katex-mathml.
 */
export function highlightInContainer(containerEl, query, { caseSensitive = false } = {}) {
  if (!containerEl) {
    return {
      count: 0,
      currentIndex: -1,
      next: () => -1,
      prev: () => -1,
      clear: () => {},
    };
  }

  unwrapMarks(containerEl);

  const needle = typeof query === 'string' ? query : '';
  if (!needle) {
    return {
      count: 0,
      currentIndex: -1,
      next: () => -1,
      prev: () => -1,
      clear: () => unwrapMarks(containerEl),
    };
  }

  const doc = containerEl.ownerDocument || document;
  const walker = doc.createTreeWalker(containerEl, NodeFilter.SHOW_TEXT, null);
  const textNodes = [];
  let node;
  while ((node = walker.nextNode())) {
    if (!node.nodeValue || !node.nodeValue.trim()) continue;
    if (shouldSkipNode(node, containerEl)) continue;
    textNodes.push(node);
  }

  const searchNeedle = caseSensitive ? needle : needle.toLowerCase();
  const marks = [];

  for (const textNode of textNodes) {
    const text = textNode.nodeValue;
    const haystack = caseSensitive ? text : text.toLowerCase();
    let idx = haystack.indexOf(searchNeedle);
    if (idx === -1) continue;

    const frag = doc.createDocumentFragment();
    let cursor = 0;

    while (idx !== -1) {
      if (idx > cursor) {
        frag.appendChild(doc.createTextNode(text.slice(cursor, idx)));
      }
      const mark = doc.createElement('mark');
      mark.className = 'md-find-match';
      mark.textContent = text.slice(idx, idx + needle.length);
      frag.appendChild(mark);
      marks.push(mark);

      cursor = idx + needle.length;
      idx = haystack.indexOf(searchNeedle, cursor);
    }

    if (cursor < text.length) {
      frag.appendChild(doc.createTextNode(text.slice(cursor)));
    }

    textNode.parentNode.replaceChild(frag, textNode);
  }

  let currentIndex = marks.length > 0 ? 0 : -1;

  function activate(index) {
    if (marks.length === 0) {
      currentIndex = -1;
      return -1;
    }
    for (const m of marks) {
      m.classList.remove('md-find-current');
    }
    currentIndex = ((index % marks.length) + marks.length) % marks.length;
    const active = marks[currentIndex];
    active.classList.add('md-find-current');
    if (typeof active.scrollIntoView === 'function') {
      active.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    return currentIndex;
  }

  if (marks.length > 0) {
    activate(0);
  }

  return {
    get count() {
      return marks.length;
    },
    get currentIndex() {
      return currentIndex;
    },
    next() {
      return activate(currentIndex + 1);
    },
    prev() {
      return activate(currentIndex - 1);
    },
    clear() {
      unwrapMarks(containerEl);
      marks.length = 0;
      currentIndex = -1;
    },
  };
}

/**
 * Search a markdown string line-by-line for `query`.
 * Returns `[{ line, text, matchStart, matchEnd }]` (1-based line numbers).
 */
export function searchTextLines(content, query, { caseSensitive = false, maxMatches = 200 } = {}) {
  if (!content || !query) return [];
  const needle = caseSensitive ? query : query.toLowerCase();
  if (!needle) return [];

  const lines = String(content).split(/\r?\n/);
  const results = [];

  for (let i = 0; i < lines.length; i++) {
    const lineText = lines[i];
    const haystack = caseSensitive ? lineText : lineText.toLowerCase();
    let idx = haystack.indexOf(needle);
    while (idx !== -1) {
      results.push({
        line: i + 1,
        text: lineText,
        matchStart: idx,
        matchEnd: idx + needle.length,
      });
      if (results.length >= maxMatches) {
        return results;
      }
      idx = haystack.indexOf(needle, idx + needle.length);
    }
  }

  return results;
}

function flattenFileNodes(treeNodes, out = []) {
  const list = Array.isArray(treeNodes)
    ? treeNodes
    : treeNodes && Array.isArray(treeNodes.nodes)
      ? treeNodes.nodes
      : [];

  for (const node of list) {
    if (!node) continue;
    if (node.type === 'file') {
      out.push({ path: node.path, name: node.name });
    } else if (Array.isArray(node.children)) {
      flattenFileNodes(node.children, out);
    }
  }
  return out;
}

function scoreSubsequence(target, query) {
  let qi = 0;
  let score = 0;
  let consecutive = 0;

  for (let ti = 0; ti < target.length && qi < query.length; ti++) {
    if (target[ti] === query[qi]) {
      consecutive += 1;
      score += 10 + consecutive * 6;
      if (ti === 0 || '/-_ .'.includes(target[ti - 1])) {
        score += 12;
      }
      qi += 1;
    } else {
      consecutive = 0;
    }
  }

  if (qi < query.length) return 0;
  // Prefer shorter/tighter matches
  return Math.max(1, score - Math.floor((target.length - query.length) * 0.5));
}

/**
 * Flatten a directory tree and score substring / fuzzy matches for Ctrl+P switcher.
 * Returns sorted `[{ path, name, score }]`.
 */
export function fuzzyFilterFiles(treeNodes, query = '') {
  const files = flattenFileNodes(treeNodes);
  const rawQuery = String(query ?? '').trim();

  if (!rawQuery) {
    return files
      .map((f) => ({ path: f.path, name: f.name, score: 1 }))
      .sort((a, b) => a.path.localeCompare(b.path, 'zh-CN', { numeric: true }));
  }

  const q = rawQuery.toLowerCase();
  const scored = [];

  for (const file of files) {
    const nameLower = file.name.toLowerCase();
    const pathLower = file.path.toLowerCase();
    const baseNoExt = nameLower.replace(/\.(md|markdown|mdx|txt)$/i, '');
    let score = 0;

    if (nameLower === q || baseNoExt === q) {
      score = 1000;
    } else if (nameLower.startsWith(q)) {
      score = 700 - (nameLower.length - q.length);
    } else if (nameLower.includes(q)) {
      const pos = nameLower.indexOf(q);
      score = 500 - pos * 2 - (nameLower.length - q.length) * 0.5;
    } else if (pathLower.includes(q)) {
      const pos = pathLower.indexOf(q);
      score = 350 - pos;
    } else {
      const nameFuzzy = scoreSubsequence(nameLower, q);
      const pathFuzzy = scoreSubsequence(pathLower, q);
      score = Math.max(nameFuzzy * 1.5, pathFuzzy);
    }

    if (score > 0) {
      scored.push({
        path: file.path,
        name: file.name,
        score: Math.round(score * 100) / 100,
      });
    }
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.path.localeCompare(b.path, 'zh-CN', { numeric: true });
  });

  return scored;
}

export default {
  highlightInContainer,
  searchTextLines,
  fuzzyFilterFiles,
};
