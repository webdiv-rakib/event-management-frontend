"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import {
  Html5Qrcode,
  Html5QrcodeScannerState,
  Html5QrcodeSupportedFormats,
} from "html5-qrcode";
import {
  Camera,
  CameraOff,
  Loader2,
  RefreshCw,
  SwitchCamera,
} from "lucide-react";

interface CameraOption {
  id: string;
  label: string;
}

type CameraStatus = "idle" | "starting" | "active" | "error";

interface QrViewfinderProps {
  paused: boolean;
  onScan: (decodedText: string) => void;
}

function describeCameraError(err: unknown): string {
  const message = err instanceof Error ? err.message : String(err ?? "");
  const lower = message.toLowerCase();

  if (
    lower.includes("notallowed") ||
    lower.includes("permission") ||
    lower.includes("denied")
  ) {
    return "Camera permission was denied. Allow camera access in your browser settings, or enter the ticket code manually below.";
  }
  if (
    lower.includes("notfound") ||
    lower.includes("no camera") ||
    lower.includes("requested device not found")
  ) {
    return "No camera was found on this device. Use manual ticket code entry below.";
  }
  if (
    lower.includes("notreadable") ||
    lower.includes("could not start video")
  ) {
    return "Your camera is busy in another app or tab. Close it and tap Retry camera.";
  }
  if (
    typeof window !== "undefined" &&
    !window.isSecureContext &&
    window.location.hostname !== "localhost"
  ) {
    return "Camera scanning requires HTTPS on mobile devices. Use manual entry or open over HTTPS.";
  }
  return "Could not start the camera scanner. Tap Retry camera or enter the ticket code manually.";
}

