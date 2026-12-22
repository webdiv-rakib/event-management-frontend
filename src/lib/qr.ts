/**
 * QR helpers. The `qrcode` library is imported only when a QR is actually
 * drawn, so it is not part of the initial bundle. The text encoded is always
 * the signed token returned by the API: nothing here builds or logs a token.
 */

export interface QrMatrix {
  /** Modules per side (without the quiet zone). */
  size: number;
  isDark: (row: number, col: number) => boolean;
}

/** Quiet zone, in modules, required around a QR for reliable scanning. */
export const QR_QUIET_ZONE = 4;

export async function buildQrMatrix(text: string): Promise<QrMatrix> {
  const { create } = await import("qrcode");
  const qr = create(text, { errorCorrectionLevel: "M" });
  const { size, data } = qr.modules;
  return { size, isDark: (row, col) => data[row * size + col] === 1 };
}

/**
 * Draws the matrix with whole-pixel modules (so edges stay sharp) and returns
 * the drawn width in pixels, including the quiet zone.
 */
export function drawQr(
  ctx: CanvasRenderingContext2D,
  matrix: QrMatrix,
  x: number,
  y: number,
  modulePx: number
): number {
  const total = matrix.size + QR_QUIET_ZONE * 2;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(x, y, total * modulePx, total * modulePx);
  ctx.fillStyle = "#000000";
  for (let row = 0; row < matrix.size; row += 1) {
    for (let col = 0; col < matrix.size; col += 1) {
      if (matrix.isDark(row, col)) {
        ctx.fillRect(
          x + (col + QR_QUIET_ZONE) * modulePx,
          y + (row + QR_QUIET_ZONE) * modulePx,
          modulePx,
          modulePx
        );
      }
    }
  }
  return total * modulePx;
}
