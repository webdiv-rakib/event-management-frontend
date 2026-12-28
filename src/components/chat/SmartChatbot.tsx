"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowRight,
  Calendar,
  MapPin,
  RotateCcw,
  Send,
  X,
} from "lucide-react";
import { LogoMark } from "@/components/layout/Logo";
import { ROUTES } from "@/config/navigation";
import { useAuth } from "@/context/AuthContext";
import { getCategoryStyle, softTint } from "@/lib/category-style";
import { formatBdtPrice, formatEventDate } from "@/lib/event-format";
import { aiService } from "@/services/ai.service";
import type {
  AiChatHistoryItem,
  AiChatQuickAction,
  AiChatSuggestedEvent,
} from "@/types/ai";

type PersonaKey = "GUEST" | "ATTENDEE" | "ORGANIZER" | "ADMIN";

interface ChatEntry {
  id: string;
  role: "user" | "assistant";
  content: string;
  suggestedEvents?: AiChatSuggestedEvent[];
  quickActions?: AiChatQuickAction[];
}

interface PersonaConfig {
  badge: string;
  greeting: string;
  starterPrompts: string[];
}

const HIDDEN_PATH_PREFIXES = [
  "/scanner",
  "/login",
  "/register",
  "/verify-email",
  "/forgot-password",
];

const PERSONA_CONFIGS: Record<PersonaKey, PersonaConfig> = {
  GUEST: {
    badge: "Guest",
    greeting:
      "Hi! I'm EventSphere AI. Ask me for events by city or category, ticket booking steps, or how to become an organizer.",
    starterPrompts: [
      "Events in Dhaka",
      "Music & Concerts",
      "Free events",
      "How to become an organizer?",
    ],
  },
  ATTENDEE: {
    badge: "Attendee",
    greeting:
      "Hi! I'm EventSphere AI. I can suggest events by location or category, help with your QR tickets, or explain refunds.",
    starterPrompts: [
      "Recommend upcoming events",
      "Events in Dhaka",
      "Where are my QR tickets?",
      "How do refunds work?",
    ],
  },
  ORGANIZER: {
    badge: "Organizer",
    greeting:
      "Hi! I'm EventSphere AI. Ask me about creating events, promo codes, live QR check-in, analytics, or live event suggestions.",
    starterPrompts: [
      "How to create an event?",
      "How to set up promo codes?",
      "How does QR check-in work?",
      "Recommend upcoming events",
    ],
  },
  ADMIN: {
    badge: "Admin",
    greeting:
      "Hi! I'm EventSphere AI. Ask me about organizer approvals, event moderation, refund queues, or live platform events.",
    starterPrompts: [
      "Admin moderation guide",
      "Recommend upcoming events",
      "How do refunds work?",
      "Organizer workflow",
    ],
  },
};

function resolvePersona(role?: string): PersonaKey {
  if (role === "ADMIN" || role === "SUPER_ADMIN") return "ADMIN";
  if (role === "ORGANIZER") return "ORGANIZER";
  if (role === "ATTENDEE" || role === "USER" || role === "EVENT_STAFF") {
    return "ATTENDEE";
  }
  return "GUEST";
}

function createWelcomeEntry(config: PersonaConfig): ChatEntry {
  return {
    id: "welcome",
    role: "assistant",
    content: config.greeting,
  };
}

function extractIdNumber(id: string): number {
  const match = /-(\d+)$/.exec(id);
  return match ? Number.parseInt(match[1], 10) : 0;
}

function makeNextId(existing: ChatEntry[], prefix: string): string {
  const existingIds = new Set(existing.map((m) => m.id));
  let nextNum =
    existing.reduce(
      (max, m) => Math.max(max, extractIdNumber(m.id)),
      existing.length
    ) + 1;
  let candidate = `${prefix}-${nextNum}`;
  while (existingIds.has(candidate)) {
    nextNum += 1;
    candidate = `${prefix}-${nextNum}`;
  }
  return candidate;
}

function sanitizeStoredMessages(
  entries: unknown[],
  welcome: ChatEntry
): ChatEntry[] {
  const seen = new Set<string>();
  const cleaned: ChatEntry[] = [];
  for (const raw of entries) {
    if (!raw || typeof raw !== "object") continue;
    const item = raw as Partial<ChatEntry>;
    if (
      typeof item.content !== "string" ||
      (item.role !== "user" && item.role !== "assistant")
    ) {
      continue;
    }
    const id =
      typeof item.id === "string" && item.id && !seen.has(item.id)
        ? item.id
        : makeNextId(cleaned, item.role === "user" ? "user" : "ai");
    seen.add(id);
    cleaned.push({
      id,
      role: item.role,
      content: item.content,
      suggestedEvents: Array.isArray(item.suggestedEvents)
        ? item.suggestedEvents
        : undefined,
      quickActions: Array.isArray(item.quickActions)
        ? item.quickActions
        : undefined,
    });
  }
  return cleaned.length > 0 ? cleaned : [welcome];
}

