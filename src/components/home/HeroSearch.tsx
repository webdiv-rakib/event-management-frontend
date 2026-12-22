"use client";

import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent } from "react";
import { MapPin, Search } from "lucide-react";
import { ROUTES } from "@/config/navigation";

export function HeroSearch() {
  const router = useRouter();
  const uid = useId();
  const [keyword, setKeyword] = useState("");
  const [location, setLocation] = useState("");

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (keyword.trim()) params.set("search", keyword.trim());
    if (location.trim()) params.set("location", location.trim());
    const qs = params.toString();
    router.push(qs ? `${ROUTES.EVENTS}?${qs}` : ROUTES.EVENTS);
  };

  const inputClass =
    "h-11 w-full min-w-0 bg-transparent text-[15px] text-(--es-ink) outline-none placeholder:text-(--es-subtle)";

  return (
    <form
      onSubmit={handleSubmit}
      role="search"
      className="flex flex-col gap-2 rounded-[14px] border border-(--es-border-control) bg-(--es-surface) p-2 shadow-[0_8px_24px_rgba(16,24,40,0.06)] focus-within:border-(--es-primary) sm:flex-row sm:items-center"
    >
      <div className="flex flex-[2_1_0%] items-center gap-2 px-2.5 text-(--es-muted)">
        <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
        <label htmlFor={`${uid}-keyword`} className="sr-only">
          Keyword
        </label>
        <input
          id={`${uid}-keyword`}
          type="search"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="Event, artist or organizer"
          className={inputClass}
        />
      </div>
      <div className="flex flex-[1_1_0%] items-center gap-2 border-t border-(--es-border-header) px-2.5 pt-2 text-(--es-muted) sm:border-t-0 sm:border-l sm:pt-0">
        <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
        <label htmlFor={`${uid}-location`} className="sr-only">
          Location
        </label>
        <input
          id={`${uid}-location`}
          type="text"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="Location"
          className={inputClass}
        />
      </div>
      <button
        type="submit"
        className="es-btn es-btn-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--es-primary)"
      >
        Search
      </button>
    </form>
  );
}
