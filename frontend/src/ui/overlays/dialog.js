// Dialog 原语：居中模态浮层。
// 统一处理：遮罩点击关闭、Escape 关闭、Tab 焦点陷阱、打开前锁定背景滚动、关闭后焦点归还。
// 调用方提供面板内容与动作按钮，按钮通过返回的 close() / dismiss() 接入行为。

import { focusableElements, restoreFocus, saveFocus, trapFocus } from './focus.js';

function lockBodyScroll() {
  const style = document.body?.style;
  if (!style) return () => {};
  const previous = style.overflow;
  style.overflow = 'hidden';
  return () => {
    style.overflow = previous;
  };
}

export function createDialog({
  id,
  rootClass = 'dialog-backdrop',
  panelClass = 'dialog-panel',
  label,
  content = '',
  onDismiss = null,
  dismissOnBackdrop = true,
  lockScroll = true,
  focusSelector = null,
}) {
  const trigger = saveFocus();

  const root = document.createElement('div');
  if (id) root.id = id;
  root.className = rootClass;

  const panel = document.createElement('section');
  panel.className = panelClass;
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  panel.setAttribute('tabindex', '-1');
  if (label) panel.setAttribute('aria-label', label);
  panel.innerHTML = content;
  root.appendChild(panel);
  document.body.appendChild(root);

  let closed = false;
  const unlockScroll = lockScroll ? lockBodyScroll() : () => {};
  const untrap = trapFocus(panel);

  const close = () => {
    if (closed) return;
    closed = true;
    root.remove();
    unlockScroll();
    untrap();
    restoreFocus(trigger);
  };

  // 关闭按钮 / 遮罩 / Escape 视为“放弃本次选择”，通知调用方后再关闭。
  const dismiss = () => {
    onDismiss?.();
    close();
  };

  if (dismissOnBackdrop) {
    root.addEventListener('click', (event) => {
      if (event.target === root) dismiss();
    });
  }
  root.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      dismiss();
    }
  });

  const initial = focusSelector ? panel.querySelector(focusSelector) : focusableElements(panel)[0];
  (initial || panel).focus();

  return { root, panel, close, dismiss, isOpen: () => !closed };
}
