import * as THREE from 'three';
import { TUNING } from '../config/tuning';
import { placeColony, type Obstacle, type Penguin } from './colony';
import { createIsland, edgeGap, type EdgeRadius } from './island';
import {
  adultGeometry,
  chickGeometry,
  parentGeometry,
  penguinMaterial,
} from './penguinGeometry';
import { mulberry32 } from './rng';

export type { Obstacle, Penguin } from './colony';

export interface World {
  scene: THREE.Scene;
  seed: number;
  island: { edgeRadius: EdgeRadius };
  /** 家長位置（取暖判定用），也在 adultObstacles 裡 */
  parent: Penguin;
  /** 家長 + 其他成年企鵝（固定） */
  adultObstacles: Penguin[];
  crecheSpot: { x: number; z: number };
  /** 育幼團小企鵝；改 x/z/heading 後呼叫 syncCreche */
  creche: Penguin[];
  /** 玩家的硬障礙：只有成年企鵝（育幼團小企鵝可擠開，見 creche.ts） */
  obstacles: Obstacle[];
  lights: { hemi: THREE.HemisphereLight; sun: THREE.DirectionalLight };
  /** 把育幼團目前的位置、朝向、大小寫進 instance buffer（也更新碰撞半徑） */
  syncCreche(scale: number): void;
  /** 家長柔和發亮，0..1（呼叫回應用） */
  setParentGlow(amount: number): void;
}

const W = TUNING.world;

export function createWorld(seed: number): World {
  const rand = mulberry32(seed);
  const scene = new THREE.Scene();
  const skyColor = 0xbcd6ea;
  scene.background = new THREE.Color(skyColor);
  scene.fog = new THREE.Fog(skyColor, W.fogNear, W.fogFar);

  const hemi = new THREE.HemisphereLight(0xdcecff, 0x8fa8bd, 1.4);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(8, 12, 5);
  scene.add(sun);

  const island = createIsland(rand);
  scene.add(island.object);
  const colony = placeColony(rand, island.edgeRadius);
  const { parent, crecheSpot } = colony;
  const adultObstacles = colony.adults;
  const creche = colony.chicks;

  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3(1, 1, 1);
  const up = new THREE.Vector3(0, 1, 0);

  function instanced(
    geometry: THREE.BufferGeometry,
    list: Penguin[],
    scale: number,
  ) {
    const mesh = new THREE.InstancedMesh(
      geometry,
      penguinMaterial,
      list.length,
    );
    mesh.frustumCulled = false; // 位置會被改，不用建好的包圍球
    scl.setScalar(scale);
    list.forEach((p, i) => {
      q.setFromAxisAngle(up, p.heading);
      mesh.setMatrixAt(i, m4.compose(pos.set(p.x, 0, p.z), q, scl));
    });
    scene.add(mesh);
    return mesh;
  }

  // 家長（有記號）單獨一個 mesh，其他成年企鵝一個 InstancedMesh
  const parentMaterial = penguinMaterial.clone();
  parentMaterial.emissive = new THREE.Color(TUNING.call.glowColor);
  parentMaterial.emissiveIntensity = 0;
  const parentMesh = new THREE.Mesh(parentGeometry, parentMaterial);
  parentMesh.position.set(parent.x, 0, parent.z);
  parentMesh.rotation.y = parent.heading;
  scene.add(parentMesh);
  instanced(adultGeometry, adultObstacles.slice(1), 1);

  const crecheMesh = instanced(chickGeometry, creche, 1);
  function syncCreche(scale: number) {
    scl.setScalar(scale);
    creche.forEach((c, i) => {
      c.r = TUNING.player.radius * scale;
      q.setFromAxisAngle(up, c.heading);
      crecheMesh.setMatrixAt(i, m4.compose(pos.set(c.x, 0, c.z), q, scl));
    });
    crecheMesh.instanceMatrix.needsUpdate = true;
  }

  // 小雪堆：讓移動看得出來，只在島上
  const moundBlockers: Obstacle[] = [...adultObstacles, ...creche];
  const mounds = new THREE.InstancedMesh(
    new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0xf6fbff, roughness: 1 }),
    W.moundCount,
  );
  let n = 0;
  while (n < W.moundCount) {
    const ang = rand() * Math.PI * 2;
    const dist = Math.sqrt(rand()) * island.edgeRadius(ang);
    const x = Math.cos(ang) * dist;
    const z = Math.sin(ang) * dist;
    if (edgeGap(island.edgeRadius, x, z) < 0.6) continue;
    if (moundBlockers.some((o) => Math.hypot(o.x - x, o.z - z) < 1.5)) continue;
    const s = 0.1 + rand() * 0.35;
    q.setFromAxisAngle(up, rand() * Math.PI * 2);
    scl.set(s * (1 + rand()), s * 0.4, s * (1 + rand()));
    mounds.setMatrixAt(n++, m4.compose(pos.set(x, 0, z), q, scl));
  }
  scene.add(mounds);

  return {
    scene,
    seed,
    island: { edgeRadius: island.edgeRadius },
    parent,
    adultObstacles,
    crecheSpot,
    creche,
    obstacles: adultObstacles,
    lights: { hemi, sun },
    syncCreche,
    setParentGlow(amount) {
      parentMaterial.emissiveIntensity = amount * TUNING.call.glowStrength;
    },
  };
}
