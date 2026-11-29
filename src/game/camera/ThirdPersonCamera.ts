import * as THREE from 'three';
import type { BrownieActionState, GamePhase } from '../types';
import type { WallMeshRecord } from '../world/ApartmentBuilder';

const _camGoal = new THREE.Vector3();
const _camLook = new THREE.Vector3();

export type CameraPresetLabel = 'Hero Stray' | 'Close Fur' | 'Wide Room';

export interface CameraPresetConfig {
  label: CameraPresetLabel;
  dist: number;
  pitch: number;
}

export const CAMERA_PRESETS: CameraPresetConfig[] = [
  { label: 'Hero Stray', dist: 2.05, pitch: 0.22 },
  { label: 'Close Fur', dist: 1.32, pitch: 0.14 },
  { label: 'Wide Room', dist: 3.25, pitch: 0.42 },
];

export interface CameraUpdateContext {
  dt: number;
  timeSec: number;
  phase: GamePhase;
  photoMode: boolean;
  zoomiesActive: boolean;
  actionState: BrownieActionState;
  catPos: THREE.Vector3;
  catYaw: number;
  moveX: number;
  moveZ: number;
  moveSpeed: number;
  walls: WallMeshRecord[];
}

export class ThirdPersonCamera {
  public yaw = Math.PI * 0.78;
  public pitch = 0.22;
  public dist = 2.05;
  public presetIndex = 0;

  private smoothedDist = 2.05;
  private smoothedLookY = 0.22;
  private manualLookCooldown = 0;

  constructor(initialPresetIndex = 0) {
    this.setPresetIndex(initialPresetIndex);
  }

  public setPresetIndex(index: number): CameraPresetConfig {
    const safeIdx = ((index % CAMERA_PRESETS.length) + CAMERA_PRESETS.length) % CAMERA_PRESETS.length;
    this.presetIndex = safeIdx;
    const preset = CAMERA_PRESETS[safeIdx];
    this.dist = preset.dist;
    this.pitch = preset.pitch;
    return preset;
  }

  public cyclePreset(): CameraPresetConfig {
    return this.setPresetIndex(this.presetIndex + 1);
  }

  public getPresetLabel(): CameraPresetLabel {
    return CAMERA_PRESETS[this.presetIndex].label;
  }

  public resetForNewGame(): void {
    this.yaw = Math.PI * 0.78;
    const preset = CAMERA_PRESETS[this.presetIndex];
    this.dist = preset.dist;
    this.pitch = preset.pitch;
    this.manualLookCooldown = 0;
  }

  /**
   * Immediate manual camera orbit from touch drag, mouse drag, or pointer lock.
   * Sets manualLookCooldown so auto-follow never fights player camera control.
   */
  public applyOrbitDelta(deltaX: number, deltaY: number, scaleX = 0.0055, scaleY = 0.0045): void {
    if (Math.abs(deltaX) < 1e-4 && Math.abs(deltaY) < 1e-4) return;
    this.yaw -= deltaX * scaleX;
    this.pitch = THREE.MathUtils.clamp(this.pitch + deltaY * scaleY, -0.1, 1.18);
    this.manualLookCooldown = 1.25;
  }

  /**
   * Keyboard (J/L/[ /]) or gamepad stick orbit with full manual priority.
   */
  public applyContinuousOrbit(yawDelta: number, pitchDelta = 0): void {
    if (Math.abs(yawDelta) < 1e-5 && Math.abs(pitchDelta) < 1e-5) return;
    this.yaw += yawDelta;
    if (pitchDelta !== 0) {
      this.pitch = THREE.MathUtils.clamp(this.pitch + pitchDelta, -0.1, 1.18);
    }
    this.manualLookCooldown = 1.25;
  }

  public applyZoomDelta(deltaY: number): void {
    this.dist = THREE.MathUtils.clamp(this.dist + deltaY * 0.0018, 1.4, 5.2);
  }

  public update(camera: THREE.PerspectiveCamera, ctx: CameraUpdateContext): void {
    const {
      dt,
      timeSec,
      phase,
      photoMode,
      zoomiesActive,
      actionState,
      catPos,
      catYaw,
      moveX,
      moveZ,
      moveSpeed,
      walls,
    } = ctx;

    if (phase === 'title') {
      const ang = Math.PI * 0.24 + Math.sin(timeSec * 0.34) * 0.42;
      _camGoal.set(-0.85 + Math.sin(ang) * 0.96, 0.39, -0.82 + Math.cos(ang) * 0.96);
      _camLook.set(-0.85, 0.23, -0.8);
      camera.position.lerp(_camGoal, 1 - Math.exp(-3.5 * dt));
      camera.lookAt(_camLook);
      return;
    }

    if (this.manualLookCooldown > 0) {
      this.manualLookCooldown = Math.max(0, this.manualLookCooldown - dt);
    }

    // Gentle third-person follow after manual-look cooldown, never abrupt and suppressed when walking toward camera
    const moveLen = Math.hypot(moveX, moveZ);
    if (!photoMode && this.manualLookCooldown <= 0 && moveLen > 0.14 && moveSpeed > 0.25) {
      const behindCatYaw = catYaw + Math.PI;
      const walkingTowardCamera =
        moveZ < -0.45 && Math.abs(moveX) < 0.28 && Math.abs(angleDiff(catYaw, this.yaw)) < 0.72;
      if (!walkingTowardCamera) {
        const turnStrength = THREE.MathUtils.clamp(Math.abs(moveX) * 0.9 + 0.35, 0.35, 1.0);
        const followRate = 1.55 * turnStrength;
        this.yaw = lerpAngle(this.yaw, behindCatYaw, 1 - Math.exp(-followRate * dt));
      }
    }

    const targetFov = zoomiesActive ? 60 : 52;
    if (Math.abs(camera.fov - targetFov) > 0.1) {
      camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 7, dt);
      camera.updateProjectionMatrix();
    }

