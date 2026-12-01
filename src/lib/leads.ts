// ═══════════════════════════════════════════════════════════════
// AXIO OS — Free local-business lead discovery (server-only)
// Uses OpenStreetMap: Nominatim (geocode) + Overpass (business search).
// 100% free, no API key, no billing. Replaces Google Places.
// ═══════════════════════════════════════════════════════════════

const UA = "AXIO-OS/1.0 (autonomous business OS; local lead discovery)";
const NOMINATIM = "https://nominatim.openstreetmap.org/search";
const OVERPASS = "https://overpass-api.de/api/interpreter";

export interface Lead {
  name: string;
  category: string;
  address: string;
  website?: string;
  hasWebsite: boolean;
  phone?: string;
  email?: string;
  instagram?: string;
  facebook?: string;
  lat: number;
  lng: number;
  score: number;
  mapUrl: string;
}

// Niche keyword → OpenStreetMap tag filters.
const CATEGORY_TAGS: Record<string, string[]> = {
  dentist: ["amenity=dentist", "healthcare=dentist"],
  "med spa": ["shop=beauty", "leisure=spa", "amenity=clinic"],
  "medical spa": ["shop=beauty", "leisure=spa"],
  spa: ["leisure=spa", "shop=massage", "shop=beauty"],
  salon: ["shop=hairdresser", "shop=beauty"],
  "hair salon": ["shop=hairdresser"],
  barber: ["shop=hairdresser"],
  restaurant: ["amenity=restaurant"],
  cafe: ["amenity=cafe"],
  coffee: ["amenity=cafe"],
  bar: ["amenity=bar", "amenity=pub"],
  gym: ["leisure=fitness_centre", "leisure=sports_centre"],
  fitness: ["leisure=fitness_centre"],
  doctor: ["amenity=doctors", "healthcare=doctor"],
  clinic: ["amenity=clinic", "healthcare=clinic"],
  chiropractor: ["healthcare=chiropractor"],
  optician: ["shop=optician"],
  pharmacy: ["amenity=pharmacy"],
  veterinary: ["amenity=veterinary"],
  vet: ["amenity=veterinary"],
  lawyer: ["office=lawyer"],
  attorney: ["office=lawyer"],
  accountant: ["office=accountant"],
  insurance: ["office=insurance"],
  "real estate": ["office=estate_agent"],
  realtor: ["office=estate_agent"],
  "car dealer": ["shop=car"],
  dealership: ["shop=car"],
  "car repair": ["shop=car_repair"],
  "auto repair": ["shop=car_repair"],
  plumber: ["craft=plumber"],
  electrician: ["craft=electrician"],
  contractor: ["craft=builder", "office=construction_company"],
  roofer: ["craft=roofer"],
  hotel: ["tourism=hotel"],
  florist: ["shop=florist"],
  bakery: ["shop=bakery"],
  jewelry: ["shop=jewelry"],
  tattoo: ["shop=tattoo"],
  nails: ["shop=beauty"],
  "nail salon": ["shop=beauty"],
};

function matchCategory(query: string): string[] | null {
  const q = query.toLowerCase().trim();
  // longest matching key wins (so "med spa" beats "spa")
  const keys = Object.keys(CATEGORY_TAGS).sort((a, b) => b.length - a.length);
  for (const k of keys) {
    if (q.includes(k)) return CATEGORY_TAGS[k];
  }
  return null;
}

async function geocode(location: string): Promise<{ bbox: string } | null> {
  const url = `${NOMINATIM}?q=${encodeURIComponent(location)}&format=json&limit=1`;
  const res = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(15000) });
  if (!res.ok) return null;
  const data = (await res.json()) as { boundingbox?: [string, string, string, string] }[];
  const bb = data[0]?.boundingbox;
  if (!bb) return null;
  // Nominatim bbox = [south, north, west, east]; Overpass wants (south,west,north,east)
  const [south, north, west, east] = bb;
  return { bbox: `${south},${west},${north},${east}` };
}

