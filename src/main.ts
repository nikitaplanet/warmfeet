import './style.css';
import * as THREE from 'three';
import { TUNING } from './config/tuning';
import { createClock } from './game/clock';
import { createFollowCamera } from './game/camera';
import { createGrowth } from './game/growth';
import { createInput } from './game/input';
import { createPlayer } from './game/player';
import {
  countNeighbours,
  createWarmth,
  shiverAmount,
  wakeDistanceFor,
} from './game/warmth';
import { createCreche } from './game/creche';
import { mulberry32 } from './game/rng';
import { createWeather, startWarning, stepWeather } from './game/weather';
import { createWeatherFx } from './game/weatherFx';
import { createWorld } from './game/world';
import { createCall } from './game/call';
import { createCallAudio } from './game/callAudio';
import { generateCalls } from './game/callPattern';
import { createCallButton } from './ui/callButton';
import { createCallFx } from './ui/callFx';
import { createEdgeArrow, relativeAngle } from './ui/edgeArrow';
import { screenPoint } from './ui/screenPoint';
import { createWeatherBanner } from './ui/weatherBanner';
import { createDayCounter } from './ui/dayCounter';
import { createDebugReadout } from './ui/debugReadout';
import { createHud } from './ui/hud';
import { createJoystickView } from './ui/joystick';
import { createHints, createOverlays } from './ui/overlays';
import { createRestartButton } from './ui/restartButton';
import { createAutosave } from './game/autosave';
import { clearSave, readSave, SAVE_VERSION } from './game/save';
import { resolveStart, restartGame } from './game/session';

const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

const params = new URLSearchParams(location.search);
const debug = params.has('debug');
const start = resolveStart(params, debug);
const seed = start.seed;
const clock = createClock();
clock.setElapsed(start.elapsed);
const startDay = clock.day;
const growth = createGrowth(startDay);
const dayCounter = createDayCounter();

const world = createWorld(seed);
world.syncCreche(growth.scale);
const player = createPlayer(growth.scale);
// 起點：家長前方（+z 側），面向家長
player.placeAt(
  world.parent.x,
  world.parent.z + TUNING.player.startOffset,
  Math.PI,
);
world.scene.add(player.object);
const rig = createFollowCamera(player.state, growth.scale);
const creche = createCreche(
  world.creche,
  world.crecheSpot,
  world.adultObstacles,
  world.island.edgeRadius,
  mulberry32(seed ^ 0x51ed270b),
  world.syncCreche,
);
const weatherRand = mulberry32(seed ^ 0x9e3779b9);
// ?debug&blizzardIn=N：第一次預警在載入後 N 秒
const blizzardIn = Number(
  new URLSearchParams(location.search).get('blizzardIn'),
);
let weather = createWeather(
  weatherRand,
  debug && Number.isFinite(blizzardIn) && blizzardIn > 0
    ? blizzardIn
    : undefined,
);
const weatherFx = createWeatherFx(world, rig.camera);
const banner = createWeatherBanner();
const crecheArrow = createEdgeArrow(TUNING.crecheArrow);
const parentArrow = createEdgeArrow(TUNING.parentArrow);
let neighbours = 0;
const input = createInput(canvas, createJoystickView());
// 按鈕要早於白幕建立，白茫茫時才會被蓋住
const callButton = createCallButton(input.setCallHeld);
const calls = generateCalls(seed, world.adultObstacles.length - 1);
const callAudio = createCallAudio();
const call = createCall(world.adultObstacles, calls, player.state, callAudio);
const callFx = createCallFx(
  rig.camera,
  world.adultObstacles,
  player.state,
  () => TUNING.player.height * growth.scale,
);
let parentOnScreen = true;

const warmth = createWarmth();
const overlays = createOverlays();
const hints = createHints();
const hud = createHud();
const W = TUNING.warmth;
const isTouch = window.matchMedia('(pointer: coarse)').matches;
warmth.state.hp = start.hp;
warmth.state.temperature = start.temperature;
if (start.from === 'resumed') {
  hints.show('resume', `歡迎回來，第 ${startDay} 天`);
} else if (start.from === 'invalid') {
  hints.show('saveInvalid', '讀不到上次的進度，從頭開始囉');
} else {
  hints.show(
    'controls',
    isTouch
      ? '拖曳左側移動小企鵝，拖曳右側轉動視角，按「叫」呼喚爸爸媽媽'
      : '用 WASD 或方向鍵移動，拖曳滑鼠轉動視角，按 E 呼喚爸爸媽媽',
  );
}

// 白茫茫：0 = 平常，否則為經過秒數
let whiteoutT = -1;
const WO_TOTAL = W.whiteoutFadeIn + W.whiteoutHold + W.whiteoutFadeOut;
const idleInput = { move: { x: 0, y: 0 }, consumeLook: () => ({ x: 0, y: 0 }) };
let teleported = false;

const autosave = createAutosave(() =>
  whiteoutT >= 0 || warmth.state.hp <= 0
    ? null
    : {
        version: SAVE_VERSION,
        seed,
        elapsed: clock.elapsed,
        hp: warmth.state.hp,
        temperature: warmth.state.temperature,
        savedAt: Date.now(),
      },
);
const restart = createRestartButton(() => restartGame(autosave.stop));

