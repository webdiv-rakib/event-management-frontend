"use client";

import { Share2 } from "lucide-react";
import { toast } from "sonner";

export function ShareButton({ title }: { title: string }) {
  const handleShare = async () => {
    const url = window.location.origin + window.location.pathname;
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast.success("Link copied to clipboard");
    } catch (error) {
      // Dismissing the native share sheet is not an error.
      if (error instanceof DOMException && error.name === "AbortError") return;
      toast.error("Could not share. Copy the link from the address bar.");
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleShare()}
      className="es-btn es-btn-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--es-primary)"
    >
      <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
      Share
    </button>
  );
}
