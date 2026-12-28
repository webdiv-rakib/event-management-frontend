"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Calendar, ChevronDown, MapPin, Radio } from "lucide-react";
import { EventImage, EventImageFallback } from "@/components/events/EventCard";
import { HeroSearch } from "@/components/home/HeroSearch";
import { Badge } from "@/components/ui/Badge";
import { ROUTES } from "@/config/navigation";
import { useFeaturedEvents } from "@/hooks/usePublicEvents";
import {
  formatBdtPrice,
  formatEventDate,
  toEventCardData,
} from "@/lib/event-format";
import type { EventCardData } from "@/types/public-event";

const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--es-primary)";

const HERO_FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

const HERO_VIDEO_ID = "YJyovhRbWZ8";
const HERO_VIDEO_POSTER_URL = `https://i.ytimg.com/vi/${HERO_VIDEO_ID}/maxresdefault.jpg`;
const HERO_VIDEO_EMBED_URL =
  `https://www.youtube.com/embed/${HERO_VIDEO_ID}` +
  `?autoplay=1&mute=1&loop=1&playlist=${HERO_VIDEO_ID}` +
  `&controls=0&rel=0&modestbranding=1&playsinline=1&iv_load_policy=3&disablekb=1&fs=0&enablejsapi=1`;

function FeaturedHeroCard({ event }: { event: EventCardData }) {
  const percentSold =
    event.sold !== null && event.total
      ? Math.min(Math.round((event.sold / event.total) * 100), 100)
      : null;

  return (
    <Link
      href={ROUTES.EVENT_DETAIL(event.id)}
      className={`es-card block w-full overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.4)] ${FOCUS}`}
    >
      <EventImage
        imageUrl={event.imageUrl}
        alt={`${event.title} banner`}
        categorySlug={event.categorySlug}
        className="h-[200px] w-full sm:h-[250px]"
        iconClassName="h-20 w-20"
        sizes="(min-width: 1024px) 560px, 100vw"
      />
      <div className="flex flex-col gap-2.5 p-5 sm:p-[22px]">
        <div className="flex gap-2">
          <span className="es-chip">Featured</span>
          <span className="es-chip">{event.categoryName}</span>
        </div>
        <h2 className="text-[22px] font-bold text-(--es-ink)">{event.title}</h2>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-(--es-muted)">
          <span className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            {formatEventDate(event.startAt)}
          </span>
          <span className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            {event.venueLabel}
          </span>
        </div>
        <div className="mt-1.5 flex items-center gap-3">
          <div className="min-w-0 flex-1">
            {percentSold !== null && event.sold !== null && event.total ? (
              <>
                <div
                  role="progressbar"
                  aria-label="Tickets sold"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={percentSold}
                  className="h-2 overflow-hidden rounded-full bg-(--es-track)"
                >
                  <div
                    className="h-full rounded-full bg-(--es-primary)"
                    style={{ width: `${percentSold}%` }}
                  />
                </div>
                <p className="mt-1.5 text-xs text-(--es-muted)">
                  {event.sold.toLocaleString("en-US")} of{" "}
                  {event.total.toLocaleString("en-US")} sold
                </p>
              </>
            ) : null}
          </div>
          <span className="es-btn es-btn-primary es-btn-sm shrink-0">
            {event.minPrice === null
              ? "Get tickets"
              : event.minPrice <= 0
                ? "Free"
                : `From ${formatBdtPrice(event.minPrice)}`}
          </span>
        </div>
      </div>
    </Link>
  );
}

/** Shown when there is no featured event, so the hero still looks complete. */
function HeroPlaceholderCard() {
  return (
    <div className="es-card w-full overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.4)]">
      <EventImageFallback
        categorySlug="concerts"
        className="h-[200px] w-full sm:h-[250px]"
        iconClassName="h-20 w-20"
      />
      <div className="flex flex-col gap-2 p-5 sm:p-[22px]">
        <h2 className="text-[22px] font-bold text-(--es-ink)">
          Your next event is coming soon
        </h2>
        <p className="text-sm leading-[1.6] text-(--es-muted)">
          Featured events will show up here. Explore what is on, or host your
          own.
        </p>
      </div>
    </div>
  );
}

function FeaturedHeroSkeleton() {
  return (
    <div
      className="es-card w-full animate-pulse overflow-hidden"
      aria-hidden="true"
    >
      <div className="h-[200px] bg-(--es-track) sm:h-[250px]" />
      <div className="flex flex-col gap-3 p-5">
        <div className="h-6 w-40 rounded-md bg-(--es-track)" />
        <div className="h-7 w-3/4 rounded bg-(--es-track)" />
        <div className="h-4 w-1/2 rounded bg-(--es-track)" />
        <div className="h-9 rounded bg-(--es-track)" />
      </div>
    </div>
  );
}

