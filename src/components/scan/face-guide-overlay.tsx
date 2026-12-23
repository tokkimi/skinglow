"use client";
import { useEffect, useRef } from "react";
import type { FaceLandmarkPoint } from "@/lib/face-mesh/faceMesh.types";

type Pair = { start: number; end: number };

/** Guide de cadrage : un ovale très fin, puis un voile de lignes blanches qui épouse le visage. */
export function FaceGuideOverlay({ landmarks, video, progress }: { landmarks: FaceLandmarkPoint[] | null; video: React.RefObject<HTMLVideoElement | null>; progress: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const lines = useRef<{ voile: Pair[]; contour: Pair[] } | null>(null);
  useEffect(() => { void import("@mediapipe/tasks-vision").then(({ FaceLandmarker: F }) => { lines.current = { voile: F.FACE_LANDMARKS_TESSELATION, contour: F.FACE_LANDMARKS_FACE_OVAL }; }).catch(() => {}); }, []);
  useEffect(() => {
    const c = ref.current, v = video.current, g = c?.getContext("2d");
    if (!c || !v || !g) return;
    const w = c.clientWidth, h = c.clientHeight, r = Math.min(3, devicePixelRatio || 1);
    if (c.width !== Math.round(w * r) || c.height !== Math.round(h * r)) { c.width = Math.round(w * r); c.height = Math.round(h * r); }
    g.setTransform(r, 0, 0, r, 0, 0);
    g.clearRect(0, 0, w, h);
    if (!landmarks || !lines.current || !v.videoWidth) return;
    const k = Math.max(w / v.videoWidth, h / v.videoHeight), dx = (w - v.videoWidth * k) / 2, dy = (h - v.videoHeight * k) / 2;
    const x = (p: FaceLandmarkPoint) => w - (p.x * v.videoWidth * k + dx), y = (p: FaceLandmarkPoint) => p.y * v.videoHeight * k + dy;
    const draw = (l: Pair[], width: number, alpha: number) => {
      g.beginPath();
      for (const { start, end } of l) { const a = landmarks[start], b = landmarks[end]; if (a && b) { g.moveTo(x(a), y(a)); g.lineTo(x(b), y(b)); } }
      g.lineWidth = width; g.strokeStyle = `rgba(255,255,255,${alpha})`; g.stroke();
    };
    draw(lines.current.voile, 0.35, 0.3 + progress * 0.2);
    draw(lines.current.contour, 0.8, 0.75);
  }, [landmarks, progress, video]);
  return (
    <>
      <svg aria-hidden="true" viewBox="0 0 300 400" fill="none" className={`pointer-events-none absolute left-1/2 top-[44%] h-[62%] max-w-[86%] -translate-x-1/2 -translate-y-1/2 transition-opacity duration-700 ${landmarks ? "opacity-0" : "opacity-90"}`}>
        <ellipse cx="150" cy="200" rx="139" ry="190" stroke="#fff" strokeWidth="1" vectorEffect="non-scaling-stroke" />
      </svg>
      <canvas ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" />
    </>
  );
}
