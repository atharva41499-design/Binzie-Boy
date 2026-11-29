import * as THREE from 'three';

export interface PerfSample {
  fps: number;
  avgFrameMs: number;
  p99FrameMs: number;
  drawCalls: number;
  triangles: number;
  programs: number;
  geometries: number;
  textures: number;
  activePointLights: number;
}

declare global {
  interface Window {
    __BINZIE_PERF__?: PerfSample;
  }
}

export class PerfMonitor {
  public readonly enabled: boolean;
  private readonly frameSamples: number[] = [];
  private lastTickMs = 0;
  private sampleAccumSec = 0;
  private sampleFrames = 0;
  private hasPublishedInitial = false;
  private lastSample: PerfSample = {
    fps: 0,
    avgFrameMs: 0,
    p99FrameMs: 0,
    drawCalls: 0,
    triangles: 0,
    programs: 0,
    geometries: 0,
    textures: 0,
    activePointLights: 0,
  };

  constructor() {
    this.enabled =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('perf') === '1';
  }

  public recordFrame(dtSec: number, renderer: THREE.WebGLRenderer, activePointLights: number): void {
    if (!this.enabled) return;

    const nowMs = performance.now();
    const realDtSec =
      this.lastTickMs > 0 ? Math.max(0.001, (nowMs - this.lastTickMs) / 1000) : Math.max(0.001, dtSec);
    this.lastTickMs = nowMs;

    const frameMs = realDtSec * 1000;
    this.frameSamples.push(frameMs);
    if (this.frameSamples.length > 120) this.frameSamples.shift();
    this.sampleAccumSec += realDtSec;
    this.sampleFrames += 1;

    if (!this.hasPublishedInitial || this.sampleAccumSec >= 1.0) {
      this.hasPublishedInitial = true;
      const sorted = [...this.frameSamples].sort((a, b) => a - b);
      const p99Idx = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.99));
      const avgMs = (this.sampleAccumSec / Math.max(1, this.sampleFrames)) * 1000;
      const fps = Math.round(this.sampleFrames / Math.max(0.001, this.sampleAccumSec));

      this.lastSample = {
        fps,
        avgFrameMs: Number(avgMs.toFixed(2)),
        p99FrameMs: Number((sorted[p99Idx] ?? avgMs).toFixed(2)),
        drawCalls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        programs: renderer.info.programs?.length ?? 0,
        geometries: renderer.info.memory.geometries,
        textures: renderer.info.memory.textures,
        activePointLights,
      };
      window.__BINZIE_PERF__ = this.lastSample;
      this.sampleAccumSec = 0;
      this.sampleFrames = 0;
    }
  }

  public getLatest(): PerfSample {
    return this.lastSample;
  }
}
