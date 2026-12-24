import { TUNING } from '../config/tuning';

const B = TUNING.call.button;

// 觸控用的圓形「叫」按鈕（只在觸控／窄螢幕顯示，見 CSS）
export function createCallButton(onHeld: (held: boolean) => void) {
  const el = document.createElement('button');
  el.className = 'call-button';
  el.type = 'button';
  el.textContent = '叫';
  el.setAttribute('aria-label', '呼叫爸爸媽媽');
  el.style.setProperty('--call-size', `${B.size}px`);
  el.style.setProperty('--call-right', `${B.right}px`);
  el.style.setProperty('--call-bottom', `${B.bottom}px`);
  document.body.append(el);
  el.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    el.setPointerCapture(e.pointerId);
    el.classList.add('call-button-down');
    onHeld(true);
  });
  const up = () => {
    el.classList.remove('call-button-down');
    onHeld(false);
  };
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  return {
    setCooling(cooling: boolean) {
      el.classList.toggle('call-button-cool', cooling);
    },
  };
}
