/**
 * Fictional demo content for Bangladesh-style events. No real people, brands or
 * images: events use the app's icon fallback (bannerUrl is null).
 * Dates are relative to today, so the demo never goes stale.
 */
import { DEFAULT_EVENT_CATEGORIES } from "@/services/event.service";
import type { ApiEvent, ApiTicketType } from "@/types/public-event";

const HOUR = 36e5;
const DAY = 24 * HOUR;
const DHAKA_OFFSET = 6 * HOUR;

/** Midnight today in Asia/Dhaka, as a UTC timestamp. */
function dhakaMidnight(): number {
  return Math.floor((Date.now() + DHAKA_OFFSET) / DAY) * DAY - DHAKA_OFFSET;
}
/** dayOffset days from today at `hour` o'clock Dhaka time. */
export function at(dayOffset: number, hour: number): number {
  return dhakaMidnight() + dayOffset * DAY + hour * HOUR;
}

const pad = (n: number) => String(n).padStart(12, "0");
export const eventId = (n: number) => `de000000-0000-4000-8000-${pad(n)}`;
const tierId = (n: number, i: number) => `de000000-0000-4000-9000-${pad(n * 10 + i)}`;

type TierSpec = [
  name: string,
  price: number,
  total: number,
  sold: number,
  opts?: { saleStart?: number; saleEnd?: number; max?: number },
];

interface Seed {
  n: number;
  title: string;
  cat: string;
  format?: "IN_PERSON" | "ONLINE" | "HYBRID";
  city: string;
  venue: string;
  org: string;
  short: string;
  day: number;
  hour: number;
  hours: number;
  featured?: boolean;
  tiers: TierSpec[];
  /** Overrides the start/end (ms) for an event that is on right now. */
  startMs?: number;
}