const showReadout = debug ? createDebugReadout(seed) : null;
if (debug) {
  (window as unknown as { __warmfeet: unknown }).__warmfeet = {
    player: player.state,
    parent: world.parent,
    seed,
    crecheSpot: world.crecheSpot,
    chickCount: world.creche.length,
    adultCount: world.adultObstacles.length - 1,
    chicks: world.creche,
    adults: world.adultObstacles,
    edgeRadius: world.island.edgeRadius,
    renderer: renderer.info,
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
    get weather() {
      return {
        state: weather.phase,
        intensity: weather.intensity,
        timeLeft: weather.timeLeft,
      };
    },
    get neighbours() {
      return neighbours;
    },
    startBlizzard() {
      weather = startWarning(weather, weatherRand);
    },
    parentCall: calls.parent,
    call() {
      call.tryCall(true);
    },
    get lastAnswers() {
      return call.last.map((a) => ({
        who: a.kind,
        adult: a.adult,
        pattern: a.pattern,
        delay: a.delay,
        distance: a.distance,
      }));
    },
    get parentOnScreen() {
      return parentOnScreen;
    },
    get audioState() {
      return callAudio.state;
    },
    get tonesScheduled() {
      return callAudio.tones;
    },
    setPlayer(x: number, z: number) {
      player.placeAt(x, z, player.state.heading);
      rig.update(1, player.state, { x: 0, y: 0 }, growth.scale);
    },
    get day() {
      return clock.day;
    },
    get scale() {
      return growth.scale;
    },
    setDay(n: number) {
      clock.setDay(n);
    },
    setTemperature(n: number) {
      warmth.state.temperature = Math.min(100, Math.max(0, n));
    },
    setHp(n: number) {
      warmth.state.hp = Math.min(100, Math.max(0, n));
    },
    save: {
      read() {
        const r = readSave();
        return r.status === 'ok' ? r.data : null;
      },
      clear: clearSave,
      saveNow: autosave.flush,
    },
  };
  // ?spawn=x,z：只在 debug 下把小企鵝放到指定位置
  const spawn = new URLSearchParams(location.search)
    .get('spawn')
    ?.split(',')
    .map(Number);
  if (spawn?.length === 2 && spawn.every(Number.isFinite)) {
    player.placeAt(spawn[0], spawn[1], 0);
    rig.update(1, player.state, { x: 0, y: 0 }, growth.scale);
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

  clock.update(dt);
  autosave.update(dt);
  const scale = growth.update(dt, clock.day);
  player.setScale(scale);
  weather = stepWeather(weather, dt, weatherRand);

  const frozen =
    whiteoutT >= 0 && whiteoutT < W.whiteoutFadeIn + W.whiteoutHold;
  const locked = frozen || restart.isOpen();
  const active = locked ? idleInput : input;
  player.update(dt, active, rig.yaw, world.obstacles, world.island.edgeRadius);
  const squeezing = creche.update(dt, weather, player, scale);
  player.setSlow(squeezing ? TUNING.creche.squeezeSpeedFactor : 1);
  neighbours = countNeighbours(world.creche, player.state, player.radius);
  rig.update(dt, player.state, active.consumeLook(), scale);
  rig.camera.updateMatrixWorld();
  const pp = screenPoint(
    rig.camera,
    world.parent.x,
    TUNING.world.adultHeight * 0.5,
    world.parent.z,
  );
  parentOnScreen =
    pp.front &&
    pp.x >= 0 &&
    pp.x <= window.innerWidth &&
    pp.y >= 0 &&
    pp.y <= window.innerHeight;
  if (input.consumeCall() && whiteoutT < 0 && !restart.isOpen()) call.tryCall();
  call.update(dt);
  world.setParentGlow(call.parentGlow);
  callButton.setCooling(call.cooldownLeft > 0);

  if (whiteoutT < 0) {
    warmth.update(
      dt,
      player.state,
      world.parent,
      player.radius,
      neighbours,
      weather,
    );
    if (warmth.state.hp <= 0) {
      whiteoutT = 0;
      teleported = false;
      call.clear();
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
      const wake = wakeDistanceFor(player.radius);
      player.placeAt(
        p.x + Math.sin(dir) * wake,
        p.z + Math.cos(dir) * wake,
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
  const source = live ? warmth.source : null;
  player.setShiver(shiverAmount(temp));
  overlays.setFrost(temp);
  const warming =
    live &&
    (source === 'huddleCentre' || (source === 'parent' && warmth.rate > 0)) &&
    (temp < TUNING.bodyTemp.max || hp < TUNING.hp.max);
  overlays.setWarm(warming);
  hud.set(hp, temp, live ? warmth.rate : 0, source);
  if (live && warmth.drain > 0 && warmth.rate < 0 && weather.phase === 'calm') {
    hints.show('cold', '離爸爸媽媽太遠會失溫，回到腳邊暖一暖吧');
  }
  dayCounter.set(clock.day);
  showReadout?.(
    player.state.x,
    player.state.z,
    warmth.distance,
    temp,
    hp,
    clock.day,
    scale,
    weather.phase,
    neighbours,
  );
  weatherFx.update(dt, weather);
  banner.set(weather.phase);
  const inCentre = neighbours >= TUNING.huddle.centreMin;
  const needArrow = weather.phase !== 'calm' && !inCentre;
  const cp = crecheArrow.set(
    needArrow,
    needArrow ? relativeAngle(player.state, world.crecheSpot, rig.yaw) : 0,
  );
  parentArrow.set(
    whiteoutT < 0 && !parentOnScreen,
    relativeAngle(player.state, world.parent, rig.yaw),
    cp ? [cp] : [],
  );
  callFx.update(dt, call, parentOnScreen, parentArrow);

  renderer.render(world.scene, rig.camera);
});
