// Popover 原语：锚定在触发元素旁的轻量浮层（下拉、菜单、统计面板）。
// 统一处理：teleport 到 document.body 脱离毛玻璃（backdrop-filter）祖先容器、
// 外部点击关闭、Escape 关闭、aria-expanded 同步、关闭后焦点归还触发元素。
// 不锁背景滚动、不遮罩；菜单项行为由调用方绑定。

import { focusableElements, restoreFocus, saveFocus } from './focus.js';

const MARGIN = 6;

export function createPopover({
  trigger,
  menu,
  onClose = null,
  closeOnOutside = true,
  closeOnEscape = true,
  focusFirst = true,
  placement = 'top', // 'top' | 'bottom' | 'auto'，空间不足时自动翻转
  align = 'right', // 'left' | 'right'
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
  let detachReposition = null;

  const positionMenu = () => {
    // 无触发元素（如文件树右键菜单）：由调用方自行设置 left/top，这里不覆盖。
    if (!triggerEl) return;

    const rect = triggerEl.getBoundingClientRect();
    const mw = menuEl.offsetWidth;
    const mh = menuEl.offsetHeight;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let top;
    const preferTop = placement !== 'bottom';
    if (preferTop) {
      top = rect.top - mh - MARGIN;
      if (top < MARGIN) top = rect.bottom + MARGIN; // 空间不足，翻到下方
    } else {
      top = rect.bottom + MARGIN;
      if (top + mh > vh - MARGIN) top = rect.top - mh - MARGIN; // 翻到上方
    }
    top = Math.max(MARGIN, Math.min(top, vh - mh - MARGIN));

    let left = align === 'right' ? rect.right - mw : rect.left;
    left = Math.max(MARGIN, Math.min(left, vw - mw - MARGIN));

    menuEl.style.position = 'fixed';
    menuEl.style.right = 'auto';
    menuEl.style.bottom = 'auto';
    menuEl.style.left = `${left}px`;
    menuEl.style.top = `${top}px`;
  };

  const mountToBody = () => {
    if (menuEl.parentElement !== document.body) document.body.appendChild(menuEl);
    menuEl.style.position = 'fixed';
    menuEl.style.right = 'auto';
    menuEl.style.bottom = 'auto';
  };

  const close = ({ returnFocus = true } = {}) => {
    if (!active) return;
    active = false;
    menuEl.classList.add('hidden');
    triggerEl?.setAttribute('aria-expanded', 'false');
    onClose?.();
    if (detachReposition) {
      detachReposition();
      detachReposition = null;
    }
    if (returnFocus) restoreFocus(triggerEl || previousFocus);
  };

  const open = () => {
    if (active) return;
    active = true;
    mountToBody();
    menuEl.classList.remove('hidden');
    positionMenu();
    triggerEl?.setAttribute('aria-expanded', 'true');
    if (focusFirst) {
      const first = focusableElements(menuEl)[0];
      first?.focus();
    }

    const onReposition = () => positionMenu();
    window.addEventListener('resize', onReposition);
    document.addEventListener('scroll', onReposition, true);
    detachReposition = () => {
      window.removeEventListener('resize', onReposition);
      document.removeEventListener('scroll', onReposition, true);
    };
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
      detachReposition?.();
    },
  };
}