const SEEDS: Seed[] = [
  { n: 1, title: "Bangla Tech Leaders Conference", cat: "conferences", city: "Dhaka", venue: "Lakeview Convention Hall", org: "Northlight Events", short: "A full day of talks on software, startups and AI from engineers across the region.", day: 12, hour: 9, hours: 9, featured: true, tiers: [["Early Bird", 1200, 100, 100], ["General Admission", 1500, 400, 320], ["VIP Pass", 4000, 50, 41], ["Student (ID required)", 800, 150, 92]] },
  { n: 2, title: "Riverside Rock Night", cat: "concerts", city: "Dhaka", venue: "Riverside Open Stage", org: "Riverbend Collective", short: "Live rock and fusion bands under the open sky. Gates open at 5 PM.", day: 5, hour: 18, hours: 5, featured: true, tiers: [["Standard", 900, 600, 470], ["Front Row", 2500, 120, 96]] },
  { n: 3, title: "Winter Design Workshop", cat: "workshops", city: "Chattogram", venue: "Studio Nine Learning Space", org: "Sunrise Workshop Lab", short: "Hands-on UI and graphic design session. Bring a laptop; software is provided.", day: 9, hour: 10, hours: 6, tiers: [["Workshop Seat", 1200, 40, 12]] },
  { n: 4, title: "Campus Code Hackathon 2027", cat: "hackathons", city: "Dhaka", venue: "Innovation Hub, Level 4", org: "Greenfield Community Hub", short: "Build something useful in 24 hours. Teams of up to four. Food and mentors included.", day: 18, hour: 9, hours: 28, featured: true, tiers: [["Participant", 0, 300, 120, { max: 4 }]] },
  { n: 5, title: "Sylhet Tea Garden Festival", cat: "festivals", city: "Sylhet", venue: "Hillside Tea Estate Grounds", org: "Harbor Sports Club", short: "Music, local food and craft stalls among the tea gardens. Family friendly.", day: 25, hour: 11, hours: 9, featured: true, tiers: [["Day Pass", 600, 800, 350], ["Family Pack (4)", 2000, 150, 60]] },
  { n: 6, title: "Startup Founders Mixer", cat: "networking", city: "Dhaka", venue: "The Courtyard Cafe", org: "Northlight Events", short: "Meet founders, builders and early backers over an informal evening.", day: 3, hour: 18, hours: 3, tiers: [["Free Entry", 0, 80, 46]] },
  { n: 7, title: "Late Night Laughs", cat: "comedy", city: "Dhaka", venue: "Basement Comedy Room", org: "Riverbend Collective", short: "Six stand-up comedians, one stage. Strictly 18+.", day: 7, hour: 20, hours: 3, tiers: [["General", 700, 120, 110]] },
  { n: 8, title: "Dhaka Fun Run 5K", cat: "sports", city: "Dhaka", venue: "Central Park Track", org: "Harbor Sports Club", short: "A relaxed 5 km community run. Finisher medal for everyone.", day: 14, hour: 6, hours: 3, tiers: [["Runner", 200, 500, 180]] },
  { n: 9, title: "Online Data Science Bootcamp", cat: "workshops", format: "ONLINE", city: "Online", venue: "Live on video call", org: "Sunrise Workshop Lab", short: "Three live evening sessions covering Python, data cleaning and charts. Recordings included.", day: 6, hour: 19, hours: 3, tiers: [["Live Access", 2500, 200, 75]] },
  { n: 10, title: "Old Quarter Photo Walk", cat: "workshops", city: "Dhaka", venue: "Meeting point: Heritage Gate", org: "Greenfield Community Hub", short: "A guided morning walk for photographers of every level. Limited group size.", day: 2, hour: 7, hours: 4, tiers: [["Walker", 400, 40, 36]] },
  { n: 11, title: "Acoustic Evenings", cat: "concerts", city: "Khulna", venue: "Garden Terrace Hall", org: "Riverbend Collective", short: "Unplugged sets from local singer-songwriters.", day: 10, hour: 18, hours: 3, tiers: [["Entry", 500, 200, 64]] },
  { n: 12, title: "Women in Tech Networking Brunch", cat: "networking", city: "Dhaka", venue: "Sunroom Banquet", org: "Northlight Events", short: "Brunch, short talks and mentoring tables for women in tech.", day: 16, hour: 10, hours: 3, tiers: [["Brunch Seat", 900, 120, 58]] },
  { n: 13, title: "Open Source Weekend (Online)", cat: "hackathons", format: "ONLINE", city: "Online", venue: "Live on video call", org: "Greenfield Community Hub", short: "A friendly online weekend to contribute to open source projects together.", day: 20, hour: 10, hours: 30, tiers: [["Free Pass", 0, 500, 140]] },
  { n: 14, title: "Cox's Bazar Beach Carnival", cat: "festivals", city: "Cox's Bazar", venue: "Seaside Promenade", org: "Harbor Sports Club", short: "Beach games, live music and street food. Tickets go on sale soon.", day: 40, hour: 15, hours: 8, tiers: [["Carnival Pass", 1000, 1000, 0, { saleStart: 10 }]] },
  { n: 15, title: "Rajshahi Mango Festival", cat: "festivals", city: "Rajshahi", venue: "Orchard Fairground", org: "Sunrise Workshop Lab", short: "Taste more than forty local mango varieties and meet growers.", day: 30, hour: 10, hours: 8, tiers: [["Entry", 250, 500, 484]] },
  { n: 16, title: "Cricket Fan Fest", cat: "sports", city: "Chattogram", venue: "Harbor View Stadium Lawn", org: "Harbor Sports Club", short: "Big-screen match viewing, food and games for fans.", day: 11, hour: 14, hours: 7, tiers: [["Fan Pass", 300, 300, 300]] },
  { n: 17, title: "Product Management Masterclass", cat: "conferences", format: "HYBRID", city: "Dhaka", venue: "Lakeview Convention Hall", org: "Northlight Events", short: "Attend in person or follow along online. Case studies from product teams.", day: 22, hour: 10, hours: 7, tiers: [["In Person", 3000, 100, 41], ["Online", 1200, 300, 88]] },
  { n: 18, title: "Open Mic Night", cat: "comedy", city: "Dhaka", venue: "The Courtyard Cafe", org: "Riverbend Collective", short: "Sign up on the night and try your five minutes on stage. Audience entry is free.", day: 4, hour: 19, hours: 3, tiers: [["Audience", 0, 60, 22]] },
  { n: 19, title: "UX Research Workshop", cat: "workshops", city: "Dhaka", venue: "Studio Nine Learning Space", org: "Sunrise Workshop Lab", short: "Learn to plan interviews and usability tests. Early bird sales have closed.", day: 28, hour: 10, hours: 6, tiers: [["Early Bird", 1400, 30, 18, { saleEnd: -1 }], ["Regular", 1800, 50, 9]] },
  { n: 20, title: "Indie Music Showcase", cat: "concerts", city: "Chattogram", venue: "Harbor View Hall", org: "Riverbend Collective", short: "Eight indie acts across one evening. Tickets are going quickly.", day: 35, hour: 17, hours: 6, tiers: [["General", 800, 400, 310]] },
  { n: 21, title: "Chess Open Tournament", cat: "sports", city: "Dhaka", venue: "Community Sports Hall", org: "Harbor Sports Club", short: "Rapid chess for all ratings, in four age groups.", day: 8, hour: 9, hours: 8, tiers: [["Player", 150, 128, 61]] },
  { n: 22, title: "Winter Coding Fest", cat: "hackathons", city: "Dhaka", venue: "Innovation Hub, Level 4", org: "Greenfield Community Hub", short: "A day of coding challenges and demos. Completed.", day: -12, hour: 9, hours: 9, tiers: [["Participant", 530, 250, 238]] },
  { n: 23, title: "Folk Music Evening", cat: "concerts", city: "Sylhet", venue: "Hillside Cultural Hall", org: "Riverbend Collective", short: "An evening of traditional folk songs. Completed.", day: -30, hour: 18, hours: 3, tiers: [["Seat", 400, 300, 276]] },
  { n: 24, title: "Entrepreneurship Summit", cat: "conferences", city: "Dhaka", venue: "Lakeview Convention Hall", org: "Northlight Events", short: "Talks and panels with founders. Completed.", day: -60, hour: 9, hours: 8, tiers: [["Delegate", 1800, 350, 322]] },
  { n: 25, title: "Photography Expo", cat: "festivals", city: "Dhaka", venue: "Gallery Row Exhibition Hall", org: "Greenfield Community Hub", short: "Three days of exhibitions and talks. Completed.", day: -20, hour: 10, hours: 8, tiers: [["Day Ticket", 300, 600, 410]] },
  { n: 26, title: "Live Coding Marathon", cat: "hackathons", city: "Dhaka", venue: "Innovation Hub, Level 2", org: "Greenfield Community Hub", short: "On right now: a one-day live coding marathon.", day: 0, hour: 9, hours: 8, tiers: [["Participant", 400, 100, 71]], startMs: -2 * HOUR },
];

