import * as THREE from 'three';
import { TUNING } from '../config/tuning';
import type { Input } from './input';

type MoveInput = Pick<Input, 'move' | 'consumeLook'>;
import { edgeGap, type EdgeRadius } from './island';
import type { Obstacle } from './colony';
import { chickGeometry, penguinMaterial } from './penguinGeometry';

const P = TUNING.player;

export interface PlayerState {
  x: number;
  z: number;
  vx: number;
  vz: number;
  heading: number;
  speed: number;
}

export interface Player {
  state: PlayerState;
  object: THREE.Group;
  update(
    dt: number,
    input: MoveInput,
    cameraYaw: number,
    obstacles: Obstacle[],
    edgeRadius: EdgeRadius,
  ): void;
  /** 發抖強度 0–1，只影響模型的視覺偏移 */
  setShiver(amount: number): void;
  /** 目前碰撞半徑（隨大小變化） */
  readonly radius: number;
  /** 設定大小倍率（模型、碰撞、走速一起變） */
  setScale(scale: number): void;
  /** 移動速度倍率（擠過小企鵝時 < 1） */
  setSlow(factor: number): void;
  /** 被推開一小段（不清速度） */
  shove(dx: number, dz: number): void;
  /** 傳送並清除速度 */
  placeAt(x: number, z: number, heading: number): void;
}

// 面向 +z：喙與白肚在前
function makeChick() {
  const root = new THREE.Group();
  const visual = new THREE.Group();
  visual.add(new THREE.Mesh(chickGeometry, penguinMaterial));
  root.add(visual);
  return { root, visual };
}

// 角度最短路徑插值
function approachAngle(a: number, b: number, t: number) {
  const d = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + d * t;
}

export function createPlayer(startScale = 1): Player {
  const { root, visual } = makeChick();
  const state: PlayerState = {
    x: 0,
    z: 0,
    vx: 0,
    vz: 0,
    heading: Math.PI, // 起始面向家長（-z）
    speed: 0,
  };
  let radius: number = P.radius;
  let walkSpeed: number = P.walkSpeed;
  function setScale(s: number) {
    radius = P.radius * s;
    const k = (s - 1) / (TUNING.growth.maxScale - 1);
    walkSpeed = P.walkSpeed + (P.walkSpeedMax - P.walkSpeed) * k;
    root.scale.setScalar(s);
  }
  setScale(startScale);
  let slow = 1;
  let phase = 0;
  let shiver = 0;
  let shiverPhase = 0;

  function update(
    dt: number,
    input: MoveInput,
    cameraYaw: number,
    obstacles: Obstacle[],
    edgeRadius: EdgeRadius,
  ) {
    // 相對鏡頭的移動方向
    const sin = Math.sin(cameraYaw);
    const cos = Math.cos(cameraYaw);
    const mx = input.move.x;
    const mz = input.move.y;
    const tx = (mx * cos + mz * sin) * walkSpeed * slow;
    const tz = (-mx * sin + mz * cos) * walkSpeed * slow;

    const targetLen = Math.hypot(tx, tz);
    const tau = targetLen > 0.01 ? P.accelTime : P.decelTime;
    const k = 1 - Math.exp(-dt / tau);
    state.vx += (tx - state.vx) * k;
    state.vz += (tz - state.vz) * k;
    state.x += state.vx * dt;
    state.z += state.vz * dt;

    // 島緣：超出就沿徑向拉回邊緣內側，切線方向的移動保留（貼邊滑行）
    if (
      edgeGap(edgeRadius, state.x, state.z) < TUNING.world.island.edgeMargin
    ) {
      const a = Math.atan2(state.z, state.x);
      const maxR = edgeRadius(a) - TUNING.world.island.edgeMargin;
      state.x = Math.cos(a) * maxR;
      state.z = Math.sin(a) * maxR;
    }
    // 與企鵝的推出
    for (const o of obstacles) {
      const dx = state.x - o.x;
      const dz = state.z - o.z;
      const dist = Math.hypot(dx, dz);
      const min = o.r + radius;
      if (dist < min) {
        const nx = dist > 1e-6 ? dx / dist : 1;
        const nz = dist > 1e-6 ? dz / dist : 0;
        state.x = o.x + nx * min;
        state.z = o.z + nz * min;
      }
    }

    state.speed = Math.hypot(state.vx, state.vz);
    const ratio = Math.min(state.speed / walkSpeed, 1);

    if (targetLen > 0.01) {
      const want = Math.atan2(tx, tz);
      state.heading = approachAngle(
        state.heading,
        want,
        1 - Math.exp(-dt * P.turnRate),
      );
    }

    phase += dt * P.waddleFrequency * ratio;
    visual.rotation.z = Math.sin(phase) * P.waddleRoll * ratio;
    visual.position.y = Math.abs(Math.sin(phase)) * P.waddleBob * ratio;

    // 發抖：只動模型的偏移，不改邏輯位置
    shiverPhase += dt * TUNING.warmth.shiverFrequency;
    const amp = shiver * TUNING.warmth.shiverMaxOffset; // 模型本地座標，會隨 root 縮放
    visual.position.x = Math.sin(shiverPhase) * amp;
    visual.position.z = Math.sin(shiverPhase * 1.3 + 1) * amp * 0.5;

    root.position.set(state.x, 0, state.z);
    root.rotation.y = state.heading;
  }

  function placeAt(x: number, z: number, heading: number) {
    state.x = x;
    state.z = z;
    state.vx = state.vz = state.speed = 0;
    state.heading = heading;
    root.position.set(x, 0, z);
    root.rotation.y = heading;
  }

  return {
    state,
    object: root,
    update,
    setShiver(amount) {
      shiver = amount;
    },
    get radius() {
      return radius;
    },
    setScale,
    setSlow(factor) {
      slow = factor;
    },
    shove(dx, dz) {
      state.x += dx;
      state.z += dz;
      root.position.x = state.x;
      root.position.z = state.z;
    },
    placeAt,
  };
}
