import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { TUNING } from '../config/tuning';

// [寬, 高, 深, 顏色, x, y, z]，企鵝面向 +z
type Part = [number, number, number, number, number, number, number];

const H = TUNING.world.adultHeight;

const CHICK_PARTS: Part[] = [
  [0.14, 0.15, 0.12, 0x9aa0a8, 0, 0.12, 0],
  [0.1, 0.1, 0.02, 0xe9e9e4, 0, 0.11, 0.065],
  [0.12, 0.1, 0.11, 0x1f232d, 0, 0.25, 0],
  [0.04, 0.025, 0.05, 0xe8a23a, 0, 0.24, 0.08],
  [0.012, 0.012, 0.01, 0xffffff, 0.03, 0.27, 0.056],
  [0.012, 0.012, 0.01, 0xffffff, -0.03, 0.27, 0.056],
  [0.02, 0.09, 0.07, 0x7d838c, 0.08, 0.12, 0],
  [0.02, 0.09, 0.07, 0x7d838c, -0.08, 0.12, 0],
];

const ADULT_PARTS: Part[] = [
  [0.46, H * 0.65, 0.34, 0x2b2f3a, 0, H * 0.4, 0],
  [0.34, H * 0.55, 0.06, 0xf4f4f0, 0, H * 0.38, 0.18],
  [0.3, H * 0.26, 0.3, 0x1f232d, 0, H * 0.87, 0],
  [0.1, 0.06, 0.18, 0xe8a23a, 0, H * 0.84, 0.2],
  [0.31, 0.05, 0.31, 0xf2b84a, 0, H * 0.74, 0],
  [0.06, H * 0.45, 0.2, 0x1f232d, 0.27, H * 0.45, 0],
  [0.06, H * 0.45, 0.2, 0x1f232d, -0.27, H * 0.45, 0],
  [0.14, 0.04, 0.2, 0x1f232d, 0.1, 0.02, 0.04],
  [0.14, 0.04, 0.2, 0x1f232d, -0.1, 0.02, 0.04],
];

// 家長記號：腰間一圈珊瑚紅帶，從小企鵝的低視角也看得到
const PARENT_PARTS: Part[] = [
  ...ADULT_PARTS,
  [0.5, 0.09, 0.38, 0xd9473f, 0, H * 0.3, 0],
];

// 把所有方塊合成一個帶頂點色的幾何，一隻企鵝 = 一次 draw call
function merge(parts: Part[]): THREE.BufferGeometry {
  const geos = parts.map(([w, h, d, hex, x, y, z]) => {
    const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z);
    const c = new THREE.Color(hex);
    const colors: number[] = [];
    for (let i = 0; i < g.attributes.position.count; i++) {
      colors.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    return g;
  });
  const merged = mergeGeometries(geos);
  geos.forEach((g) => g.dispose());
  return merged;
}

export const chickGeometry = merge(CHICK_PARTS);
export const adultGeometry = merge(ADULT_PARTS);
export const parentGeometry = merge(PARENT_PARTS);

export const penguinMaterial = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.9,
});