const iso = (ms: number) => new Date(ms).toISOString();

function buildEvent(s: Seed): ApiEvent {
  const startMs = s.startMs !== undefined ? Date.now() + s.startMs : at(s.day, s.hour);
  const endMs = s.startMs !== undefined ? Date.now() + 6 * HOUR : startMs + s.hours * HOUR;
  const category = DEFAULT_EVENT_CATEGORIES.find((c) => c.slug === s.cat) ?? DEFAULT_EVENT_CATEGORIES[0];
  const ticketTypes: ApiTicketType[] = s.tiers.map(([name, price, total, sold, opts], i) => ({
    id: tierId(s.n, i + 1),
    name,
    // Mixed on purpose: the API may send numbers or strings, and the normalizer must cope.
    price: i % 2 === 0 ? price : price.toFixed(2),
    totalQuantity: total,
    soldQuantity: sold,
    reservedQuantity: 0,
    saleStartsAt: opts?.saleStart !== undefined ? iso(at(opts.saleStart, 9)) : iso(at(-30, 9)),
    saleEndsAt: opts?.saleEnd !== undefined ? iso(at(opts.saleEnd, 23)) : iso(startMs),
    minPerBooking: 1,
    maxPerBooking: opts?.max ?? 10,
    status: "ACTIVE",
  }));
  return {
    id: eventId(s.n),
    categoryId: category.id,
    category,
    title: s.title,
    slug: s.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
    shortDescription: s.short,
    description: `${s.short}\n\nThis is demo content for previewing EventSphere. Dates are relative to today and nothing here is a real event.`,
    bannerUrl: null,
    format: s.format ?? "IN_PERSON",
    visibility: "PUBLIC",
    venueName: s.format === "ONLINE" ? null : s.venue,
    address: s.format === "ONLINE" ? null : `${s.venue}, ${s.city}`,
    city: s.format === "ONLINE" ? null : s.city,
    country: "Bangladesh",
    onlineUrl: s.format === "ONLINE" || s.format === "HYBRID" ? "https://demo.invalid/join" : null,
    startAt: iso(startMs),
    endAt: iso(endMs),
    timezone: "Asia/Dhaka",
    status: "PUBLISHED",
    capacity: s.tiers.reduce((sum, t) => sum + t[2], 0),
    ticketTypes,
    organization: { name: s.org },
    // Feature flag is carried on a non-typed field the demo API reads, then removes.
    ...(s.featured ? { featured: true } : {}),
  } as ApiEvent;
}

