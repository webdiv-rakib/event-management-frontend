"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { buildQrMatrix, drawQr, QR_QUIET_ZONE } from "@/lib/qr";

interface QrCodeProps {
  /** The signed token from the API, encoded exactly as received. */
  value: string;
  /** Drawn size in CSS pixels. */
  size?: number;
  label: string;
}

/** Renders one QR. Give it a `key` that changes with the ticket so state resets. */
export function QrCode({ value, size = 200, label }: QrCodeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const matrix = await buildQrMatrix(value);
        const canvas = canvasRef.current;
        if (cancelled || !canvas) return;
        const total = matrix.size + QR_QUIET_ZONE * 2;
        const dpr = Math.max(1, Math.ceil(window.devicePixelRatio || 1));
        const modulePx = Math.max(2, Math.floor((size * dpr) / total));
        canvas.width = total * modulePx;
        canvas.height = total * modulePx;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("no canvas");
        drawQr(ctx, matrix, 0, 0, modulePx);
        setState("ready");
      } catch {
        if (!cancelled) setState("error");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [value, size]);

  return (
    <div
      className="relative shrink-0 rounded-[14px] border border-(--es-border) bg-white p-2.5"
      style={{ width: size + 22, height: size + 22 }}
    >
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={label}
        className="block"
        style={{
          width: size,
          height: size,
          imageRendering: "pixelated",
          visibility: state === "ready" ? "visible" : "hidden",
        }}
      />
      {state === "loading" && (
        <span role="status" className="absolute inset-0 flex items-center justify-center text-(--es-muted)">
          <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
          <span className="sr-only">Preparing QR code</span>
        </span>
      )}
      {state === "error" && (
        <span role="alert" className="absolute inset-0 flex items-center justify-center p-4 text-center text-sm text-(--es-muted)">
          Could not draw this QR code. Refresh the page.
        </span>
      )}
    </div>
  );
}
