import * as THREE from 'three';
import { TUNING } from '../config/tuning';

const I = TUNING.world.island;

/** 角度 = atan2(z, x)，回傳該方向島緣離中心的距離 */
export type EdgeRadius = (angle: number) => number;

export interface Island {
  object: THREE.Group;
  edgeRadius: EdgeRadius;
}

// 點離島緣的徑向距離（正 = 在島內）
export function edgeGap(edgeRadius: EdgeRadius, x: number, z: number): number {
  return edgeRadius(Math.atan2(z, x)) - Math.hypot(x, z);
}

function makeIceTexture(rand: () => number) {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  g.fillStyle = '#e6f1f9';
  g.fillRect(0, 0, size, size);
  for (let i = 0; i < 900; i++) {
    const v = rand() < 0.5 ? 255 : 190;
    g.fillStyle = `rgba(${v - 40},${v - 15},${v},${0.05 + rand() * 0.08})`;
    g.beginPath();
    g.arc(rand() * size, rand() * size, 1 + rand() * 5, 0, Math.PI * 2);
    g.fill();
  }
  // 細裂紋
  g.strokeStyle = 'rgba(150,185,215,0.25)';
  for (let i = 0; i < 12; i++) {
    g.beginPath();
    const x = rand() * size;
    const y = rand() * size;
    g.moveTo(x, y);
    g.lineTo(x + (rand() - 0.5) * 80, y + (rand() - 0.5) * 80);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createIsland(rand: () => number): Island {
  const waves = I.harmonics.map((h) => ({
    k: h.k,
    amp: h.amp * (0.6 + 0.4 * rand()),
    phase: rand() * Math.PI * 2,
  }));
  const edgeRadius: EdgeRadius = (angle) => {
    let s = 0;
    for (const w of waves) s += w.amp * Math.sin(w.k * angle + w.phase);
    return I.radius * (1 + s);
  };

  const n = I.rimSegments;
  const ring = (i: number) => {
    const a = (i / n) * Math.PI * 2;
    const r = edgeRadius(a);
    return [Math.cos(a) * r, Math.sin(a) * r, a] as const;
  };

  // 頂面：由中心放射的扇形
  const topPos: number[] = [0, 0, 0];
  const topUv: number[] = [0, 0];
  const topIdx: number[] = [];
  for (let i = 0; i < n; i++) {
    const [x, z] = ring(i);
    topPos.push(x, 0, z);
    topUv.push(x / I.iceTile, z / I.iceTile);
    topIdx.push(0, 1 + ((i + 1) % n), 1 + i);
  }
  const top = new THREE.BufferGeometry();
  top.setAttribute('position', new THREE.Float32BufferAttribute(topPos, 3));
  top.setAttribute('uv', new THREE.Float32BufferAttribute(topUv, 2));
  top.setIndex(topIdx);
  top.computeVertexNormals();

  // 側面：上緣淺冰藍，往下漸深
  const sidePos: number[] = [];
  const sideNrm: number[] = [];
  const sideCol: number[] = [];
  const sideIdx: number[] = [];
  const upper = new THREE.Color(0xd5e9f6);
  const lower = new THREE.Color(0x2b5878);
  for (let i = 0; i < n; i++) {
    const [x, z, a] = ring(i);
    sidePos.push(x, 0, z, x, -I.depth, z);
    sideNrm.push(Math.cos(a), 0, Math.sin(a), Math.cos(a), 0, Math.sin(a));
    sideCol.push(upper.r, upper.g, upper.b, lower.r, lower.g, lower.b);
    const t0 = i * 2;
    const t1 = ((i + 1) % n) * 2;
    sideIdx.push(t0, t1, t0 + 1, t1, t1 + 1, t0 + 1);
  }
  const side = new THREE.BufferGeometry();
  side.setAttribute('position', new THREE.Float32BufferAttribute(sidePos, 3));
  side.setAttribute('normal', new THREE.Float32BufferAttribute(sideNrm, 3));
  side.setAttribute('color', new THREE.Float32BufferAttribute(sideCol, 3));
  side.setIndex(sideIdx);

  const tex = makeIceTexture(rand);
  const object = new THREE.Group();
  object.add(
    new THREE.Mesh(
      top,
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }),
    ),
    new THREE.Mesh(
      side,
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }),
    ),
  );

  // 深色冷海，一路到地平線（被霧吃掉）
  const sea = new THREE.Mesh(
    new THREE.PlaneGeometry(I.seaSize, I.seaSize),
    new THREE.MeshStandardMaterial({ color: 0x1b3d5a, roughness: 0.35 }),
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = -I.height;
  object.add(sea);

  return { object, edgeRadius };
}
