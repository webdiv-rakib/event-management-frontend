"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import type { User } from "@/types";

interface GoogleCredentialResponse {
  credential?: string;
}

interface GoogleIdInitializeConfig {
  client_id: string;
  callback: (response: GoogleCredentialResponse) => void;
}

interface GoogleButtonConfig {
  type?: "standard" | "icon";
  theme?: "outline" | "filled_blue" | "filled_black";
  size?: "large" | "medium" | "small";
  shape?: "rectangular" | "pill" | "circle" | "square";
  text?: "signin_with" | "signup_with" | "continue_with" | "signin";
  logo_alignment?: "left" | "center";
  width?: number;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (config: GoogleIdInitializeConfig) => void;
          renderButton: (
            parent: HTMLElement,
            options: GoogleButtonConfig
          ) => void;
        };
      };
    };
  }
}

const GOOGLE_GSI_SRC = "https://accounts.google.com/gsi/client";
const GOOGLE_SCRIPT_ID = "google-gsi-client";
const GOOGLE_CLIENT_ID =
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() || "";

let gsiScriptPromise: Promise<void> | null = null;
let gsiScriptLoaded = false;

function subscribeToTheme(callback: () => void): () => void {
  if (typeof document === "undefined") return () => {};
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  return () => observer.disconnect();
}

function getIsDarkTheme(): boolean {
  return (
    typeof document !== "undefined" &&
    document.documentElement.dataset.theme === "dark"
  );
}

function getServerIsDarkTheme(): boolean {
  return false;
}

function loadGoogleGsiScript(): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Window unavailable"));
  }

  if (window.google?.accounts?.id) {
    gsiScriptLoaded = true;
    return Promise.resolve();
  }

  if (gsiScriptPromise) {
    return gsiScriptPromise;
  }

  gsiScriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.getElementById(
      GOOGLE_SCRIPT_ID
    ) as HTMLScriptElement | null;

    if (existing) {
      if (window.google?.accounts?.id) {
        gsiScriptLoaded = true;
        resolve();
        return;
      }
      const onLoad = () => {
        gsiScriptLoaded = true;
        existing.dataset.loaded = "true";
        resolve();
      };
      const onError = () => {
        gsiScriptPromise = null;
        reject(new Error("Failed to load Google Sign-In script"));
      };
      existing.addEventListener("load", onLoad, { once: true });
      existing.addEventListener("error", onError, { once: true });
      return;
    }

    const script = document.createElement("script");
    script.id = GOOGLE_SCRIPT_ID;
    script.src = GOOGLE_GSI_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      gsiScriptLoaded = true;
      script.dataset.loaded = "true";
      resolve();
    };
    script.onerror = () => {
      script.remove();
      gsiScriptPromise = null;
      reject(new Error("Failed to load Google Sign-In script"));
    };
    document.head.appendChild(script);
  });

  return gsiScriptPromise;
}

interface GoogleLoginButtonProps {
  text?: "signin_with" | "signup_with" | "continue_with";
  onSuccess?: (user: User) => void;
  disabled?: boolean;
}

export function GoogleLoginButton({
  text = "continue_with",
  onSuccess,
  disabled = false,
}: GoogleLoginButtonProps) {
  const { googleLogin } = useAuth();
  const isDark = useSyncExternalStore(
    subscribeToTheme,
    getIsDarkTheme,
    getServerIsDarkTheme
  );
  const buttonContainerRef = useRef<HTMLDivElement | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [scriptReady, setScriptReady] = useState(() => gsiScriptLoaded);
  const [scriptError, setScriptError] = useState(false);
  const [retryTick, setRetryTick] = useState(0);

  const handleCredential = useCallback(
    async (response: GoogleCredentialResponse) => {
      if (!response.credential) {
        toast.error("Google did not return a valid credential.");
        return;
      }

      setVerifying(true);
      try {
        const loggedUser = await googleLogin(response.credential);
        onSuccess?.(loggedUser);
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "Google Sign-In failed"
        );
      } finally {
        setVerifying(false);
      }
    },
    [googleLogin, onSuccess]
  );

  const latestHandlerRef = useRef(handleCredential);
  useEffect(() => {
    latestHandlerRef.current = handleCredential;
  }, [handleCredential]);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;

    let cancelled = false;

    loadGoogleGsiScript()
      .then(() => {
        if (cancelled) return;
        const container = buttonContainerRef.current;
        const gsiId = window.google?.accounts?.id;
        if (!container || !gsiId) {
          setScriptError(true);
          return;
        }

        container.innerHTML = "";
        const width = Math.min(Math.max(container.clientWidth || 320, 220), 400);

        gsiId.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (resp) => {
            void latestHandlerRef.current(resp);
          },
        });

        gsiId.renderButton(container, {
          type: "standard",
          theme: isDark ? "filled_black" : "outline",
          size: "large",
          shape: "rectangular",
          text,
          logo_alignment: "center",
          width,
        });

        setScriptError(false);
        setScriptReady(true);
      })
      .catch(() => {
        if (!cancelled) {
          setScriptError(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [text, retryTick, isDark]);

  // Hide cleanly when Google Client ID is not configured yet
  if (!GOOGLE_CLIENT_ID) {
    return null;
  }

  if (scriptError) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-[10px] border border-(--es-border) bg-(--es-surface-subtle) px-3.5 py-2.5 text-xs text-(--es-muted)">
        <span>Could not load Google Sign-In button.</span>
        <button
          type="button"
          onClick={() => {
            gsiScriptPromise = null;
            setScriptError(false);
            setRetryTick((prev) => prev + 1);
          }}
          className="inline-flex shrink-0 items-center gap-1 rounded-[8px] bg-(--es-surface) px-2.5 py-1 font-semibold text-(--es-ink) ring-1 ring-(--es-border-control) transition hover:bg-(--es-canvas)"
        >
          <RefreshCw className="h-3 w-3" />
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-[44px] w-full items-center justify-center">
      <div
        ref={buttonContainerRef}
        className={`flex w-full justify-center ${
          verifying || disabled ? "pointer-events-none opacity-50" : ""
        }`}
      />

      {!scriptReady && !verifying && (
        <div className="absolute inset-0 flex items-center justify-center rounded-[10px] border border-(--es-border) bg-(--es-surface-subtle) text-xs font-medium text-(--es-muted)">
          <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin text-(--es-primary)" />
          Loading Google Sign-In...
        </div>
      )}

      {verifying && (
        <div className="absolute inset-0 flex items-center justify-center rounded-[10px] border border-(--es-border) bg-(--es-surface)/90 text-xs font-semibold text-(--es-ink) backdrop-blur-[1px]">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-(--es-primary)" />
          Signing in with Google...
        </div>
      )}
    </div>
  );
}
