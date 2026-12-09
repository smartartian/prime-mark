// Popover 原语：锚定在触发元素旁的轻量浮层（下拉、菜单、统计面板）。
// 统一处理：外部点击关闭、Escape 关闭、aria-expanded 同步、关闭后焦点归还触发元素。
// 不锁背景滚动、不遮罩；菜单项行为由调用方绑定。

import { focusableElements, restoreFocus, saveFocus } from './focus.js';

export function createPopover({
  trigger,
  menu,
  onClose = null,
  closeOnOutside = true,
  closeOnEscape = true,
  focusFirst = true,
}) {
  const triggerEl = typeof trigger === 'string' ? document.querySelector(trigger) : trigger;
  const menuEl = typeof menu === 'string' ? document.querySelector(menu) : menu;

  if (!menuEl) {
    return {
      open() {},
      close() {},
      toggle() {},
      isOpen: () => false,
      detach() {},
    };
  }

  let active = false;
  const previousFocus = saveFocus();

  const close = ({ returnFocus = true } = {}) => {
    if (!active) return;
    active = false;
    menuEl.classList.add('hidden');
    triggerEl?.setAttribute('aria-expanded', 'false');
    onClose?.();
    if (returnFocus) restoreFocus(triggerEl || previousFocus);
  };

  const open = () => {
    if (active) return;
    active = true;
    menuEl.classList.remove('hidden');
    triggerEl?.setAttribute('aria-expanded', 'true');
    if (focusFirst) {
      const first = focusableElements(menuEl)[0];
      first?.focus();
    }
  };

  const toggle = () => (active ? close() : open());

  const onDocClick = (event) => {
    if (!active) return;
    const insideMenu = menuEl.contains(event.target);
    const insideTrigger = Boolean(triggerEl && triggerEl.contains(event.target));
    if (insideMenu || insideTrigger) return;
    close();
  };

  const onDocKey = (event) => {
    if (!active || event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    close();
  };

  if (closeOnOutside) document.addEventListener('click', onDocClick);
  if (closeOnEscape) document.addEventListener('keydown', onDocKey);

  return {
    open,
    close,
    toggle,
    isOpen: () => active,
    detach() {
      document.removeEventListener('click', onDocClick);
      document.removeEventListener('keydown', onDocKey);
    },
  };
}