function readStoredMessages(
  storageKey: string,
  welcome: ChatEntry
): ChatEntry[] {
  if (typeof window === "undefined") return [welcome];
  try {
    const raw = window.sessionStorage.getItem(storageKey);
    if (!raw) return [welcome];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) return [welcome];
    return sanitizeStoredMessages(parsed, welcome);
  } catch {
    return [welcome];
  }
}

function MiniEventCard({ event }: { event: AiChatSuggestedEvent }) {
  const [imgFailed, setImgFailed] = useState(false);
  const { icon: Icon, color } = getCategoryStyle(event.categorySlug);
  const priceLabel =
    event.minPrice === null
      ? "View tiers"
      : event.minPrice <= 0
        ? "Free"
        : formatBdtPrice(event.minPrice);

  return (
    <Link
      href={ROUTES.EVENT_DETAIL(event.id)}
      className="group flex items-center gap-3 rounded-[12px] border border-(--es-border) bg-(--es-surface) p-2 transition hover:border-(--es-primary)/50 hover:shadow-[0_6px_18px_rgba(16,24,40,0.08)]"
    >
      <div
        className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-[8px]"
        style={{ backgroundColor: softTint(color) }}
      >
        {event.bannerUrl && !imgFailed ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={event.bannerUrl}
            alt={event.title}
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <Icon className="h-6 w-6" style={{ color }} strokeWidth={1.6} />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-semibold text-(--es-ink)">
          {event.title}
        </p>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-(--es-muted)">
          <span className="flex items-center gap-1">
            <Calendar className="h-3 w-3 shrink-0" aria-hidden="true" />
            {formatEventDate(event.startAt)}
          </span>
          {(event.city || event.venueName) && (
            <span className="flex min-w-0 items-center gap-1">
              <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span className="truncate">{event.city || event.venueName}</span>
            </span>
          )}
        </div>
        <div className="mt-1 flex items-center justify-between gap-2">
          <span className="truncate rounded bg-(--es-pill-bg) px-1.5 py-0.5 text-[10px] font-medium text-(--es-chip-text)">
            {event.categoryName}
          </span>
          <span className="flex shrink-0 items-center gap-0.5 text-[11px] font-semibold text-(--es-link)">
            {priceLabel}
            <ArrowRight
              className="h-3 w-3 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </span>
        </div>
      </div>
    </Link>
  );
}

function SmartChatbotPanel({
  persona,
  pathname,
}: {
  persona: PersonaKey;
  pathname: string;
}) {
  const config = PERSONA_CONFIGS[persona];
  const storageKey = `eventsphere-chat-${persona}`;
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ChatEntry[]>(() =>
    readStoredMessages(storageKey, createWelcomeEntry(config))
  );
  const listEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      window.sessionStorage.setItem(storageKey, JSON.stringify(messages));
    } catch {
      // Ignore sessionStorage quota issues
    }
  }, [messages, storageKey]);

  useEffect(() => {
    if (!open) return;
    listEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending, open]);

  useEffect(() => {
    if (!open) return;
    const id = window.setTimeout(() => inputRef.current?.focus(), 80);
    return () => window.clearTimeout(id);
  }, [open]);

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || sending) return;

    const history: AiChatHistoryItem[] = messages
      .filter((m) => m.id !== "welcome")
      .slice(-6)
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [
      ...prev,
      {
        id: makeNextId(prev, "user"),
        role: "user",
        content: trimmed,
      },
    ]);
    setInput("");
    setSending(true);

    try {
      const response = await aiService.chat({
        message: trimmed,
        history,
        currentPath: pathname,
      });

      setMessages((prev) => [
        ...prev,
        {
          id: makeNextId(prev, "ai"),
          role: "assistant",
          content: response.reply,
          suggestedEvents: response.suggestedEvents,
          quickActions: response.quickActions,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: makeNextId(prev, "err"),
          role: "assistant",
          content:
            "Sorry, I couldn't reach the EventSphere assistant right now. Please try again in a moment.",
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleClear = () => {
    const welcome = createWelcomeEntry(config);
    setMessages([welcome]);
    try {
      window.sessionStorage.removeItem(storageKey);
    } catch {
      // ignore
    }
  };

  const showStarterPrompts = messages.length <= 1 && !sending;

  return (
    <>
      {open && (
        <section
          aria-label="EventSphere AI Chatbot"
          className="fixed right-4 bottom-20 z-50 flex h-[min(580px,calc(100svh-112px))] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-[20px] border border-(--es-border) bg-(--es-surface) shadow-[0_24px_64px_rgba(0,0,0,0.28)] sm:right-5 sm:bottom-[88px] sm:w-[400px]"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 border-b border-(--es-border) bg-(--es-surface) px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-(--es-primary) text-white shadow-sm">
                <LogoMark className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="truncate text-sm font-bold text-(--es-ink)">
                    EventSphere AI
                  </p>
                  <span className="rounded-full bg-(--es-rose-soft) px-2 py-0.5 text-[10px] font-semibold text-(--es-primary)">
                    {config.badge}
                  </span>
                </div>
                <p className="truncate text-[11px] text-(--es-muted)">
                  Live event suggestions &amp; platform help
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={handleClear}
                aria-label="Clear chat"
                title="Clear chat"
                className="es-icon-btn h-8 w-8"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close chatbot"
                className="es-icon-btn h-8 w-8"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === "user" ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`max-w-[88%] whitespace-pre-line rounded-[14px] px-3.5 py-2.5 text-[13px] leading-[1.55] ${
                    msg.role === "user"
                      ? "rounded-br-[4px] bg-(--es-primary) text-white"
                      : "rounded-bl-[4px] border border-(--es-border) bg-(--es-surface-subtle) text-(--es-ink)"
                  }`}
                >
                  {msg.content}
                </div>

                {msg.role === "assistant" &&
                  msg.suggestedEvents &&
                  msg.suggestedEvents.length > 0 && (
                    <div className="mt-2 flex w-full max-w-[96%] flex-col gap-2">
                      {msg.suggestedEvents.map((ev) => (
                        <MiniEventCard key={ev.id} event={ev} />
                      ))}
                    </div>
                  )}

                {msg.role === "assistant" &&
                  msg.quickActions &&
                  msg.quickActions.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {msg.quickActions.map((action) => (
                        <Link
                          key={`${msg.id}-${action.href}`}
                          href={action.href}
                          className="inline-flex items-center gap-1 rounded-full border border-(--es-rose-border) bg-(--es-rose-soft)/60 px-2.5 py-1 text-[11px] font-semibold text-(--es-primary) transition hover:bg-(--es-rose-soft)"
                        >
                          {action.label}
                          <ArrowRight className="h-3 w-3" aria-hidden="true" />
                        </Link>
                      ))}
                    </div>
                  )}
              </div>
            ))}

            {sending && (
              <div className="flex items-start">
                <div
                  role="status"
                  aria-label="Assistant is typing"
                  className="flex items-center gap-1.5 rounded-[14px] rounded-bl-[4px] border border-(--es-border) bg-(--es-surface-subtle) px-4 py-3"
                >
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-(--es-muted)" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-(--es-muted) [animation-delay:120ms]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-(--es-muted) [animation-delay:240ms]" />
                </div>
              </div>
            )}

            <div ref={listEndRef} />
          </div>

          {/* Starter prompts */}
          {showStarterPrompts && (
            <div className="border-t border-(--es-border-divider) bg-(--es-surface-subtle)/70 px-3.5 py-2.5">
              <p className="mb-1.5 text-[11px] font-medium text-(--es-muted)">
                Try asking:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {config.starterPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendMessage(prompt)}
                    className="rounded-full border border-(--es-border-control) bg-(--es-surface) px-2.5 py-1 text-[11px] font-medium text-(--es-secondary) transition hover:border-(--es-primary)/50 hover:text-(--es-ink)"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Input */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-(--es-border) bg-(--es-surface) px-3 py-2.5"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={600}
              disabled={sending}
              placeholder="Ask about events, locations, tickets..."
              className="h-10 min-w-0 flex-1 rounded-[10px] border border-(--es-border-control) bg-(--es-surface-subtle) px-3 text-[13px] text-(--es-ink) outline-none placeholder:text-(--es-subtle) focus:border-(--es-primary) disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Send message"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-(--es-primary) text-white transition hover:bg-(--es-primary-hover) disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </section>
      )}

      {/* Floating launcher button */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={open ? "Close EventSphere AI chat" : "Open EventSphere AI chat"}
        aria-expanded={open}
        className="fixed right-5 bottom-5 z-50 inline-flex h-12 items-center gap-2 rounded-full bg-(--es-primary) px-4 text-sm font-semibold text-white shadow-[0_12px_32px_rgba(232,25,79,0.4)] transition hover:scale-[1.03] hover:bg-(--es-primary-hover) active:scale-[0.98]"
      >
        {open ? (
          <X className="h-5 w-5" aria-hidden="true" />
        ) : (
          <>
            <LogoMark className="h-5 w-5" />
            <span>Ask AI</span>
          </>
        )}
      </button>
    </>
  );
}

export function SmartChatbot() {
  const { user, isAuthenticated } = useAuth();
  const pathname = usePathname() || "/";

  const isHidden = HIDDEN_PATH_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (isHidden) return null;

  const persona = resolvePersona(isAuthenticated ? user?.role : undefined);
  return <SmartChatbotPanel key={persona} persona={persona} pathname={pathname} />;
}