export function QrViewfinder({ paused, onScan }: QrViewfinderProps) {
  const rawId = useId();
  const elementId = `es-qr-reader-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const onScanRef = useRef(onScan);
  const pausedRef = useRef(paused);
  const mountedRef = useRef(true);

  const [status, setStatus] = useState<CameraStatus>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [cameras, setCameras] = useState<CameraOption[]>([]);
  const [activeCameraId, setActiveCameraId] = useState<string | null>(null);
  const [restartTick, setRestartTick] = useState(0);

  useEffect(() => {
    onScanRef.current = onScan;
  }, [onScan]);

  useEffect(() => {
    pausedRef.current = paused;
    const scanner = scannerRef.current;
    if (!scanner) return;
    try {
      const state = scanner.getState();
      if (paused && state === Html5QrcodeScannerState.SCANNING) {
        scanner.pause(true);
      } else if (!paused && state === Html5QrcodeScannerState.PAUSED) {
        scanner.resume();
      }
    } catch {
      // ignore transient state transitions
    }
  }, [paused]);

  const stopScanner = useCallback(async () => {
    const scanner = scannerRef.current;
    scannerRef.current = null;
    if (!scanner) return;
    try {
      const state = scanner.getState();
      if (
        state === Html5QrcodeScannerState.SCANNING ||
        state === Html5QrcodeScannerState.PAUSED
      ) {
        await scanner.stop();
      }
    } catch {
      // ignore stop race conditions
    }
    try {
      scanner.clear();
    } catch {
      // ignore clear errors if DOM already unmounted
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    let cancelled = false;

    const startCamera = async () => {
      await stopScanner();
      if (cancelled || !mountedRef.current) return;

      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices?.getUserMedia
      ) {
        setStatus("error");
        setErrorMessage(
          "Camera API is unavailable in this browser. Use manual ticket code entry below."
        );
        return;
      }

      setStatus("starting");
      setErrorMessage(null);

      try {
        const scanner = new Html5Qrcode(elementId, {
          formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
          verbose: false,
        });
        scannerRef.current = scanner;

        const targetCamera: string | MediaTrackConstraints = activeCameraId
          ? activeCameraId
          : { facingMode: "environment" };

        await scanner.start(
          targetCamera,
          {
            fps: 10,
            qrbox: (viewfinderWidth, viewfinderHeight) => {
              const side = Math.min(
                260,
                Math.max(180, Math.floor(Math.min(viewfinderWidth, viewfinderHeight) * 0.7))
              );
              return { width: side, height: side };
            },
            aspectRatio: 1,
          },
          (decodedText) => {
            if (pausedRef.current) return;
            onScanRef.current(decodedText);
          },
          () => {
            // Normal per-frame "no QR found" callback — intentionally ignored.
          }
        );

        if (cancelled || !mountedRef.current) {
          await stopScanner();
          return;
        }

        if (pausedRef.current) {
          try {
            scanner.pause(true);
          } catch {
            // ignore
          }
        }

        setStatus("active");

        // Populate camera switcher after permission has been granted.
        try {
          const devices = await Html5Qrcode.getCameras();
          if (!cancelled && mountedRef.current && devices.length > 0) {
            setCameras(
              devices.map((d, idx) => ({
                id: d.id,
                label: d.label || `Camera ${idx + 1}`,
              }))
            );
          }
        } catch {
          // Camera switcher is optional.
        }
      } catch (err) {
        await stopScanner();
        if (!cancelled && mountedRef.current) {
          setStatus("error");
          setErrorMessage(describeCameraError(err));
        }
      }
    };

    void startCamera();

    return () => {
      cancelled = true;
      mountedRef.current = false;
      void stopScanner();
    };
  }, [activeCameraId, elementId, restartTick, stopScanner]);

  const handleSwitchCamera = () => {
    if (cameras.length < 2) return;
    const currentIndex = cameras.findIndex((c) => c.id === activeCameraId);
    const nextIndex = (currentIndex + 1) % cameras.length;
    setActiveCameraId(cameras[nextIndex].id);
  };

  return (
    <div className="overflow-hidden rounded-[20px] border border-[#2C3242] bg-[#1B1F2A] text-white shadow-sm">
      <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
        <div className="flex items-center gap-2 text-[13px] font-medium text-white/90">
          {status === "active" ? (
            <span className="h-2 w-2 rounded-full bg-[#12A150] animate-pulse" />
          ) : status === "starting" ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#F27A99]" />
          ) : (
            <CameraOff className="h-3.5 w-3.5 text-white/60" />
          )}
          <span>
            {status === "active"
              ? paused
                ? "Scanner paused"
                : "Camera live · Align QR inside frame"
              : status === "starting"
                ? "Starting camera..."
                : "Camera unavailable"}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {cameras.length > 1 && status === "active" && (
            <button
              type="button"
              onClick={handleSwitchCamera}
              aria-label="Switch camera"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-2.5 text-[12px] font-medium text-white transition hover:bg-white/20"
            >
              <SwitchCamera className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Flip</span>
            </button>
          )}
          {status === "error" && (
            <button
              type="button"
              onClick={() => setRestartTick((t) => t + 1)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-2.5 text-[12px] font-medium text-white transition hover:bg-white/20"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Retry
            </button>
          )}
        </div>
      </div>

      <div className="relative min-h-[300px] w-full bg-[#1B1F2A]">
        {/* html5-qrcode mounts the live video element into this div */}
        <div
          id={elementId}
          className="es-qr-reader w-full overflow-hidden [&_video]:w-full [&_video]:object-cover"
        />

        {status === "starting" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#1B1F2A] px-6 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10">
              <Camera className="h-6 w-6 text-white/80" aria-hidden="true" />
            </div>
            <p className="text-sm font-medium text-white/90">
              Requesting camera access...
            </p>
            <p className="max-w-xs text-xs text-white/60">
              Approve the browser prompt to start scanning attendee passes.
            </p>
          </div>
        )}

        {status === "error" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#1B1F2A] px-6 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#A80E36]/25 text-[#FDE6EB]">
              <CameraOff className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="text-sm font-semibold text-white">
              Camera scanner unavailable
            </p>
            <p className="max-w-xs text-xs leading-relaxed text-white/70">
              {errorMessage}
            </p>
            <button
              type="button"
              onClick={() => setRestartTick((t) => t + 1)}
              className="mt-1 inline-flex h-10 items-center gap-2 rounded-[10px] border border-[#4A5060] bg-white/10 px-4 text-[13px] font-semibold text-white transition hover:bg-white/20"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Retry camera
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
