import { TUNING } from '../config/tuning';

const R = TUNING.restart;

const ICON =
  '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" ' +
  'stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v5h-5"/></svg>';

// 左下角圓形重新開始按鈕 + 確認視窗（不用 window.confirm）
export function createRestartButton(onConfirm: () => void) {
  const button = document.createElement('button');
  button.className = 'restart-button';
  button.type = 'button';
  button.innerHTML = ICON;
  button.title = '重新開始';
  button.setAttribute('aria-label', '重新開始');
  const root = document.documentElement.style; // 讀數也要用到
  root.setProperty('--restart-size', `${R.size}px`);
  root.setProperty('--restart-margin', `${R.margin}px`);

  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.hidden = true;
  backdrop.innerHTML =
    '<div class="modal" role="dialog" aria-modal="true" aria-label="重新開始">' +
    '<p>重新開始？目前的進度會清除</p>' +
    '<div class="modal-actions">' +
    '<button type="button" class="modal-ok">重新開始</button>' +
    '<button type="button" class="modal-cancel">取消</button>' +
    '</div></div>';
  document.body.append(button, backdrop);
  const cancel = backdrop.querySelector<HTMLButtonElement>('.modal-cancel')!;
  const ok = backdrop.querySelector<HTMLButtonElement>('.modal-ok')!;

  let open = false;
  function setOpen(v: boolean) {
    open = v;
    backdrop.hidden = !v;
    if (v) cancel.focus();
    else button.focus({ preventScroll: true });
  }
  button.addEventListener('click', () => setOpen(true));
  cancel.addEventListener('click', () => setOpen(false));
  ok.addEventListener('click', onConfirm);
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) setOpen(false);
  });
  window.addEventListener('keydown', (e) => {
    if (open && e.key === 'Escape') setOpen(false);
  });
  return {
    isOpen: () => open,
  };
}
