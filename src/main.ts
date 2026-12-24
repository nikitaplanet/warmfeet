import './style.css';
import * as THREE from 'three';
import { TUNING } from './config/tuning';
import { createFollowCamera } from './game/camera';
import { createInput } from './game/input';
import { createPlayer } from './game/player';
import { createWarmth, shiverAmount } from './game/warmth';
import { createWorld } from './game/world';
import { createDebugReadout } from './ui/debugReadout';
import { createHud } from './ui/hud';
import { createJoystickView } from './ui/joystick';
import { createHints, createOverlays } from './ui/overlays';

const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

const world = createWorld();
const player = createPlayer();
world.scene.add(player.object);
const rig = createFollowCamera(player.state);
const input = createInput(canvas, createJoystickView());

const warmth = createWarmth();
const overlays = createOverlays();
const hints = createHints();
const hud = createHud();
const W = TUNING.warmth;
const isTouch = window.matchMedia('(pointer: coarse)').matches;
hints.show(
  'controls',
  isTouch
    ? '拖曳左側移動小企鵝，拖曳右側轉動視角'
    : '用 WASD 或方向鍵移動，拖曳滑鼠轉動視角',
);

// 白茫茫：0 = 平常，否則為經過秒數
let whiteoutT = -1;
const WO_TOTAL = W.whiteoutFadeIn + W.whiteoutHold + W.whiteoutFadeOut;
const idleInput = { move: { x: 0, y: 0 }, consumeLook: () => ({ x: 0, y: 0 }) };
let teleported = false;

const debug = new URLSearchParams(location.search).has('debug');
const showReadout = debug ? createDebugReadout() : null;
if (debug) {
  (window as unknown as { __warmfeet: unknown }).__warmfeet = {
    player: player.state,
    parent: world.parent,
    get temperature() {
      return warmth.state.temperature;
    },
    get hp() {
      return warmth.state.hp;
    },
    get distance() {
      return warmth.distance;
    },
    get drainRate() {
      return warmth.drain;
    },
    setTemperature(n: number) {
      warmth.state.temperature = Math.min(100, Math.max(0, n));
    },
    setHp(n: number) {
      warmth.state.hp = Math.min(100, Math.max(0, n));
    },
  };
  // ?spawn=x,z：只在 debug 下把小企鵝放到指定位置
  const spawn = new URLSearchParams(location.search)
    .get('spawn')
    ?.split(',')
    .map(Number);
  if (spawn?.length === 2 && spawn.every(Number.isFinite)) {
    player.placeAt(spawn[0], spawn[1], 0);
    rig.update(1, player.state, { x: 0, y: 0 });
  }
}

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h, false);
  rig.camera.aspect = w / h;
  rig.camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', resize);
resize();

const MAX_DT = 0.1;
const timer = new THREE.Timer();
renderer.setAnimationLoop((time) => {
  timer.update(time);
  const dt = Math.min(timer.getDelta(), MAX_DT);

  const frozen =
    whiteoutT >= 0 && whiteoutT < W.whiteoutFadeIn + W.whiteoutHold;
  player.update(dt, frozen ? idleInput : input, rig.yaw, world.obstacles);
  rig.update(dt, player.state, input.consumeLook());

  if (whiteoutT < 0) {
    warmth.update(dt, player.state, world.parent);
    if (warmth.state.hp <= 0) {
      whiteoutT = 0;
      teleported = false;
    }
  } else {
    whiteoutT += dt;
    const fadeEnd = W.whiteoutFadeIn;
    if (!teleported && whiteoutT >= fadeEnd) {
      // 放回家長腳邊，面向家長
      const p = world.parent;
      const a = Math.atan2(player.state.x - p.x, player.state.z - p.z);
      const px =
        Math.abs(player.state.x - p.x) + Math.abs(player.state.z - p.z) < 1e-6;
      const dir = px ? 0 : a;
      player.placeAt(
        p.x + Math.sin(dir) * W.wakeDistance,
        p.z + Math.cos(dir) * W.wakeDistance,
        dir + Math.PI,
      );
      warmth.state.hp = W.restoreHp;
      warmth.state.temperature = W.restoreTemp;
      teleported = true;
    }
    const holdEnd = fadeEnd + W.whiteoutHold;
    const white =
      whiteoutT < fadeEnd
        ? whiteoutT / fadeEnd
        : whiteoutT < holdEnd
          ? 1
          : 1 - (whiteoutT - holdEnd) / W.whiteoutFadeOut;
    overlays.setWhite(Math.max(0, Math.min(1, white)));
    if (whiteoutT >= WO_TOTAL) {
      whiteoutT = -1;
      overlays.setWhite(0);
    }
  }

  const temp = warmth.state.temperature;
  const hp = warmth.state.hp;
  // 白茫茫期間不顯示狀態文字
  const live = whiteoutT < 0;
  const drain = live ? warmth.drain : 0;
  player.setShiver(shiverAmount(temp));
  overlays.setFrost(temp);
  overlays.setWarm(
    warmth.inZone && (temp < TUNING.bodyTemp.max || hp < TUNING.hp.max),
  );
  hud.set(hp, temp, drain, live && warmth.inZone && temp < TUNING.bodyTemp.max);
  if (drain > 0) {
    hints.show('cold', '離爸爸媽媽太遠會失溫，回到腳邊暖一暖吧');
  }
  showReadout?.(player.state.x, player.state.z, warmth.distance, temp, hp);

  renderer.render(world.scene, rig.camera);
});