function esc(s: string): string {
  return s.replace(/["\\]/g, "\\$&");
}

function buildOverpass(query: string, bbox: string, limit: number): string {
  const tags = matchCategory(query);
  if (tags) {
    const body = tags
      .map((t) => {
        const [k, v] = t.split("=");
        return `nwr["${k}"="${v}"](${bbox});`;
      })
      .join("");
    return `[out:json][timeout:25];(${body});out center tags ${limit * 2};`;
  }
  // fallback: name search among business-tagged places
  return `[out:json][timeout:25];nwr["name"~"${esc(query)}",i](${bbox});out center tags ${limit * 2};`;
}

interface OverpassEl {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

function igUrl(v?: string): string | undefined {
  if (!v) return undefined;
  if (v.startsWith("http")) return v;
  return `https://instagram.com/${v.replace(/^@/, "")}`;
}
function fbUrl(v?: string): string | undefined {
  if (!v) return undefined;
  if (v.startsWith("http")) return v;
  return `https://facebook.com/${v.replace(/^@/, "")}`;
}

function toLead(el: OverpassEl): Lead | null {
  const t = el.tags || {};
  const name = t.name;
  if (!name) return null;
  const lat = el.lat ?? el.center?.lat ?? 0;
  const lng = el.lon ?? el.center?.lon ?? 0;
  const address = [t["addr:housenumber"], t["addr:street"], t["addr:city"], t["addr:state"], t["addr:postcode"]]
    .filter(Boolean)
    .join(" ");
  const website = t.website || t["contact:website"];
  const phone = t.phone || t["contact:phone"] || t["phone:mobile"];
  const email = t.email || t["contact:email"];
  const instagram = igUrl(t["contact:instagram"] || t["instagram"]);
  const facebook = fbUrl(t["contact:facebook"] || t["facebook"]);
  const category =
    t.amenity || t.shop || t.office || t.craft || t.healthcare || t.leisure || t.tourism || "business";

  return {
    name,
    category: category.replace(/_/g, " "),
    address,
    website,
    hasWebsite: Boolean(website),
    phone,
    email,
    instagram,
    facebook,
    lat,
    lng,
    score: 0, // assigned by scoreLead() once the search mode is known
    mapUrl: `https://www.openstreetmap.org/${el.type}/${el.id}`,
  };
}

/**
 * Score a lead 0-100. In "no-website" mode the ICP is a local business that
 * needs a landing page, so reachability (phone / socials) is what matters.
 */
function scoreLead(l: Lead, noWebsite: boolean): number {
  let s = 30;
  if (noWebsite) {
    if (l.phone) s += 38;
    if (l.instagram || l.facebook) s += 27;
    if (l.address) s += 12;
  } else {
    if (l.website) s += 28;
    if (l.phone) s += 22;
    if (l.email) s += 10;
    if (l.address) s += 5;
  }
  return Math.min(100, s);
}

export async function findLocalBusinesses(opts: {
  query: string;
  location: string;
  limit?: number;
  /** Only return businesses WITHOUT a website (prospects who need a landing page). */
  noWebsite?: boolean;
}): Promise<{ leads: Lead[]; source: string; location: string; noWebsite: boolean; scanned: number }> {
  const limit = Math.min(opts.limit ?? 25, 60);
  const noWebsite = Boolean(opts.noWebsite);
  const geo = await geocode(opts.location);
  if (!geo) throw new Error(`Could not locate "${opts.location}". Try "City, State".`);

  // Pull a wider net when filtering to no-website businesses.
  const fetchLimit = noWebsite ? limit * 3 : limit;
  const body = buildOverpass(opts.query, geo.bbox, fetchLimit);
  const res = await fetch(OVERPASS, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", "User-Agent": UA },
    body: `data=${encodeURIComponent(body)}`,
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) throw new Error(`Overpass error ${res.status}. The free service may be busy, try again.`);
  const data = (await res.json()) as { elements?: OverpassEl[] };

  const all = (data.elements || [])
    .map(toLead)
    .filter((l): l is Lead => l !== null)
    .filter((l, i, arr) => arr.findIndex((x) => x.name === l.name) === i);

  const leads = all
    .filter((l) => (noWebsite ? !l.hasWebsite : true))
    .map((l) => ({ ...l, score: scoreLead(l, noWebsite) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  return { leads, source: "OpenStreetMap", location: opts.location, noWebsite, scanned: all.length };
}