export interface DemoEventRow {
  event: ApiEvent;
  featured: boolean;
}

export function buildEvents(): DemoEventRow[] {
  return SEEDS.map((s) => ({ event: buildEvent(s), featured: Boolean(s.featured) }));
}

const REVIEWERS = ["Anika R.", "Tanvir H.", "Sabrina K.", "Imran S.", "Maliha T.", "Rafi A.", "Nabila J.", "Sohan D.", "Farzana L.", "Arif M.", "Tasnim B.", "Zubair N."];
const COMMENTS = [
  "Well organised from check-in to the last session. Would come again.",
  "Great speakers and a friendly crowd. The venue was easy to find.",
  "Good value for the ticket. Food queues were a little long.",
  "The schedule ran on time and the QR entry was quick.",
  "Loved the atmosphere. Sound could have been better in the back rows.",
  "Solid event overall. Hoping for longer breaks next time.",
  "Very welcoming for first-timers. Learned a lot.",
  "Nice mix of sessions. A few more seats would help.",
];
const RATINGS = [5, 5, 4, 5, 4, 3, 5, 4, 5, 4, 2, 5];

export interface SeedReview {
  id: string;
  eventId: string;
  rating: number;
  comment: string;
  authorName: string;
  createdAt: string;
  isMine?: boolean;
}

/** Reviews exist only for events that have ended. */
export function buildReviews(): SeedReview[] {
  const out: SeedReview[] = [];
  const counts: Record<number, number> = { 22: 11, 23: 8, 24: 12, 25: 6 };
  const endDay: Record<number, number> = { 22: -12, 23: -30, 24: -60, 25: -20 };
  for (const [n, count] of Object.entries(counts)) {
    const num = Number(n);
    for (let i = 0; i < count; i += 1) {
      out.push({
        id: `demo-rv-${num}-${i + 1}`,
        eventId: eventId(num),
        rating: RATINGS[(i + num) % RATINGS.length],
        comment: COMMENTS[(i * 3 + num) % COMMENTS.length],
        authorName: REVIEWERS[(i + num) % REVIEWERS.length],
        createdAt: iso(at(endDay[num] + 1 + (i % 4), 12)),
        // The demo user has already reviewed the Entrepreneurship Summit.
        ...(num === 24 && i === 0 ? { isMine: true, authorName: "You" } : {}),
      });
    }
  }
  return out;
}

export { SEEDS };
