import * as THREE from 'three';
import { TUNING } from '../config/tuning';

const C = TUNING.camera;

export interface FollowCamera {
  camera: THREE.PerspectiveCamera;
  readonly yaw: number;
  update(
    dt: number,
    target: { x: number; z: number },
    look: { x: number; y: number },
    scale: number,
  ): void;
}

export function createFollowCamera(
  startTarget: { x: number; z: number },
  startScale = 1,
): FollowCamera {
  const camera = new THREE.PerspectiveCamera(C.fov, 1, 0.05, 200);
  let yaw = 0; // 0 = 鏡頭在目標的 +z 側，朝 -z 看
  let pitch: number = C.initialPitch;
  const focus = new THREE.Vector3(
    startTarget.x,
    C.targetHeight * startScale,
    startTarget.z,
  );
  let scale = startScale;

  function place() {
    const cp = Math.cos(pitch);
    camera.position.set(
      focus.x + Math.sin(yaw) * cp * C.distance * scale,
      Math.max(
        focus.y + Math.sin(pitch) * C.distance * scale,
        C.minHeight * scale,
      ),
      focus.z + Math.cos(yaw) * cp * C.distance * scale,
    );
    camera.lookAt(focus);
  }
  place();

  return {
    camera,
    get yaw() {
      return yaw;
    },
    update(dt, target, look, s) {
      scale = s;
      yaw -= look.x * C.lookSensitivity;
      pitch = THREE.MathUtils.clamp(
        pitch - look.y * C.lookSensitivity,
        C.minPitch,
        C.maxPitch,
      );
      // 與幀率無關的平滑跟隨
      const k = 1 - Math.exp(-dt * C.followSharpness);
      focus.x += (target.x - focus.x) * k;
      focus.z += (target.z - focus.z) * k;
      focus.y = C.targetHeight * scale;
      place();
    },
  };
}
