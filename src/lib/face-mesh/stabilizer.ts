import type { LandmarkPoint } from "./tracking";

// Use relatively rigid landmarks, not lips/eyelids which must articulate.
const ANCHORS = [4, 6, 10, 33, 133, 168, 195, 234, 263, 362, 454];

/** Smooth local landmark noise after compensating for the current head pose.
 * A plain EMA in screen coordinates delays the whole mask behind the video.
 */
export class FaceStabilizer {
  private raw: LandmarkPoint[] | null = null;
  private filtered: LandmarkPoint[] | null = null;
  private time = 0;
  private aspect = 1;

  reset() { this.raw = this.filtered = null; this.time = 0; }

  update(next: LandmarkPoint[], time: number, aspect = 1): LandmarkPoint[] {
    if (aspect !== this.aspect) { this.reset(); this.aspect = aspect; }
    // Normalized camera x/y have different physical scales in a portrait
    // frame. Solve head motion in an isotropic frame, then return normalized.
    const physical = next.map(p => ({ ...p, x: p.x * aspect }));
    return this.updatePhysical(physical, time).map(p => ({ ...p, x: p.x / aspect }));
  }

  private updatePhysical(next: LandmarkPoint[], time: number): LandmarkPoint[] {
    const previous = this.raw;
    const filtered = this.filtered;
    const dt = time - this.time;
    this.time = time;
    this.raw = next.map(p => ({ ...p }));
    if (!previous || !filtered || previous.length !== next.length || dt <= 0 || dt > 200 || next.length < 468) {
      return this.filtered = next.map(p => ({ ...p }));
    }
    const center = (points: LandmarkPoint[]) => ANCHORS.reduce((s, i) => ({ x: s.x + points[i].x / ANCHORS.length, y: s.y + points[i].y / ANCHORS.length }), { x: 0, y: 0 });
    const a = center(previous), b = center(next);
    let dot = 0, cross = 0, norm = 0;
    for (const i of ANCHORS) {
      const px = previous[i].x - a.x, py = previous[i].y - a.y;
      const nx = next[i].x - b.x, ny = next[i].y - b.y;
      dot += px * nx + py * ny; cross += px * ny - py * nx; norm += px * px + py * py;
    }
    if (norm < 1e-8) return this.filtered = next.map(p => ({ ...p }));
    const c = dot / norm, s = cross / norm;
    const size = Math.max(.05, Math.hypot(next[234].x - next[454].x, next[234].y - next[454].y));
    if (Math.hypot(b.x - a.x, b.y - a.y) > size * .45 || Math.hypot(c, s) < .7 || Math.hypot(c, s) > 1.4) {
      return this.filtered = next.map(p => ({ ...p }));
    }
    return this.filtered = next.map((p, i) => {
      const old = filtered[i];
      const x = b.x + c * (old.x - a.x) - s * (old.y - a.y);
      const y = b.y + s * (old.x - a.x) + c * (old.y - a.y);
      const residual = Math.hypot(p.x - x, p.y - y) / size;
      // Still lips: suppress subpixel jitter. Speech/blinks: follow quickly.
      const motion = Math.min(1, Math.max(0, (residual - .002) / .018));
      const tau = 85 * (1 - motion) + 7 * motion;
      const alpha = 1 - Math.exp(-dt / tau);
      return { x: x + (p.x - x) * alpha, y: y + (p.y - y) * alpha, z: p.z };
    });
  }
}

export function previewSize(width: number, height: number, maxSide = 960) {
  const scale = Math.min(1, maxSide / Math.max(1, width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}
