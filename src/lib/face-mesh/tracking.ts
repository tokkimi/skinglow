/**
 * Face-tracking utilities shared by the try-on and the skin scanner.
 * Ported from the studio's existing engine (MediaPipe Face Landmarker, 468
 * points, model and WASM served from /face-model — no third-party CDN).
 */
export type LandmarkPoint = { x: number; y: number; z?: number };

export type PositionInstruction =
  | "centerFace"
  | "moveCloser"
  | "moveFarther"
  | "lookStraight"
  | "holdStill"
  | "improveLighting"
  | "faceDetected"
  | "noFace"
  | "multipleFaces";

export type VideoLandmarker = {
  detectForVideo: (video: HTMLVideoElement | HTMLCanvasElement, timestamp: number) => { faceLandmarks?: LandmarkPoint[][] };
  close?: () => void;
};

export async function createLandmarker(numFaces = 1): Promise<VideoLandmarker> {
  const { FaceLandmarker, FilesetResolver } = await import("@mediapipe/tasks-vision");
  const vision = await FilesetResolver.forVisionTasks("/face-model/wasm");
  const options = (delegate: "GPU" | "CPU") => ({
    baseOptions: { modelAssetPath: "/face-model/face_landmarker.task", delegate },
    runningMode: "VIDEO" as const,
    numFaces,
    // Prefer a stable, clean mesh over a jumpy "instant" overlay. The UI
    // already explains when light or framing needs adjustment.
    minFaceDetectionConfidence: 0.72,
    minFacePresenceConfidence: 0.72,
    minTrackingConfidence: 0.7,
  });
  try {
    return (await FaceLandmarker.createFromOptions(vision, options("GPU"))) as unknown as VideoLandmarker;
  } catch {
    return (await FaceLandmarker.createFromOptions(vision, options("CPU"))) as unknown as VideoLandmarker;
  }
}

export async function openFrontCamera(video: HTMLVideoElement, livePreview = false) {
  const stream = await navigator.mediaDevices.getUserMedia({
    video: {
      facingMode: "user",
      width: { ideal: livePreview ? 960 : 1280 },
      height: { ideal: livePreview ? 1280 : 1920 },
      frameRate: { ideal: 30, min: 24 },
    },
    audio: false,
  });
  video.srcObject = stream;
  try { await video.play(); }
  catch (error) { stream.getTracks().forEach(t => t.stop()); throw error; }
  return stream;
}

export function cameraErrorKind(error: unknown): "denied" | "error" {
  const name = (error as { name?: string })?.name;
  return name === "NotAllowedError" || name === "SecurityError" ? "denied" : "error";
}

export function smoothLandmarks(previous: LandmarkPoint[] | null, next: LandmarkPoint[], smoothing = 0.68): LandmarkPoint[] {
  if (!previous || previous.length !== next.length) return next;
  return next.map((point, i) => {
    const prev = previous[i];
    return { x: prev.x * smoothing + point.x * (1 - smoothing), y: prev.y * smoothing + point.y * (1 - smoothing), z: point.z };
  });
}

/** Framing check: centred, right distance, facing the camera, held still ~0.85 s. */
export function validateFacePosition(
  landmarks: LandmarkPoint[] | null,
  faceCount: number,
  stableSince: number | null,
  now: number,
): { valid: boolean; instruction: PositionInstruction; progress: number } {
  if (faceCount > 1) return { valid: false, instruction: "multipleFaces", progress: 0 };
  if (!landmarks || faceCount === 0) return { valid: false, instruction: "noFace", progress: 0 };

  let minX = 1, maxX = 0, minY = 1, maxY = 0;
  for (const p of landmarks) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  const width = maxX - minX;
  const height = maxY - minY;
  const centerX = minX + width / 2;
  const tilt = Math.abs((landmarks[33]?.y ?? 0) - (landmarks[263]?.y ?? 0));
  const eyeCenter = ((landmarks[33]?.x ?? centerX) + (landmarks[263]?.x ?? centerX)) / 2;
  const yaw = Math.abs((landmarks[1]?.x ?? centerX) - eyeCenter);

  let instruction: PositionInstruction = "faceDetected";
  if (minY < 0.025 || maxY > 0.985 || minX < 0.025 || maxX > 0.975 || Math.abs(centerX - 0.5) > 0.11) instruction = "centerFace";
  else if (height < 0.42) instruction = "moveCloser";
  else if (height > 0.88 || width > 0.82) instruction = "moveFarther";
  else if (tilt > 0.035 || yaw > 0.075) instruction = "lookStraight";

  const stableMs = stableSince && instruction === "faceDetected" ? now - stableSince : 0;
  const progress = Math.max(0, Math.min(1, stableMs / 850));
  return { valid: progress >= 1, instruction: progress >= 1 ? "faceDetected" : instruction, progress };
}
