// Palette 原语：命令面板。居中全宽浮层，行为与 Dialog 一致（遮罩/Esc/焦点陷阱/滚动锁定/焦点归还），
// 列表筛选与上下导航仍由调用方实现；这里只提供外壳与统一交互。

import { createDialog } from './dialog.js';

export function createPaletteShell({ id, label, content, onDismiss = null, focusSelector = '#command-palette-input' }) {
  return createDialog({
    id,
    rootClass: 'command-palette',
    panelClass: 'command-palette-panel',
    label,
    content,
    onDismiss,
    lockScroll: true,
    focusSelector,
  });
}
