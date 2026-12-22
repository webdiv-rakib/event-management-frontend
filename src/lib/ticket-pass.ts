import { formatLongDate, formatTime, getEventZone } from "@/lib/event-detail-format";
import { isDemoToken } from "@/lib/data-mode";
import { buildQrMatrix, drawQr, QR_QUIET_ZONE } from "@/lib/qr";
import { canShowQr, venueLabel } from "@/lib/tickets";
import type { Ticket } from "@/types/ticket";

/**
 * The PDF pass is drawn on a canvas and embedded as an image. That way the
 * browser's own text shaping renders Bangla names correctly (jsPDF's built-in
 * fonts cannot). The QR is drawn with whole-pixel modules, so it stays sharp.
 */
const PX_PER_MM = 8;
const PAGE_MM = { width: 148, height: 210 }; // A5 portrait
const W = PAGE_MM.width * PX_PER_MM;
const H = PAGE_MM.height * PX_PER_MM;
const FONT = '"Inter", "Noto Sans Bengali", "Hind Siliguri", "Kohinoor Bangla", "Bangla Sangam MN", system-ui, sans-serif';

function token(name: string, fallback: string): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

function wrap(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width <= maxWidth || !line) {
      line = next;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    let last = kept[maxLines - 1];
    while (last.length > 1 && ctx.measureText(`${last}…`).width > maxWidth) {
      last = last.slice(0, -1);
    }
    kept[maxLines - 1] = `${last}…`;
    return kept;
  }
  return lines;
}

export async function renderPassCanvas(ticket: Ticket): Promise<HTMLCanvasElement> {
  if (!canShowQr(ticket) || !ticket.qrToken) {
    throw new Error("This ticket has no valid QR code.");
  }
  const matrix = await buildQrMatrix(ticket.qrToken);
  if (document.fonts?.ready) await document.fonts.ready;

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not prepare the ticket.");

  const ink = token("--es-ink", "#141826");
  const muted = token("--es-muted", "#5c6370");
  const border = token("--es-border", "#e6e8ec");
  const dark = token("--es-dark", "#141826");
  const primary = token("--es-primary", "#e8194f");
  const pad = 72;
  const zone = getEventZone({ timezone: ticket.event.timezone ?? "" });

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);
  ctx.textBaseline = "alphabetic";

  // Header band
  ctx.fillStyle = dark;
  ctx.fillRect(0, 0, W, 330);
  ctx.fillStyle = primary;
  ctx.fillRect(0, 330, W, 8);
  ctx.fillStyle = "#d5d8de";
  ctx.font = `600 26px ${FONT}`;
  ctx.fillText(isDemoToken(ticket.qrToken) ? "EVENTSPHERE  ·  DEMO TICKET" : "EVENTSPHERE  ·  ADMIT ONE", pad, 84);
  ctx.fillStyle = "#ffffff";
  ctx.font = `700 54px ${FONT}`;
  const titleLines = wrap(ctx, ticket.event.title, W - pad * 2, 3);
  titleLines.forEach((line, i) => ctx.fillText(line, pad, 160 + i * 64));

  // Details
  const start = ticket.event.startAt;
  const dateText = start ? formatLongDate(start, zone) : "Date to be announced";
  const timeText = start ? formatTime(start, zone) : "";
  const fields: [string, string][] = [
    ["DATE & TIME", timeText ? `${dateText}, ${timeText}` : dateText],
    ["VENUE", venueLabel(ticket)],
    ["TICKET HOLDER", ticket.holderName ?? "—"],
    ["TICKET TYPE", ticket.tierName],
  ];
  let y = 430;
  const colW = (W - pad * 2) / 2 - 16;
  fields.forEach(([label, value], i) => {
    const x = pad + (i % 2) * (colW + 32);
    const rowY = y + Math.floor(i / 2) * 170;
    ctx.fillStyle = muted;
    ctx.font = `600 22px ${FONT}`;
    ctx.fillText(label, x, rowY);
    ctx.fillStyle = ink;
    ctx.font = `600 32px ${FONT}`;
    wrap(ctx, value, colW, 2).forEach((line, li) => ctx.fillText(line, x, rowY + 46 + li * 40));
  });
  y += 2 * 170;

  // Tear line
  ctx.strokeStyle = border;
  ctx.lineWidth = 3;
  ctx.setLineDash([14, 12]);
  ctx.beginPath();
  ctx.moveTo(pad, y);
  ctx.lineTo(W - pad, y);
  ctx.stroke();
  ctx.setLineDash([]);

  // QR (whole-pixel modules for a sharp code)
  const total = matrix.size + QR_QUIET_ZONE * 2;
  const modulePx = Math.floor(560 / total);
  const qrSize = total * modulePx;
  const qrX = Math.round((W - qrSize) / 2);
  const qrY = y + 50;
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = border;
  ctx.lineWidth = 3;
  ctx.strokeRect(qrX - 2, qrY - 2, qrSize + 4, qrSize + 4);
  drawQr(ctx, matrix, qrX, qrY, modulePx);

  // Demo passes are stamped so nobody can mistake them for a real ticket.
  if (isDemoToken(ticket.qrToken)) {
    ctx.save();
    ctx.translate(W / 2, qrY + qrSize / 2);
    ctx.rotate(-Math.PI / 9);
    ctx.fillStyle = "rgba(232, 25, 79, 0.16)";
    ctx.font = `800 150px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("DEMO", 0, 0);
    ctx.restore();
    ctx.textBaseline = "alphabetic";
  }

  // Ticket ID and note
  ctx.textAlign = "center";
  ctx.fillStyle = muted;
  ctx.font = `600 22px ${FONT}`;
  ctx.fillText("TICKET ID", W / 2, qrY + qrSize + 56);
  ctx.fillStyle = ink;
  ctx.font = `700 34px ui-monospace, Menlo, Consolas, monospace`;
  ctx.fillText(ticket.ticketNumber, W / 2, qrY + qrSize + 100);
  ctx.fillStyle = muted;
  ctx.font = `400 22px ${FONT}`;
  ctx.fillText(
    isDemoToken(ticket.qrToken)
      ? "DEMO TICKET — NOT VALID FOR ENTRY. Sample data only."
      : "Show this QR at the gate. It is signed and can be used once.",
    W / 2,
    H - 48
  );
  ctx.textAlign = "left";

  return canvas;
}

function fileSafe(text: string): string {
  return text.replace(/[^A-Za-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "ticket";
}

/** Builds the one-page PDF and downloads it. jsPDF loads only when this runs. */
export async function downloadTicketPdf(ticket: Ticket): Promise<void> {
  const canvas = await renderPassCanvas(ticket);
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({
    unit: "mm",
    format: [PAGE_MM.width, PAGE_MM.height],
    orientation: "portrait",
    compress: true,
  });
  doc.addImage(canvas.toDataURL("image/png"), "PNG", 0, 0, PAGE_MM.width, PAGE_MM.height);
  doc.setProperties({ title: `Ticket ${ticket.ticketNumber}` });
  doc.save(`eventsphere-ticket-${fileSafe(ticket.ticketNumber)}.pdf`);
}
