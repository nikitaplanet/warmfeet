import { TUNING } from '../config/tuning';

export interface JoystickView {
  show(baseX: number, baseY: number, knobX: number, knobY: number): void;
  hide(): void;
}

export interface Input {
  /** 移動向量，長度 <= 1；y 為正代表往後 */
  move: { x: number; y: number };
  /** 累積的視角拖曳像素，由 consumeLook 取走 */
  consumeLook(): { x: number; y: number };
  /** 按下或按住「叫」；每幀呼叫一次，按下的記號會被清掉，按住則持續為 true */
  consumeCall(): boolean;
  /** 觸控「叫」按鈕按下／放開 */
  setCallHeld(held: boolean): void;
}

interface Pointer {
  kind: 'look' | 'joystick';
  lastX: number;
  lastY: number;
  baseX: number;
  baseY: number;
}

export function createInput(
  canvas: HTMLElement,
  joystickView: JoystickView,
): Input {
  const keys = new Set<string>();
  const pointers = new Map<number, Pointer>();
  let joyX = 0;
  let joyY = 0;
  let lookX = 0;
  let lookY = 0;

  let callPressed = false;
  let callHeld = false;
  const move = { x: 0, y: 0 };

  function updateMove() {
    let x = joyX;
    let y = joyY;
    if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
    const len = Math.hypot(x, y);
    if (len > 1) {
      x /= len;
      y /= len;
    }
    move.x = x;
    move.y = y;
  }

  const moveKeys = new Set([
    'KeyW',
    'KeyA',
    'KeyS',
    'KeyD',
    'ArrowUp',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight',
  ]);
  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyE' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (!e.repeat) callPressed = true;
      callHeld = true;
      return;
    }
    if (!moveKeys.has(e.code)) return;
    e.preventDefault();
    keys.add(e.code);
    updateMove();
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'KeyE') callHeld = false;
    keys.delete(e.code);
    updateMove();
  });
  // 視窗失焦時清除按住的按鍵
  window.addEventListener('blur', () => {
    keys.clear();
    callHeld = false;
    updateMove();
  });

  function setJoystick(p: Pointer, x: number, y: number) {
    const r = TUNING.input.joystickRadius;
    let dx = x - p.baseX;
    let dy = y - p.baseY;
    const len = Math.hypot(dx, dy);
    if (len > r) {
      dx = (dx / len) * r;
      dy = (dy / len) * r;
    }
    const mag = Math.min(len / r, 1);
    if (mag < TUNING.input.joystickDeadzone) {
      joyX = 0;
      joyY = 0;
    } else {
      joyX = dx / r;
      joyY = dy / r;
    }
    joystickView.show(p.baseX, p.baseY, p.baseX + dx, p.baseY + dy);
    updateMove();
  }

  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    const hasJoystick = [...pointers.values()].some(
      (p) => p.kind === 'joystick',
    );
    const isLeftTouch =
      e.pointerType !== 'mouse' && e.clientX < window.innerWidth / 2;
    const p: Pointer = {
      kind: isLeftTouch && !hasJoystick ? 'joystick' : 'look',
      lastX: e.clientX,
      lastY: e.clientY,
      baseX: e.clientX,
      baseY: e.clientY,
    };
    pointers.set(e.pointerId, p);
    if (p.kind === 'joystick') setJoystick(p, e.clientX, e.clientY);
  });

  canvas.addEventListener('pointermove', (e) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    if (p.kind === 'joystick') {
      setJoystick(p, e.clientX, e.clientY);
    } else {
      lookX += e.clientX - p.lastX;
      lookY += e.clientY - p.lastY;
    }
    p.lastX = e.clientX;
    p.lastY = e.clientY;
  });

  function release(e: PointerEvent) {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    pointers.delete(e.pointerId);
    if (p.kind === 'joystick') {
      joyX = 0;
      joyY = 0;
      joystickView.hide();
      updateMove();
    }
  }
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  return {
    move,
    consumeCall() {
      const r = callPressed || callHeld;
      callPressed = false;
      return r;
    },
    setCallHeld(held) {
      callHeld = held;
      if (held) callPressed = true;
    },
    consumeLook() {
      const out = { x: lookX, y: lookY };
      lookX = 0;
      lookY = 0;
      return out;
    },
  };
}
