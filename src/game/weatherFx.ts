import * as THREE from 'three';
import { TUNING } from '../config/tuning';
import type { World } from './world';
import type { Weather } from './weather';

const T = TUNING.weather;
const S = T.snow;

// 暴風雪視覺：全部由 intensity 驅動；intensity 為 0 時與平常完全一樣
export function createWeatherFx(world: World, camera: THREE.Camera) {
  const scene = world.scene;
  const fog = scene.fog as THREE.Fog;
  const bg = scene.background as THREE.Color;
  const baseSky = bg.clone();
  const stormSky = new THREE.Color(T.stormSky);
  const baseHemi = world.lights.hemi.intensity;
  const baseSun = world.lights.sun.intensity;

  const pos = new Float32Array(S.count * 3);
  const mul = new Float32Array(S.count);
  const half = S.boxSize / 2;
  for (let i = 0; i < S.count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * S.boxSize;
    pos[i * 3 + 1] = Math.random() * S.boxHeight;
    pos[i * 3 + 2] = (Math.random() - 0.5) * S.boxSize;
    mul[i] = 0.7 + Math.random() * 0.6;
  }
  const geometry = new THREE.BufferGeometry();
  const attr = new THREE.BufferAttribute(pos, 3);
  attr.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', attr);
  // 圓形雪花貼圖
  const dot = document.createElement('canvas');
  dot.width = dot.height = 32;
  const g = dot.getContext('2d')!;
  const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.6, 'rgba(255,255,255,0.8)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 32, 32);
  const material = new THREE.PointsMaterial({
    color: 0xffffff,
    map: new THREE.CanvasTexture(dot),
    size: S.size,
    sizeAttenuation: false,
    transparent: true,
    depthWrite: false,
    opacity: S.opacity,
  });
  const snow = new THREE.Points(geometry, material);
  snow.frustumCulled = false;
  snow.visible = false;
  scene.add(snow);

  // 以相機為中心的方盒內循環
  const wrap = (v: number, centre: number) =>
    centre +
    ((((v - centre + half) % S.boxSize) + S.boxSize) % S.boxSize) -
    half;

  return {
    update(dt: number, weather: Weather) {
      const t = weather.intensity;
      bg.copy(baseSky).lerp(stormSky, t);
      fog.color.copy(bg);
      fog.near = THREE.MathUtils.lerp(TUNING.world.fogNear, T.stormFogNear, t);
      fog.far = THREE.MathUtils.lerp(TUNING.world.fogFar, T.stormFogFar, t);
      world.lights.hemi.intensity = baseHemi * (1 - (1 - T.stormHemiScale) * t);
      world.lights.sun.intensity = baseSun * (1 - (1 - T.stormSunScale) * t);

      snow.visible = t > 0.001;
      if (!snow.visible) return;
      geometry.setDrawRange(0, Math.ceil(S.count * Math.min(1, t * 1.2)));
      material.opacity = S.opacity * Math.min(1, t * 2);
      const wx = Math.sin(weather.wind) * S.windSpeed * (0.3 + 0.7 * t);
      const wz = Math.cos(weather.wind) * S.windSpeed * (0.3 + 0.7 * t);
      const cx = camera.position.x;
      const cz = camera.position.z;
      for (let i = 0; i < S.count; i++) {
        const k = mul[i] * dt;
        const o = i * 3;
        pos[o] = wrap(pos[o] + wx * k, cx);
        pos[o + 1] -= S.fallSpeed * k;
        if (pos[o + 1] < 0) pos[o + 1] += S.boxHeight;
        pos[o + 2] = wrap(pos[o + 2] + wz * k, cz);
      }
      attr.needsUpdate = true;
    },
  };
}
