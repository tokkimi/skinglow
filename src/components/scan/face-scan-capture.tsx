"use client";

import * as React from "react";
import { Camera, Loader2, RotateCcw, ShieldCheck } from "lucide-react";
import { FaceGuideOverlay } from "./face-guide-overlay";
import { smoothLandmarks, validateFacePosition } from "@/lib/face-mesh/faceMesh.utils";
import type { FaceLandmarkPoint, FacePositionInstruction } from "@/lib/face-mesh/faceMesh.types";
import { cn } from "@/lib/cn";

type FaceLandmarkerInstance = {
  detectForVideo: (video: HTMLVideoElement, timestamp: number) => {
    faceLandmarks?: FaceLandmarkPoint[][];
  };
  close?: () => void;
};

type FaceScanCaptureProps = {
  labels: Record<FacePositionInstruction | "start" | "retake" | "fallback", string>;
  onCapture: (file: File, landmarks: FaceLandmarkPoint[], imageSize: { width: number; height: number }) => void;
  onFallbackUpload: () => void;
};

export function FaceScanCapture({ labels, onCapture, onFallbackUpload }: FaceScanCaptureProps) {
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const streamRef = React.useRef<MediaStream | null>(null);
  const landmarkerRef = React.useRef<FaceLandmarkerInstance | null>(null);
  const rafRef = React.useRef<number | null>(null);
  const stableSinceRef = React.useRef<number | null>(null);
  const smoothedRef = React.useRef<FaceLandmarkPoint[] | null>(null);

  const [status, setStatus] = React.useState<"loading" | "ready" | "fallback">("loading");
  const [landmarks, setLandmarks] = React.useState<FaceLandmarkPoint[] | null>(null);
  const [instruction, setInstruction] = React.useState<FacePositionInstruction>("noFace");
  const [progress, setProgress] = React.useState(0);
  const [meshAvailable, setMeshAvailable] = React.useState(false);

  const stop = React.useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    landmarkerRef.current?.close?.();
    landmarkerRef.current = null;
  }, []);

  const start = React.useCallback(async () => {
    stop();
    setStatus("loading");
    stableSinceRef.current = null;
    smoothedRef.current = null;
    setLandmarks(null);
    setMeshAvailable(false);
    setProgress(0);
    setInstruction("holdStill");

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 960 },
          height: { ideal: 1280 },
        },
        audio: false,
      });
      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) throw new Error("missing_video");
      video.srcObject = stream;
      await video.play();
      setStatus("ready");

      let landmarker: FaceLandmarkerInstance | null = null;
      try {
        const [{ FaceLandmarker, FilesetResolver }] = await Promise.all([
          import("@mediapipe/tasks-vision"),
        ]);
        const vision = await FilesetResolver.forVisionTasks(
          "/face-model/wasm"
        );
        const options = (delegate: "GPU" | "CPU") => ({
          baseOptions: {
            modelAssetPath:
              "/face-model/face_landmarker.task",
            delegate,
          },
          runningMode: "VIDEO" as const,
          numFaces: 2,
          minFaceDetectionConfidence: 0.55,
          minFacePresenceConfidence: 0.55,
          minTrackingConfidence: 0.55,
        });
        try {
          landmarker = (await FaceLandmarker.createFromOptions(vision, options("GPU"))) as FaceLandmarkerInstance;
        } catch {
          landmarker = (await FaceLandmarker.createFromOptions(vision, options("CPU"))) as FaceLandmarkerInstance;
        }
        landmarkerRef.current = landmarker;
        setMeshAvailable(true);
      } catch (meshError) {
        console.error("face mesh init error", meshError);
        landmarkerRef.current = null;
        setMeshAvailable(false);
        setInstruction("centerFace");
        setProgress(1);
        return;
      }

      let lastInference = 0;
      const loop = (time: number) => {
        if (document.visibilityState === "hidden") {
          rafRef.current = requestAnimationFrame(loop);
          return;
        }
        const currentVideo = videoRef.current;
        const currentLandmarker = landmarkerRef.current ?? landmarker;
        if (!currentVideo || !currentLandmarker || currentVideo.readyState < 2) {
          rafRef.current = requestAnimationFrame(loop);
          return;
        }
        if (time - lastInference >= 66) {
          lastInference = time;
          const result = currentLandmarker.detectForVideo(currentVideo, performance.now());
          const faceCount = result.faceLandmarks?.length ?? 0;
          const rawLandmarks = result.faceLandmarks?.[0] ?? null;
          const nextLandmarks = rawLandmarks ? smoothLandmarks(smoothedRef.current, rawLandmarks, 0.72) : null;
          smoothedRef.current = nextLandmarks;
          setLandmarks(nextLandmarks);

          const preliminary = validateFacePosition(nextLandmarks, faceCount, stableSinceRef.current, time);
          if (preliminary.instruction !== "faceDetected") {
            stableSinceRef.current = null;
          } else if (!stableSinceRef.current) {
            stableSinceRef.current = time;
          }
          const stable = validateFacePosition(nextLandmarks, faceCount, stableSinceRef.current, time);
          setInstruction(stable.instruction);
          setProgress(stable.progress);
        }
        rafRef.current = requestAnimationFrame(loop);
      };
      rafRef.current = requestAnimationFrame(loop);
    } catch (error) {
      console.error("face camera init error", error);
      stop();
      setStatus("fallback");
    }
  }, [stop]);

  React.useEffect(() => {
    const startTimer = window.setTimeout(() => {
      void start();
    }, 0);
    return () => {
      window.clearTimeout(startTimer);
      stop();
    };
  }, [start, stop]);

  const capture = async () => {
    const video = videoRef.current;
    if (!video || status !== "ready" || (meshAvailable && progress < 1)) return;
    const width = video.videoWidth;
    const height = video.videoHeight;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.94));
    if (!blob) return;
    const file = new File([blob], "face-scan.jpg", { type: "image/jpeg" });
    const capturedLandmarks = landmarks ?? [];
    stop();
    onCapture(file, capturedLandmarks, { width, height });
  };

  if (status === "fallback") {
    return (
      <div className="card w-full p-5 text-left">
        <p className="flex items-center gap-2 text-sm">
          <ShieldCheck className="size-4" />
          {labels.fallback}
        </p>
        <button type="button" className="btn mt-4" onClick={onFallbackUpload}>
          <Camera className="size-4" />
          {labels.start}
        </button>
      </div>
    );
  }

  return (
    <div className="up w-full overflow-hidden p-2.5">
      <div className="relative h-[calc(100svh-9rem)] min-h-[420px] max-h-[760px] w-full overflow-hidden rounded-[1.25rem] bg-black sm:min-h-[560px]">
        <video
          ref={videoRef}
          muted
          playsInline
          className="absolute inset-0 size-full scale-x-[-1] object-cover"
        />
        {status === "loading" && (
          <div className="absolute inset-0 flex items-center justify-center bg-[var(--cocoa)]">
            <div className="relative flex size-48 items-center justify-center">
              <span className="absolute inset-0 animate-[spin_2.8s_linear_infinite] rounded-full border-2 border-transparent border-r-white/30 border-t-white" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.svg" alt="Skin Glow Geneva" width={1246} height={836} className="h-auto w-32 brightness-0 invert" />
            </div>
          </div>
        )}
        {status === "ready" && (
          <FaceGuideOverlay landmarks={landmarks} video={videoRef} progress={progress} />
        )}
        <div className="absolute inset-x-5 top-4 h-1 rounded-full bg-white/18">
          <span
            className="block h-full rounded-full bg-white shadow-[0_0_16px_rgba(255,255,255,0.9)] transition-all"
            style={{ width: `${Math.max(4, progress * 100)}%` }}
          />
        </div>
        <div className="absolute inset-x-4 bottom-4 flex flex-col items-center gap-2">
          <div className="max-w-[86vw] rounded-full border border-white/45 bg-black/18 px-4 py-2 text-center text-xs font-medium text-white backdrop-blur-md sm:text-sm">
            {status === "loading" ? (
              <span className="inline-flex items-center gap-2">
                <Loader2 className="size-4 animate-spin" />
                {labels.holdStill}
              </span>
            ) : (
              labels[instruction]
            )}
          </div>
          <button
            type="button"
            onClick={capture}
            disabled={status !== "ready" || (meshAvailable && progress < 1)}
            aria-label={labels.start}
            className={cn(
              "flex size-14 items-center justify-center rounded-full border border-white/70 bg-white/10 text-white backdrop-blur-md transition sm:size-16",
              status === "ready" && (!meshAvailable || progress >= 1)
                ? "shadow-[0_0_28px_rgba(255,255,255,0.8)] hover:bg-white/20"
                : "opacity-45"
            )}
          >
            <Camera className="size-6 sm:size-7" />
          </button>
          <button
            type="button"
            onClick={() => void start()}
            className="inline-flex items-center gap-2 text-xs font-medium text-white/80"
          >
            <RotateCcw className="size-3.5" />
            {labels.retake}
          </button>
          <button type="button" onClick={onFallbackUpload} className="text-xs font-medium text-white/80 underline underline-offset-4">
            {labels.fallback}
          </button>
        </div>
      </div>
    </div>
  );
}
