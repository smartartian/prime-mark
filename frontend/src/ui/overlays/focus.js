// 浮层焦点管理：可聚焦元素枚举、Tab 焦点陷阱、打开前/关闭后焦点归还。
// 纯 DOM 辅助函数，不绑定具体浮层类型，Dialog / Popover / Palette 共用。

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

function isFocusableVisible(element) {
  if (!element || typeof element.getClientRects !== 'function') return false;
  // fixed 定位元素的 offsetParent 为 null，需用 getClientRects 兜底。
  return element.getClientRects().length > 0 || element === document.activeElement;
}

export function focusableElements(container) {
  if (!container) return [];
  return [...container.querySelectorAll(FOCUSABLE_SELECTOR)].filter(isFocusableVisible);
}

// 在容器内拦截 Tab / Shift+Tab，让焦点循环在浮层内部，不落到背后的编辑器。
// 返回清理函数，关闭浮层时调用。
export function trapFocus(container) {
  if (!container) return () => {};
  const onKeydown = (event) => {
    if (event.key !== 'Tab') return;
    const items = focusableElements(container);
    if (items.length === 0) {
      event.preventDefault();
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && (document.activeElement === first || !container.contains(document.activeElement))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (document.activeElement === last || !container.contains(document.activeElement))) {
      event.preventDefault();
      first.focus();
    }
  };
  container.addEventListener('keydown', onKeydown);
  return () => container.removeEventListener('keydown', onKeydown);
}

// 记录打开浮层前聚焦的元素，关闭时把焦点还回去；若触发元素已被移除则不强行聚焦。
export function saveFocus() {
  const active = document.activeElement;
  return active && typeof active.focus === 'function' ? active : null;
}

export function restoreFocus(trigger) {
  if (trigger && document.body.contains(trigger) && typeof trigger.focus === 'function') {
    trigger.focus();
  }
}
