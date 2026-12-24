import { TUNING } from '../config/tuning';
import type { JoystickView } from '../game/input';

// 虛擬搖桿：純 DOM，疊在畫布上
export function createJoystickView(): JoystickView {
  const base = document.createElement('div');
  base.className = 'joystick-base';
  const knob = document.createElement('div');
  knob.className = 'joystick-knob';
  base.style.width = base.style.height = `${TUNING.input.joystickRadius * 2}px`;
  base.hidden = true;
  knob.hidden = true;
  document.body.append(base, knob);

  return {
    show(bx, by, kx, ky) {
      base.hidden = false;
      knob.hidden = false;
      base.style.transform = `translate(${bx}px, ${by}px) translate(-50%, -50%)`;
      knob.style.transform = `translate(${kx}px, ${ky}px) translate(-50%, -50%)`;
    },
    hide() {
      base.hidden = true;
      knob.hidden = true;
    },
  };
}