export function HeroSection() {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const revealTimerRef = useRef<number | null>(null);
  const hasPlayerEventRef = useRef(false);
  const [videoReady, setVideoReady] = useState(false);
  const { data, isLoading } = useFeaturedEvents();
  const featured = data?.[0] ? toEventCardData(data[0]) : null;

  const sendPlayerHandshake = useCallback(() => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    win.postMessage(
      JSON.stringify({ event: "listening", id: "hero-bg-video" }),
      "https://www.youtube.com"
    );
    win.postMessage(
      JSON.stringify({ event: "command", func: "mute", args: [] }),
      "https://www.youtube.com"
    );
    win.postMessage(
      JSON.stringify({ event: "command", func: "playVideo", args: [] }),
      "https://www.youtube.com"
    );
  }, []);

  useEffect(() => {
    const clearRevealTimer = () => {
      if (revealTimerRef.current !== null) {
        window.clearTimeout(revealTimerRef.current);
        revealTimerRef.current = null;
      }
    };

    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== "https://www.youtube.com") return;
      if (typeof event.data !== "string") return;

      let payload: {
        event?: string;
        info?: number | { playerState?: number };
      };
      try {
        payload = JSON.parse(event.data);
      } catch {
        return;
      }

      hasPlayerEventRef.current = true;

      let playerState: number | undefined;
      if (payload.event === "onStateChange" && typeof payload.info === "number") {
        playerState = payload.info;
      } else if (
        (payload.event === "infoDelivery" || payload.event === "initialDelivery") &&
        payload.info &&
        typeof payload.info === "object" &&
        typeof payload.info.playerState === "number"
      ) {
        playerState = payload.info.playerState;
      }

      if (playerState === 1) {
        // Wait briefly after PLAYING begins so YouTube's play/pause HUD finishes fading out
        clearRevealTimer();
        revealTimerRef.current = window.setTimeout(() => {
          setVideoReady(true);
        }, 350);
      } else if (playerState === 0 || playerState === 2) {
        // Hide briefly if paused/ended so no YouTube play/pause overlay ever shows
        clearRevealTimer();
        setVideoReady(false);
        if (playerState === 2) {
          sendPlayerHandshake();
        }
      }
    };

    window.addEventListener("message", handleMessage);

    let attempts = 0;
    const pollId = window.setInterval(() => {
      if (hasPlayerEventRef.current || attempts >= 8) {
        window.clearInterval(pollId);
        return;
      }
      attempts += 1;
      sendPlayerHandshake();
    }, 400);

    return () => {
      window.removeEventListener("message", handleMessage);
      window.clearInterval(pollId);
      clearRevealTimer();
    };
  }, [sendPlayerHandshake]);

  return (
    <section
      aria-labelledby="hero-heading"
      className="relative w-full overflow-hidden bg-[#0b0e15]"
    >
      {/* Instant HD poster shown before video starts playing */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url(${HERO_VIDEO_POSTER_URL})` }}
      />

      {/* Full-bleed 16:9 YouTube background video (scaled slightly to crop YouTube chrome) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 overflow-hidden select-none transition-opacity duration-700 ${
          videoReady ? "opacity-100" : "opacity-0"
        }`}
      >
        <div className="absolute top-1/2 left-1/2 h-[max(100%,56.25vw)] w-[max(100%,177.78vh)] -translate-x-1/2 -translate-y-1/2 scale-[1.18]">
          <iframe
            id="hero-bg-video"
            ref={iframeRef}
            src={HERO_VIDEO_EMBED_URL}
            onLoad={sendPlayerHandshake}
            title="EventSphere hero background video"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            tabIndex={-1}
            className="h-full w-full border-0"
          />
        </div>
      </div>

      {/* Balanced dark scrim overlays for crisp text contrast in both Light and Dark modes */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0b0e15]/60 via-[#0b0e15]/35 to-[#0b0e15]/20"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b0e15]/50 via-transparent to-transparent"
      />

      <div className="relative z-10 mx-auto flex min-h-[calc(100svh-73px)] w-full max-w-[1320px] flex-col px-4 pt-8 pb-6 sm:px-6 sm:pt-12 sm:pb-8 lg:px-10">
        <div className="flex flex-1 flex-col justify-center gap-10 lg:flex-row lg:items-center lg:justify-between lg:gap-12">
          <div className="flex flex-col gap-5 lg:flex-[1_1_0%] sm:gap-[22px]">
            <Badge
              variant="danger"
              className="self-start border border-white/15 bg-(--es-primary)/90 text-white shadow-sm backdrop-blur-sm"
            >
              <Radio className="h-3.5 w-3.5" aria-hidden="true" />
              Live ticket availability
            </Badge>
            <h1
              id="hero-heading"
              className="text-4xl leading-[1.08] font-bold tracking-[-0.03em] text-white drop-shadow-[0_2px_18px_rgba(0,0,0,0.4)] sm:text-[52px]"
            >
              Find events worth <br className="hidden sm:block" />
              showing up for.
            </h1>
            <p className="max-w-[520px] text-base leading-[1.6] text-white/85 sm:text-[17px]">
              Concerts, conferences, workshops and campus fests across Bangladesh.
              Pay with bKash or card, get a QR ticket in seconds, skip the queue at
              the gate.
            </p>
            <HeroSearch />
            <div className="flex flex-wrap gap-3">
              <Link
                href={ROUTES.EVENTS}
                className={`es-btn es-btn-primary ${HERO_FOCUS}`}
              >
                Explore Events
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href={ROUTES.ORGANIZER_CREATE_EVENT}
                className={`es-btn !border-white/30 !bg-white/10 !text-white backdrop-blur-sm hover:!bg-white/20 ${HERO_FOCUS}`}
              >
                Host an Event
              </Link>
            </div>
          </div>

          {isLoading ? (
            <div className="flex w-full lg:max-w-[560px] lg:flex-[1_1_0%]">
              <FeaturedHeroSkeleton />
            </div>
          ) : featured ? (
            <div className="flex w-full lg:max-w-[560px] lg:flex-[1_1_0%]">
              <FeaturedHeroCard event={featured} />
            </div>
          ) : (
            <div className="flex w-full lg:max-w-[560px] lg:flex-[1_1_0%]">
              <HeroPlaceholderCard />
            </div>
          )}
        </div>

        <div className="mt-6 flex justify-center pt-2">
          <a
            href="#featured-events"
            aria-label="Scroll to featured events"
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-white/80 transition hover:bg-white/10 hover:text-white ${HERO_FOCUS}`}
          >
            <span>Scroll to explore</span>
            <ChevronDown className="h-4 w-4 animate-bounce" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
