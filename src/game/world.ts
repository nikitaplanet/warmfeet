import * as THREE from 'three';
import { TUNING } from '../config/tuning';

export interface Obstacle {
  x: number;
  z: number;
  r: number;
}

export interface World {
  scene: THREE.Scene;
  /** 家長位置（階段 B 的取暖判定會用） */
  parent: { x: number; z: number };
  obstacles: Obstacle[];
}

const W = TUNING.world;

// 固定種子的亂數，讓場景每次一樣
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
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
  const repeat = W.groundSize / 8;
  tex.repeat.set(repeat, repeat);
  return tex;
}

function box(
  w: number,
  h: number,
  d: number,
  color: number,
  x: number,
  y: number,
  z: number,
) {
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color, roughness: 0.9 }),
  );
  m.position.set(x, y, z);
  return m;
}

// 成年企鵝：面向 +z
function makeAdult(): THREE.Group {
  const g = new THREE.Group();
  const H = W.adultHeight;
  g.add(box(0.46, H * 0.65, 0.34, 0x2b2f3a, 0, H * 0.4, 0));
  g.add(box(0.34, H * 0.55, 0.06, 0xf4f4f0, 0, H * 0.38, 0.18));
  g.add(box(0.3, H * 0.26, 0.3, 0x1f232d, 0, H * 0.87, 0));
  g.add(box(0.1, 0.06, 0.18, 0xe8a23a, 0, H * 0.84, 0.2));
  g.add(box(0.31, 0.05, 0.31, 0xf2b84a, 0, H * 0.74, 0));
  g.add(box(0.06, H * 0.45, 0.2, 0x1f232d, 0.27, H * 0.45, 0));
  g.add(box(0.06, H * 0.45, 0.2, 0x1f232d, -0.27, H * 0.45, 0));
  g.add(box(0.14, 0.04, 0.2, 0x1f232d, 0.1, 0.02, 0.04));
  g.add(box(0.14, 0.04, 0.2, 0x1f232d, -0.1, 0.02, 0.04));
  return g;
}

export function createWorld(): World {
  const rand = mulberry32(20260703);
  const scene = new THREE.Scene();
  const skyColor = 0xbcd6ea;
  scene.background = new THREE.Color(skyColor);
  scene.fog = new THREE.Fog(skyColor, W.fogNear, W.fogFar);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(W.groundSize, W.groundSize),
    new THREE.MeshStandardMaterial({
      map: makeIceTexture(rand),
      roughness: 0.85,
    }),
  );
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  scene.add(new THREE.HemisphereLight(0xdcecff, 0x8fa8bd, 1.4));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(8, 12, 5);
  scene.add(sun);

  // 成年企鵝：家長 + 散落的地標
  const parent = { x: W.parentX, z: W.parentZ };
  const obstacles: Obstacle[] = [
    { x: parent.x, z: parent.z, r: W.adultRadius },
  ];
  const parentMesh = makeAdult();
  parentMesh.position.set(parent.x, 0, parent.z);
  scene.add(parentMesh);

  const landmarks: [number, number][] = [
    [-7, -9],
    [9, -14],
    [-16, 6],
    [14, 10],
    [-4, 22],
    [25, -6],
    [-30, -20],
    [6, -38],
  ];
  for (const [x, z] of landmarks) {
    const a = makeAdult();
    a.position.set(x, 0, z);
    a.rotation.y = rand() * Math.PI * 2;
    scene.add(a);
    obstacles.push({ x, z, r: W.adultRadius });
  }

  // 小雪堆：讓移動看得出來
  const mounds = new THREE.InstancedMesh(
    new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0xf6fbff, roughness: 1 }),
    W.moundCount,
  );
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3();
  let n = 0;
  while (n < W.moundCount) {
    const ang = rand() * Math.PI * 2;
    const dist = Math.sqrt(rand()) * W.moundExtent;
    const x = Math.cos(ang) * dist;
    const z = Math.sin(ang) * dist;
    if (obstacles.some((o) => Math.hypot(o.x - x, o.z - z) < 1.5)) continue;
    const s = 0.1 + rand() * 0.35;
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rand() * Math.PI * 2);
    scl.set(s * (1 + rand()), s * 0.4, s * (1 + rand()));
    mounds.setMatrixAt(n++, m4.compose(pos.set(x, 0, z), q, scl));
  }
  scene.add(mounds);

  return { scene, parent, obstacles };
}
