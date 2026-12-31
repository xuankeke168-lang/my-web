export const STRINGS = {
  zh: {
    // App & Mode
    'app.title': '本地 Markdown 阅读器',
    'app.subtitle': '简洁优雅的本地文档阅读与编辑工具',
    'mode.server': '本地服务',
    'mode.serverWatch': '本地服务 · 实时同步',
    'mode.fsa': '本地目录 (FSA)',
    'mode.memory': '浏览器内存模式',
    'mode.demo': '示例文档库',

    // Sidebar
    'sidebar.files': '文件',
    'sidebar.recent': '最近',
    'sidebar.search': '搜索',
    'sidebar.openFolder': '打开文件夹',
    'sidebar.openFile': '打开文件',
    'sidebar.newNote': '新建笔记',
    'sidebar.refresh': '刷新目录',
    'sidebar.collapseAll': '全部折叠',
    'sidebar.toggle': '切换侧边栏',
    'sidebar.emptyFiles': '当前目录没有 Markdown 文件',
    'sidebar.emptyRecent': '暂无最近打开的文档',
    'sidebar.searchPlaceholder': '在工作区中搜索...',
    'sidebar.searchEmpty': '输入关键词搜索全部文档',
    'sidebar.searchNoResults': '未找到匹配内容',
    'sidebar.searchResultCount': '在 {files} 个文件中找到 {matches} 处匹配',
    'sidebar.rename': '重命名',
    'sidebar.delete': '删除',
    'sidebar.loadDemo': '加载示例文档',

    // Tabs & Toolbar
    'tabs.empty': '未打开文档',
    'tabs.close': '关闭标签页',
    'tabs.unsaved': '未保存的更改',
    'view.reader': '阅读',
    'view.split': '分屏',
    'view.source': '源码',
    'toolbar.save': '保存',
    'toolbar.saved': '已保存',
    'toolbar.quickSwitch': '快速切换文件',
    'toolbar.findInDoc': '页内查找',
    'toolbar.theme': '切换主题',
    'toolbar.settings': '阅读设置',
    'toolbar.export': '导出与复制',
    'toolbar.zen': '专注模式',
    'toolbar.exitZen': '退出专注模式 (Esc)',
    'toolbar.outline': '目录大纲',
    'toolbar.lang': '中 / EN',
    'toolbar.shortcuts': '快捷键',

    // Themes
    'theme.light': '素雅白纸',
    'theme.dark': '深邃黑曜',
    'theme.sepia': '护眼暖纸',
    'theme.github': 'GitHub 经典',
    'theme.auto': '跟随系统',

    // Settings
    'settings.title': '阅读与排版设置',
    'settings.theme': '主题风格',
    'settings.fontFamily': '字体族',
    'settings.fontSans': '无衬线 (Sans)',
    'settings.fontSerif': '衬线体 (Serif)',
    'settings.fontMono': '等宽体 (Mono)',
    'settings.fontSize': '正文字号',
    'settings.lineHeight': '行高间距',
    'settings.contentWidth': '阅读宽度',
    'settings.widthNarrow': '紧凑 (680px)',
    'settings.widthComfortable': '舒适 (820px)',
    'settings.widthWide': '宽阔 (1040px)',
    'settings.widthFull': '全宽 (100%)',
    'settings.lineNumbers': '代码块显示行号',
    'settings.reset': '恢复默认设置',

    // Export
    'export.html': '导出独立 HTML',
    'export.print': '打印 / 导出 PDF',
    'export.copyRich': '复制富文本',
    'export.copyMd': '复制 Markdown 源码',

    // Reader & Content
    'reader.frontmatter': '文档属性',
    'reader.copyCode': '复制',
    'reader.copied': '已复制 ✓',
    'reader.wrapCode': '换行',
    'reader.zoomDiagram': '放大查看',
    'reader.zoomImage': '点击放大图片',
    'reader.mermaidError': 'Mermaid 图表渲染失败',
    'reader.welcomeTitle': '欢迎使用本地 Markdown 阅读器',
    'reader.welcomeDesc': '拖放本地 Markdown 文件或文件夹到此处，或从左侧打开目录。',

    // Editor
    'editor.bold': '粗体',
    'editor.italic': '斜体',
    'editor.heading': '标题',
    'editor.code': '代码',
    'editor.link': '链接',
    'editor.table': '表格',
    'editor.quote': '引用',
    'editor.checkbox': '待办事项',
    'editor.placeholder': '在此输入 Markdown 内容...',

    // Outline
    'outline.title': '文档大纲',
    'outline.empty': '当前文档没有标题',

    // Modals & Find
    'quickSwitch.placeholder': '输入文件名快速跳转...',
    'quickSwitch.empty': '未找到匹配的文件',
    'quickSwitch.hint': '↑↓ 选择 · Enter 打开 · Esc 关闭',
    'find.placeholder': '在当前文档中查找...',
    'find.noMatches': '0 / 0',
    'find.prev': '上一个 (Shift+Enter)',
    'find.next': '下一个 (Enter)',
    'find.caseSensitive': '区分大小写',
    'find.close': '关闭 (Esc)',
    'drop.title': '松开鼠标以打开文件或文件夹',
    'drop.subtitle': '支持 .md / .markdown / .txt 及相对路径本地图片',

    // Dialogs & Prompts
    'prompt.newNote': '输入新笔记文件名（例如 notes/todo.md）：',
    'prompt.rename': '输入新的文件路径：',
    'confirm.delete': '确定要删除 "{name}" 吗？此操作不可撤销。',
    'confirm.unsavedClose': '"{name}" 有未保存的更改，确定关闭吗？',

    // Status Bar
    'status.words': '{count} 字',
    'status.cjk': '中文 {count}',
    'status.lines': '{count} 行',
    'status.readingTime': '预计阅读 {min} 分钟',
    'status.liveWatch': '实时监听中',
    'status.readOnly': '只读预览',

    // Shortcuts
    'shortcuts.title': '键盘快捷键',
    'shortcuts.quickSwitch': '快速切换文件',
    'shortcuts.findInDoc': '页内查找',
    'shortcuts.workspaceSearch': '工作区全文搜索',
    'shortcuts.save': '保存当前文档',
    'shortcuts.toggleSidebar': '切换左侧边栏',
    'shortcuts.toggleOutline': '切换右侧大纲',
    'shortcuts.toggleZen': '切换专注模式',
    'shortcuts.closeModal': '关闭弹窗 / 退出专注模式',
    'shortcuts.help': '显示快捷键帮助',

    // Toasts
    'toast.saved': '已保存 {name}',
    'toast.saveFailed': '保存失败：{error}',
    'toast.created': '已创建 {name}',
    'toast.deleted': '已删除 {name}',
    'toast.renamed': '已重命名为 {name}',
    'toast.copiedRich': '已复制富文本到剪贴板',
    'toast.copiedMd': '已复制 Markdown 源码',
    'toast.copyFailed': '复制失败，请检查剪贴板权限',
    'toast.exportedHtml': '已导出 HTML 文件',
    'toast.checkboxUpdated': '已更新待办状态',
    'toast.checkboxSaved': '待办状态已保存',
    'toast.fileChangedExternal': '检测到文件外部变更，已自动刷新',
    'toast.linkNotFound': '未找到目标文档：{target}',
    'toast.openedFolder': '已打开文件夹：{name}',
    'toast.openedFile': '已打开文件：{name}',
    'toast.resetSettings': '已恢复默认阅读设置',
    'toast.actionFailed': '操作失败：{error}',

    // Alerts
    'alert.note': '提示',
    'alert.tip': '技巧',
    'alert.important': '重要',
    'alert.warning': '警告',
    'alert.caution': '注意',
  },

  en: {
    // App & Mode
    'app.title': 'Local Markdown Reader',
    'app.subtitle': 'Clean local Markdown reading and writing workspace',
    'mode.server': 'Local Server',
    'mode.serverWatch': 'Local Server · Live Sync',
    'mode.fsa': 'Local Folder (FSA)',
    'mode.memory': 'Browser Memory',
    'mode.demo': 'Demo Vault',

    // Sidebar
    'sidebar.files': 'Files',
    'sidebar.recent': 'Recent',
    'sidebar.search': 'Search',
    'sidebar.openFolder': 'Open Folder',
    'sidebar.openFile': 'Open File',
    'sidebar.newNote': 'New Note',
    'sidebar.refresh': 'Refresh Tree',
    'sidebar.collapseAll': 'Collapse All',
    'sidebar.toggle': 'Toggle Sidebar',
    'sidebar.emptyFiles': 'No Markdown files in this folder',
    'sidebar.emptyRecent': 'No recently opened documents',
    'sidebar.searchPlaceholder': 'Search workspace...',
    'sidebar.searchEmpty': 'Type keywords to search across all notes',
    'sidebar.searchNoResults': 'No matches found',
    'sidebar.searchResultCount': '{matches} matches in {files} files',
    'sidebar.rename': 'Rename',
    'sidebar.delete': 'Delete',
    'sidebar.loadDemo': 'Load Demo Vault',

    // Tabs & Toolbar
    'tabs.empty': 'No open document',
    'tabs.close': 'Close tab',
    'tabs.unsaved': 'Unsaved changes',
    'view.reader': 'Reader',
    'view.split': 'Split',
    'view.source': 'Source',
    'toolbar.save': 'Save',
    'toolbar.saved': 'Saved',
    'toolbar.quickSwitch': 'Quick Switcher',
    'toolbar.findInDoc': 'Find in Document',
    'toolbar.theme': 'Cycle Theme',
    'toolbar.settings': 'Reading Settings',
    'toolbar.export': 'Export & Copy',
    'toolbar.zen': 'Zen Mode',
    'toolbar.exitZen': 'Exit Zen Mode (Esc)',
    'toolbar.outline': 'Outline',
    'toolbar.lang': '中 / EN',
    'toolbar.shortcuts': 'Shortcuts',

    // Themes
    'theme.light': 'Editorial Paper',
    'theme.dark': 'Obsidian Dark',
    'theme.sepia': 'Warm Sepia',
    'theme.github': 'GitHub Classic',
    'theme.auto': 'System Auto',

    // Settings
    'settings.title': 'Reading & Typography',
    'settings.theme': 'Theme',
    'settings.fontFamily': 'Font Family',
    'settings.fontSans': 'Sans-serif',
    'settings.fontSerif': 'Serif',
    'settings.fontMono': 'Monospace',
    'settings.fontSize': 'Font Size',
    'settings.lineHeight': 'Line Height',
    'settings.contentWidth': 'Content Width',
    'settings.widthNarrow': 'Narrow (680px)',
    'settings.widthComfortable': 'Comfortable (820px)',
    'settings.widthWide': 'Wide (1040px)',
    'settings.widthFull': 'Full (100%)',
    'settings.lineNumbers': 'Code Block Line Numbers',
    'settings.reset': 'Reset Defaults',

    // Export
    'export.html': 'Export Standalone HTML',
    'export.print': 'Print / Save as PDF',
    'export.copyRich': 'Copy Rich Text',
    'export.copyMd': 'Copy Raw Markdown',

    // Reader & Content
    'reader.frontmatter': 'Document Metadata',
    'reader.copyCode': 'Copy',
    'reader.copied': 'Copied ✓',
    'reader.wrapCode': 'Wrap',
    'reader.zoomDiagram': 'Zoom Diagram',
    'reader.zoomImage': 'Click to zoom image',
    'reader.mermaidError': 'Failed to render Mermaid diagram',
    'reader.welcomeTitle': 'Welcome to Local Markdown Reader',
    'reader.welcomeDesc': 'Drag and drop Markdown files or folders here, or open a folder from the sidebar.',

    // Editor
    'editor.bold': 'Bold',
    'editor.italic': 'Italic',
    'editor.heading': 'Heading',
    'editor.code': 'Code',
    'editor.link': 'Link',
    'editor.table': 'Table',
    'editor.quote': 'Blockquote',
    'editor.checkbox': 'Task Checkbox',
    'editor.placeholder': 'Write Markdown here...',

    // Outline
    'outline.title': 'Outline',
    'outline.empty': 'No headings in this document',

    // Modals & Find
    'quickSwitch.placeholder': 'Type a filename to open...',
    'quickSwitch.empty': 'No matching files',
    'quickSwitch.hint': '↑↓ Navigate · Enter Open · Esc Close',
    'find.placeholder': 'Find in document...',
    'find.noMatches': '0 / 0',
    'find.prev': 'Previous (Shift+Enter)',
    'find.next': 'Next (Enter)',
    'find.caseSensitive': 'Match Case',
    'find.close': 'Close (Esc)',
    'drop.title': 'Drop Markdown files or folder to open',
    'drop.subtitle': 'Supports .md / .markdown / .txt and local relative images',

    // Dialogs & Prompts
    'prompt.newNote': 'Enter new note path (e.g. notes/todo.md):',
    'prompt.rename': 'Enter new file path:',
    'confirm.delete': 'Delete "{name}"? This cannot be undone.',
    'confirm.unsavedClose': '"{name}" has unsaved changes. Close anyway?',

    // Status Bar
    'status.words': '{count} words',
    'status.cjk': '{count} CJK',
    'status.lines': '{count} lines',
    'status.readingTime': '{min} min read',
    'status.liveWatch': 'Live Watch',
    'status.readOnly': 'Read-only',

    // Shortcuts
    'shortcuts.title': 'Keyboard Shortcuts',
    'shortcuts.quickSwitch': 'Quick File Switcher',
    'shortcuts.findInDoc': 'Find in Document',
    'shortcuts.workspaceSearch': 'Workspace Search',
    'shortcuts.save': 'Save Current File',
    'shortcuts.toggleSidebar': 'Toggle Sidebar',
    'shortcuts.toggleOutline': 'Toggle Outline',
    'shortcuts.toggleZen': 'Toggle Zen Mode',
    'shortcuts.closeModal': 'Close Modal / Exit Zen',
    'shortcuts.help': 'Show Shortcuts Help',

    // Toasts
    'toast.saved': 'Saved {name}',
    'toast.saveFailed': 'Save failed: {error}',
    'toast.created': 'Created {name}',
    'toast.deleted': 'Deleted {name}',
    'toast.renamed': 'Renamed to {name}',
    'toast.copiedRich': 'Rich text copied to clipboard',
    'toast.copiedMd': 'Raw Markdown copied to clipboard',
    'toast.copyFailed': 'Copy failed. Check clipboard permissions.',
    'toast.exportedHtml': 'Exported standalone HTML',
    'toast.checkboxUpdated': 'Task status updated',
    'toast.checkboxSaved': 'Task status saved',
    'toast.fileChangedExternal': 'External file change detected, reloaded',
    'toast.linkNotFound': 'Document not found: {target}',
    'toast.openedFolder': 'Opened folder: {name}',
    'toast.openedFile': 'Opened file: {name}',
    'toast.resetSettings': 'Reading settings reset to defaults',
    'toast.actionFailed': 'Action failed: {error}',

    // Alerts
    'alert.note': 'Note',
    'alert.tip': 'Tip',
    'alert.important': 'Important',
    'alert.warning': 'Warning',
    'alert.caution': 'Caution',
  },
};

/**
 * Translate a UI key with optional {var} interpolation.
 * Falls back to `zh` and then the key itself.
 */
export function t(key, lang = 'zh', vars = {}) {
  const dict = STRINGS[lang] || STRINGS.zh;
  let template = dict[key] ?? STRINGS.zh[key] ?? key;
  if (vars && typeof vars === 'object') {
    for (const [k, v] of Object.entries(vars)) {
      template = template.replaceAll(`{${k}}`, String(v ?? ''));
    }
  }
  return template;
}

export default { STRINGS, t };