    const targetLookHeight =
      actionState === 'crouch' ||
      actionState === 'peek' ||
      actionState === 'loaf' ||
      actionState === 'rest_chin' ||
      actionState === 'sleep_side' ||
      actionState === 'sprawl' ||
      actionState === 'sleep_curl'
        ? 0.16
        : actionState === 'jump'
          ? 0.28
          : 0.22;
    this.smoothedLookY = THREE.MathUtils.damp(this.smoothedLookY, targetLookHeight, 10, dt);
    this.smoothedDist = THREE.MathUtils.damp(this.smoothedDist, this.dist, 10, dt);
    _camLook.set(catPos.x, catPos.y + this.smoothedLookY, catPos.z);

    // Elevation-aware camera vertical ceiling bounds
    const inGroundLobby = catPos.y < -6.0 && catPos.x >= -10.5;
    const onFloor4Outdoors =
      catPos.y < 2.6 &&
      ((catPos.x > 3.2 && catPos.z > -2.6) ||
        (catPos.x < -11.4 && catPos.z < -2.6) ||
        (catPos.x < -8.6 && catPos.z >= -2.6) ||
        (catPos.z > 10.6 && catPos.x < -1.8));
    const onRooftop = catPos.y >= 2.6;
    const minCamY = catPos.y < -6.0 ? -11.2 : onRooftop ? Math.max(0.28, _camLook.y - 0.65) : 0.28;
    const maxCamY = inGroundLobby
      ? -8.55
      : catPos.y < -6.0
        ? -5.2
        : onFloor4Outdoors || onRooftop
          ? _camLook.y + 3.6
          : 2.94;

    const horiz = Math.cos(this.pitch) * this.smoothedDist;
    const vert = Math.sin(this.pitch) * this.smoothedDist;
    _camGoal.set(
      _camLook.x + Math.sin(this.yaw) * horiz,
      THREE.MathUtils.clamp(_camLook.y + vert, minCamY, maxCamY),
      _camLook.z + Math.cos(this.yaw) * horiz,
    );

    camera.position.lerp(_camGoal, 1 - Math.exp(-14 * dt));
    camera.lookAt(_camLook);

    // Architectural Cutaway using pre-compiled opaque vs translucent material swap (zero shader recompile stalls)
    const camPos = camera.position;
    for (let i = 0; i < walls.length; i++) {
      const w = walls[i];
      const blocksView = segmentIntersectsBox(
        _camLook.x,
        _camLook.y,
        _camLook.z,
        camPos.x,
        camPos.y,
        camPos.z,
        w.minX - 0.1,
        w.maxX + 0.1,
        w.minY,
        w.maxY,
        w.minZ - 0.1,
        w.maxZ + 0.1,
      );
      const targetOpacity = blocksView ? 0.14 : 1.0;
      const nextOpacity = THREE.MathUtils.damp(w.opacity, targetOpacity, 12, dt);
      w.opacity = nextOpacity;
      const shouldFade = nextOpacity < 0.985;
      if (shouldFade) {
        if (w.mesh.material !== w.cutawayMat) {
          w.mesh.material = w.cutawayMat;
        }
        w.cutawayMat.opacity = nextOpacity;
      } else if (w.mesh.material !== w.opaqueMat) {
        w.mesh.material = w.opaqueMat;
      }
    }
  }
}

function angleDiff(a: number, b: number): number {
  return Math.atan2(Math.sin(b - a), Math.cos(b - a));
}

function lerpAngle(a: number, b: number, t: number): number {
  return a + angleDiff(a, b) * t;
}

function segmentIntersectsBox(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
  minZ: number,
  maxZ: number,
): boolean {
  let tmin = 0.04;
  let tmax = 0.98;
  const dirs = [
    [ax, bx - ax, minX, maxX],
    [ay, by - ay, minY, maxY],
    [az, bz - az, minZ, maxZ],
  ];
  for (let i = 0; i < 3; i++) {
    const [origin, dir, bmin, bmax] = dirs[i];
    if (Math.abs(dir) < 1e-6) {
      if (origin < bmin || origin > bmax) return false;
    } else {
      let t1 = (bmin - origin) / dir;
      let t2 = (bmax - origin) / dir;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
      }
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return false;
    }
  }
  return tmax >= tmin;
}
