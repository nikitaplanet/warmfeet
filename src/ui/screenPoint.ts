import * as THREE from 'three';

const v = new THREE.Vector3();

// 世界座標投影到螢幕像素；front = false 表示在鏡頭後方
export function screenPoint(
  camera: THREE.PerspectiveCamera,
  x: number,
  y: number,
  z: number,
) {
  v.set(x, y, z).applyMatrix4(camera.matrixWorldInverse);
  const front = v.z < -camera.near;
  v.applyMatrix4(camera.projectionMatrix);
  return {
    x: ((v.x + 1) / 2) * window.innerWidth,
    y: ((1 - v.y) / 2) * window.innerHeight,
    front,
  };
}
