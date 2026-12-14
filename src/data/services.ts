/**
 * SERVICE CATALOG — the backbone of the site.
 * ----------------------------------------------------------------------------
 * Each service auto-generates:
 *   • a card on the homepage + /services
 *   • a dedicated SEO landing page at /services/[slug]
 *   • a navigation dropdown item
 *   • Service schema.org markup
 *
 * To add a service: copy a block, change the fields, done.
 * `image` is OPTIONAL — when omitted, a branded placeholder renders so the
 * layout never looks broken. Drop a real photo in /public/images/services/
 * and set `image: "/images/services/your-file.jpg"`.
 *
 * NOTE: the current `image` values are TEMPORARY, license-free Unsplash stock
 * (Unsplash License — free for commercial use) used as illustrative hero
 * imagery. Replace them with real Rally project photos when available.
 */

export type ServiceCategory = "lighting" | "cleaning";
export type ServiceIcon =
  | "lighting"
  | "snowflake"
  | "house"
  | "roof"
  | "droplet"
  | "concrete"
  | "gutter"
  | "shield"
  | "building";

export type Service = {
  slug: string;
  name: string;
  shortName: string;
  category: ServiceCategory;
  icon: ServiceIcon;
  /** ~6 word benefit hook for cards */
  tagline: string;
  /** card body — one tight sentence */
  summary: string;
  /** H1 on the service page */
  heroHeadline: string;
  /** subhead on the service page */
  heroSub: string;
  /** the pain we remove */
  problem: string;
  /** the outcome they buy */
  outcome: string;
  /** 2–3 sentence body */
  description: string;
  benefits: string[];
  /** "Great for…" qualifiers */
  bestFor: string[];
  priceNote: string;
  image?: string;
  /** Optional square/portrait photo for the homepage service tile. Falls back
   *  to `image`. Use when `image` is a wide before|after composite that would
   *  crop badly in a tile (set this to a clean single "after" shot). */
  tileImage?: string;
  /** SEO */
  metaTitle: string;
  metaDescription: string;
  keywords: string[];
  featured?: boolean;
};

export const services: Service[] = [
  {
    slug: "permanent-lighting",
    image: "/images/lighting/permanent-warm-white.jpg",
    name: "Permanent Exterior Lighting",
    shortName: "Permanent Lighting",
    category: "lighting",
    icon: "lighting",
    tagline: "Year-round curb appeal, one tap on your phone",
    summary:
      "App-controlled LEDs that vanish by day and light up your home any color at night.",
    heroHeadline: "Permanent Exterior Lighting That Makes Your Home the Best on the Block",
    heroSub:
      "Architectural-grade, app-controlled LEDs installed clean and tucked away. Holiday colors, game-day pride, soft evening accents — never climb a ladder again.",
    problem:
      "Hanging lights every December is dangerous, time-consuming, and the magic only lasts a few weeks.",
    outcome:
      "A home that looks intentional and impressive 365 nights a year — set any color or scene from your phone in seconds.",
    description:
      "Our permanent lighting tracks are color-matched to your trim and mounted discreetly under the eaves, so they vanish during the day. At night, choose warm white accent lighting, holiday themes, or millions of colors and patterns. From design to finished outdoor lighting installation, our crew handles everything — most homes are done in a day, weatherproof and built to last.",
    benefits: [
      "Invisible by day, stunning by night",
      "Millions of colors + preset holiday scenes",
      "Full control from a simple phone app",
      "No more ladders, tangled cords, or storage",
      "Commercial-grade, weather-sealed LEDs",
      "Boosts curb appeal & resale impression",
    ],
    bestFor: [
      "Homeowners who decorate every holiday",
      "New builds & recently remodeled exteriors",
      "Anyone who wants effortless, year-round curb appeal",
    ],
    priceNote: "Most residential installs are quoted per linear foot. Free on-site measurement.",
    metaTitle: "Permanent Outdoor Lighting Installation — Wheeling, WV | 4.9★",
    metaDescription:
      "Premium app-controlled permanent exterior lighting installed in the Ohio Valley & Wheeling, WV. Year-round curb appeal, holiday colors, no ladders. 4.9★-rated — free estimates.",
    keywords: [
      "permanent outdoor lighting Wheeling WV",
      "permanent Christmas lights Ohio Valley",
      "permanent exterior lighting installation",
      "architectural LED lighting",
      "lighting installation Wheeling WV",
      "outdoor lighting installation",
      "wheeling outdoor lighting",
    ],
    featured: true,
  },
  {
    slug: "holiday-lighting",
    image: "/images/lighting/christmas-warm-white.jpg",
    name: "Christmas & Holiday Lighting",
    // shortName is deliberately "Christmas Lights" — it drives the combo-page
    // H1s ("Christmas Lights in Wheeling, WV") and that's the exact phrase with
    // measured volume (~500/mo), vs. "holiday lighting" which nobody types.
    shortName: "Christmas Lights",
    category: "lighting",
    icon: "snowflake",
    tagline: "Professional Christmas lights, zero hassle",
    summary:
      "We design, hang, maintain, and take down your holiday lights. You just enjoy them.",
    heroHeadline: "Stress-Free Christmas Lighting, Professionally Installed",
    heroSub:
      "Custom-designed holiday displays with premium commercial bulbs. We hang it, maintain it all season, and take it down — you never touch a ladder.",
    problem:
      "DIY Christmas lights mean freezing weekends, blown fuses, broken bulbs, and a tangled mess to store.",
    outcome:
      "A magazine-worthy holiday display that turns on flawlessly every night — installed and removed for you.",
    description:
      "Rally handles your entire holiday lighting season end-to-end: custom design, premium commercial-grade bulbs, professional installation, in-season maintenance, takedown, and storage. Rooflines, trees, wreaths, walkways — we make your property the one the neighborhood drives by to see.",
    benefits: [
      "Custom design for your home & taste",
      "Premium commercial-grade bulbs (we provide)",
      "In-season maintenance included",
      "Professional takedown & storage",
      "Fully insured — no risk to you or your roof",
      "Reserve early; prime dates book fast",
    ],
    bestFor: [
      "Busy families who want the magic without the labor",
      "Homeowners with steep or tall rooflines",
      "Anyone tired of storing tangled lights",
    ],
    priceNote:
      "Full-season packages start at $750 — design, install, maintenance, takedown & storage included. Book early for best dates.",
    metaTitle: "Christmas Light Installation — Wheeling, WV | 4.9★ · Book Early",
    metaDescription:
      "Professional Christmas light installation in Wheeling, WV and the Ohio Valley. Design, install, maintenance, takedown & storage. 4.9★-rated — book early, free estimate.",
    keywords: [
      "Christmas light installation Wheeling WV",
      "holiday lighting Ohio Valley",
      "professional Christmas lights near me",
      "holiday light installers",
    ],
    featured: true,
  },
  {
    // Secondary lighting service added with the 2026 lighting repositioning.
    // Copy is intentionally general — no pricing, fixture specs, or warranty
    // claims. Photo: real Rally home with landscape uplighting (also shows the
    // roofline install). Replace with a dedicated landscape shot when available.
    slug: "landscape-lighting",
    image: "/images/lighting/christmas-gingerbread.jpg",
    name: "Landscape Lighting",
    shortName: "Landscape Lighting",
    category: "lighting",
    icon: "lighting",
    tagline: "Beyond the roofline",
    summary:
      "Trees, walkways, patios, and architecture — the same design eye, brought down to ground level.",
    heroHeadline: "Landscape Lighting Designed Around the Way You Use Your Property",
    heroSub:
      "Uplit trees, lit walkways, and patios you can actually use after dark — designed and installed by the same Rally team that handles your roofline.",
    problem:
      "Roofline lighting looks great, but the rest of the property disappears at night — dark walkways, unlit trees, and a patio nobody uses after sunset.",
    outcome:
      "A property that feels finished after dark: safe walkways, trees with presence, and outdoor spaces that invite you outside.",
    description:
      "Rally extends professional lighting design beyond the roofline. We look at how you arrive, walk, and gather on the property, then place fixtures to light the trees, architecture, paths, and entertaining spaces that matter — without the runway look. Landscape lighting pairs naturally with permanent roofline lighting and is often added as a second phase.",
    benefits: [
      "Designed for how you use the property, not a fixture count",
      "Trees, architecture, walkways, patios, and entertaining spaces",
      "Pairs with Rally permanent lighting for a complete look",
      "Professional installation with respect for your landscaping",
      "Rally support after the install",
    ],
    bestFor: [
      "Homes with mature trees or stonework worth showing off",
      "Walkways and steps that are dark after sunset",
      "Patios and outdoor spaces you want to use at night",
    ],
    priceNote:
      "Every landscape design is quoted per project after a design visit. Free, no-pressure estimate.",
    metaTitle: "Landscape Lighting Design & Installation — Wheeling, WV & the Ohio Valley",
    metaDescription:
      "Professional landscape lighting for trees, walkways, patios, and architecture across Wheeling, WV and the Ohio Valley. Designed and installed by Rally Exterior Solutions. Free estimates.",
    keywords: [
      "landscape lighting Wheeling WV",
      "outdoor landscape lighting Ohio Valley",
      "tree uplighting installation",
      "pathway lighting installation",
      "patio lighting Wheeling WV",
    ],
  },
  {
    slug: "pressure-washing",
    image: "/images/team/rally-driveway.png",
    name: "Pressure & Power Washing",
    shortName: "Pressure Washing",
    category: "cleaning",
    icon: "droplet",
    tagline: "Power washing, done the right way for every surface",
    summary:
      "Pressure washing for concrete and hard surfaces — plus safe soft washing for siding and roofs.",
    heroHeadline: "Pressure Washing & Power Washing in the Ohio Valley",
    heroSub:
      "From driveways and patios to siding and roofs, Rally power washes every exterior surface — strong pressure where it's safe, and gentle soft washing where high pressure would cause damage.",
    problem:
      "Most people search for “pressure washing,” but blasting siding or a roof with high pressure can crack, gouge, and force water where it doesn't belong.",
    outcome:
      "Every surface cleaned the correct way — high pressure where it helps, low-pressure soft washing where it protects — for a spotless property with zero damage.",
    description:
      "“Pressure washing” and “power washing” are what most people call exterior cleaning, and Rally does it all. We use strong, surface-safe pressure on concrete, driveways, sidewalks, and patios, and the industry-preferred soft wash method on delicate surfaces like vinyl siding, stucco, and shingles. One local, insured team for your whole exterior — the right approach for every surface.",
    benefits: [
      "Driveways, sidewalks, patios & pool decks",
      "House siding, brick & stucco",
      "Roofs, decks, fences & gutters",
      "Right pressure for every surface — no damage",
      "Eco-conscious detergents that clean at the root",
      "One insured team for the whole property",
    ],
    bestFor: [
      "Dirty, stained, or algae-covered concrete",
      "Whole-home exterior refreshes",
      "Pre-sale or pre-event clean-ups",
    ],
    priceNote: "Priced by surface & square footage. Free, same-day quotes.",
    metaTitle: "Pressure Washing Wheeling WV & Ohio Valley | 4.9★ Free Quotes",
    metaDescription:
      "Professional pressure washing & power washing in the Ohio Valley & Wheeling, WV — driveways, concrete, siding, roofs & more. 4.9★-rated local crew. Free same-day quotes.",
    keywords: [
      "pressure washing Wheeling WV",
      "power washing Ohio Valley",
      "pressure washing near me",
      "power washing near me",
      "pressure washing company",
      "power washing services",
      "driveway power washing",
      "pressure washing in my area",
    ],
    featured: true,
  },
  {
    slug: "house-washing",
    image: "/images/services/hero-house-washing.jpg",
    tileImage: "/images/services/tile-house-washing.jpg",
    name: "House Washing",
    shortName: "House Washing",
    category: "cleaning",
    icon: "house",
    tagline: "Strip away years of grime — safely",
    summary:
      "Gentle soft washing that strips mildew, dirt, and grime from your siding — safely.",
    heroHeadline: "House Washing That Makes Your Home Look New Again",
    heroSub:
      "A low-pressure soft wash safely removes mildew, algae, dirt, and cobwebs from your siding — restoring the color you forgot you had.",
    problem:
      "Green and black streaks, faded siding, and cobwebbed eaves make even a nice home look tired and neglected.",
    outcome:
      "Bright, clean siding and crisp curb appeal — without the risk of cracked siding or forced-in water from pressure washing.",
    description:
      "We use the industry-preferred soft wash method: specialized, eco-conscious solutions that kill mildew and algae at the root, followed by a gentle rinse. Safe for vinyl, brick, stucco, wood, Hardie board, and painted surfaces — and the results last far longer than pressure washing alone.",
    benefits: [
      "Kills mold, mildew & algae at the root",
      "Low-pressure — safe for every siding type",
      "Removes cobwebs, dirt, dust & oxidation",
      "Results last months longer than pressure washing",
      "Eco-conscious, plant-safe detergents",
      "Instant, dramatic curb appeal boost",
    ],
    bestFor: [
      "Homes with green/black streaks or mildew",
      "Pre-sale or pre-photography clean-ups",
      "Annual exterior maintenance",
    ],
    priceNote: "Priced by home size & condition. Most single-family homes quoted on the spot.",
    metaTitle: "House Washing Wheeling WV | Soft Wash Siding Cleaning · 4.9★",
    metaDescription:
      "Professional soft-wash house washing in the Ohio Valley & Wheeling, WV. Safely remove mildew, algae & dirt from siding. 4.9★-rated — free same-day quotes.",
    keywords: [
      "house washing Wheeling WV",
      "soft wash house cleaning Ohio Valley",
      "siding cleaning near me",
      "exterior house cleaning",
    ],
    featured: true,
  },
  {
    slug: "roof-washing",
    image: "/images/services/hero-roof-washing.jpg",
    tileImage: "/images/services/tile-roof-washing.jpg",
    name: "Roof Washing",
    shortName: "Roof Washing",
    category: "cleaning",
    icon: "roof",
    tagline: "Erase black streaks, protect your roof",
    summary:
      "Soft-wash cleaning that erases black streaks and moss, and adds years to your roof.",
    heroHeadline: "Roof Washing That Removes Black Streaks for Good",
    heroSub:
      "Those black streaks are living algae eating your shingles. Our no-pressure soft wash kills it at the source and restores your roof's appearance.",
    problem:
      "Black streaks, moss, and lichen aren't just ugly — they shorten the life of your roof and can void some warranties.",
    outcome:
      "A clean, uniform roof that adds years of life and instantly lifts the look of your entire home.",
    description:
      "Roof algae (Gloeocapsa magma) feeds on shingle limestone and spreads year after year. We apply a manufacturer-approved soft wash treatment that eliminates algae, moss, and lichen at the root — no high pressure, no broken shingles, no walking damage. Searching for Rally roofing? That's us — we're the roofing care side of the trade: instead of selling you a replacement, we clean and protect the roof you have so it looks new and lasts years longer.",
    benefits: [
      "Eliminates black streaks, moss & lichen",
      "No-pressure — protects shingle granules",
      "Extends the usable life of your roof",
      "Manufacturer-approved soft wash method",
      "Safe for asphalt, metal & flat roofs",
      "Fully insured, trained technicians",
    ],
    bestFor: [
      "Roofs with black streaking or moss",
      "Homeowners avoiding premature roof replacement",
      "Shaded or north-facing roofs",
    ],
    priceNote: "Quoted by roof size, pitch & condition after a free assessment.",
    metaTitle: "Roof Washing Wheeling WV | Black Streak Removal · 4.9★",
    metaDescription:
      "Soft-wash roof cleaning in the Ohio Valley & Wheeling, WV. Safely remove black algae streaks, moss & lichen and extend roof life. No pressure. Free estimate.",
    keywords: [
      "roof cleaning Wheeling WV",
      "black streak removal Ohio Valley",
      "soft wash roof washing",
      "roof moss removal near me",
      "rally roofing",
      "roofing cleaning Wheeling WV",
    ],
  },
  {
    slug: "gutter-cleaning",
    image: "/images/services/hero-gutter-cleaning.jpg",
    tileImage: "/images/services/tile-gutter-cleaning.jpg",
    name: "Gutter Cleaning & Brightening",
    shortName: "Gutter Cleaning",
    category: "cleaning",
    icon: "gutter",
    tagline: "Flowing gutters, streak-free exterior",
    summary:
      "We clear clogged gutters and scrub away the black 'tiger stripes' for a like-new exterior.",
    heroHeadline: "Gutter Cleaning & Brightening for a Like-New Exterior",
    heroSub:
      "We flush out the clogs that cause leaks and rot — then scrub away the ugly black 'tiger stripes' so your gutters look brand new again.",
    problem:
      "Clogged gutters overflow and rot your fascia and soffit, and even clean gutters get streaked with stubborn black oxidation that no amount of rinsing removes.",
    outcome:
      "Free-flowing gutters that protect your home — plus a bright, uniform exterior with the black streaks gone for good.",
    description:
      "Two services in one visit. Our gutter cleaning clears leaves, shingle grit, and debris so water flows where it should — protecting your roof, fascia, and foundation. Gutter brightening then tackles the black vertical 'tiger stripes' (oxidation and grime baked into the gutter face) with a specialized brightener, restoring that clean, factory-new look. Done from the ground wherever possible, with zero damage to your landscaping.",
    benefits: [
      "Clears clogs that cause leaks & overflow",
      "Removes black 'tiger stripe' oxidation stains",
      "Protects fascia, soffit & foundation from water",
      "Specialized gutter brightener — not just a rinse",
      "Prevents pests & ice dams from debris buildup",
      "Pairs perfectly with a house wash",
    ],
    bestFor: [
      "Homes with overflowing or clogged gutters",
      "Gutters streaked with black vertical stains",
      "Fall & spring exterior maintenance",
    ],
    priceNote:
      "Priced by home size & linear footage. Bundles with house washing for the best value.",
    metaTitle: "Gutter Cleaning & Brightening Wheeling WV | 4.9★ Free Quotes",
    metaDescription:
      "Gutter cleaning & gutter brightening in the Ohio Valley & Wheeling, WV. Clear clogged gutters and erase black tiger-stripe stains. Fully insured. Free estimate.",
    keywords: [
      "gutter cleaning Wheeling WV",
      "gutter brightening Ohio Valley",
      "gutter whitening near me",
      "clogged gutter cleaning",
    ],
  },
  {
    slug: "concrete-cleaning",
    image: "/images/services/hero-concrete-cleaning.jpg",
    tileImage: "/images/services/tile-concrete-cleaning.jpg",
    name: "Concrete Cleaning",
    shortName: "Concrete Cleaning",
    category: "cleaning",
    icon: "concrete",
    tagline: "Driveways & patios that look brand new",
    summary:
      "Lifts oil, rust, and years of grime from driveways, sidewalks, and patios.",
    heroHeadline: "Concrete Cleaning That Makes Driveways & Patios Look New",
    heroSub:
      "Even, streak-free results on concrete, pavers, and brick — lifting oil stains, rust, algae, and ground-in dirt.",
    problem:
      "Stained, streaky, algae-covered concrete drags down the look of an otherwise well-kept property.",
    outcome:
      "Bright, uniform driveways, walkways, and patios that make the whole property feel cared for.",
    description:
      "We use surface cleaners and the right pressure for the surface to deliver an even, swirl-free clean — no zebra striping. From oil-stained driveways to algae-slick patios and paver walkways, we restore the original look and make your hardscape safer to walk on.",
    benefits: [
      "Even, swirl-free results (no zebra stripes)",
      "Lifts oil, rust, algae & ground-in dirt",
      "Safer, slip-resistant surfaces",
      "Driveways, sidewalks, patios & pool decks",
      "Pairs perfectly with sealing",
      "Boosts curb appeal fast & affordably",
    ],
    bestFor: [
      "Stained or streaky driveways",
      "Slippery, algae-covered patios & pool decks",
      "Pre-sealing surface prep",
    ],
    priceNote: "Priced by square footage. Bundle with sealing to save.",
    metaTitle: "Concrete & Driveway Cleaning Wheeling WV | 4.9★ Free Quotes",
    metaDescription:
      "Professional concrete, driveway & patio cleaning in the Ohio Valley & Wheeling, WV. Remove oil, rust & algae with even, streak-free results. Free estimate.",
    keywords: [
      "concrete cleaning Wheeling WV",
      "driveway cleaning Ohio Valley",
      "patio pressure washing",
      "paver cleaning near me",
    ],
  },
  {
    slug: "concrete-paver-sealing",
    image:
      "https://images.unsplash.com/photo-1780838446281-9394772d07a8?auto=format&fit=crop&w=1600&q=75",
    name: "Concrete & Paver Sealing",
    shortName: "Concrete Sealing",
    category: "cleaning",
    icon: "shield",
    tagline: "Lock in the clean, protect your investment",
    summary:
      "Seals out stains, weeds, and weather — and locks in a rich, lasting finish.",
    heroHeadline: "Concrete & Paver Sealing That Protects Your Investment",
    heroSub:
      "Seal out stains, lock in joint sand, stop weeds, and give pavers a rich, finished look that lasts for years.",
    problem:
      "Unsealed pavers shift, sprout weeds, and soak up oil and stains — and concrete spalls and fades over time.",
    outcome:
      "Hardscape that stays cleaner, resists stains and weather, and keeps that just-installed look for years.",
    description:
      "After a thorough clean, we apply a premium sealer matched to your surface and the finish you want — from natural matte to a wet-look sheen. Sealing stabilizes paver joint sand, blocks weed growth, repels oil and water, and shields concrete from freeze-thaw damage. It's the single best way to protect and extend the life of your hardscape.",
    benefits: [
      "Repels oil, water & stains",
      "Locks in joint sand; reduces weeds & ants",
      "Protects against freeze-thaw & fading",
      "Choose natural matte or wet-look sheen",
      "Extends the life of pavers & concrete",
      "Cleaned & sealed in one project",
    ],
    bestFor: [
      "New or recently cleaned paver patios & walkways",
      "Driveways exposed to oil & road salt",
      "Homeowners wanting low-maintenance hardscape",
    ],
    priceNote: "Includes surface cleaning + premium sealer. Quoted by square footage.",
    metaTitle: "Concrete & Paver Sealing Wheeling WV | Free Quotes · 4.9★",
    metaDescription:
      "Professional concrete & paver sealing in the Ohio Valley & Wheeling, WV. Protect against stains, weeds & weather with a rich, lasting finish. Free estimate.",
    keywords: [
      "paver sealing Wheeling WV",
      "concrete sealing Ohio Valley",
      "driveway sealing near me",
      "patio paver sealer",
    ],
  },
  {
    slug: "commercial-cleaning",
    image:
      "https://images.unsplash.com/photo-1563899911-1cd41c199d2a?auto=format&fit=crop&w=1600&q=75",
    name: "Commercial Exterior Cleaning",
    shortName: "Commercial Cleaning",
    category: "cleaning",
    icon: "building",
    tagline: "Spotless storefronts & properties, on schedule",
    summary:
      "Dependable exterior cleaning for storefronts, plazas, HOAs, and facilities.",
    heroHeadline: "Commercial Exterior Cleaning That Protects Your Brand",
    heroSub:
      "Clean storefronts, sidewalks, dumpster pads, and facades — on a schedule that fits your business and budget.",
    problem:
      "Dirty entrances, gum-stained sidewalks, and grimy facades quietly cost you customers and tenant goodwill.",
    outcome:
      "A property that looks open, cared-for, and worth doing business with — maintained on a dependable schedule.",
    description:
      "From single storefronts to multi-building plazas, HOAs, restaurants, and property managers, Rally delivers dependable commercial exterior cleaning: building soft washing, sidewalk and flatwork cleaning, gum and grease removal, dumpster pads, awnings, and more. Fully insured, scheduled around your hours, with consistent, accountable results.",
    benefits: [
      "Building washing, flatwork & gum removal",
      "Scheduled around your business hours",
      "One vendor for the whole property",
      "Fully insured; COIs available on request",
      "Consistent, accountable crews",
      "Recurring maintenance plans available",
    ],
    bestFor: [
      "Retail, restaurants & storefronts",
      "Property managers, HOAs & plazas",
      "Offices, medical & industrial facilities",
    ],
    priceNote:
      "Custom quotes for one-time or recurring service. Volume & contract pricing available.",
    metaTitle: "Commercial Pressure Washing Wheeling WV | Insured · Free Quotes",
    metaDescription:
      "Commercial exterior cleaning in the Ohio Valley & Wheeling, WV — storefronts, sidewalks, building washing & more. Insured, scheduled, reliable. Free quote.",
    keywords: [
      "commercial pressure washing Wheeling WV",
      "commercial exterior cleaning Ohio Valley",
      "storefront cleaning near me",
      "building washing services",
    ],
  },
];

export function getService(slug: string): Service | undefined {
  return services.find((s) => s.slug === slug);
}

export function getServiceSlugs(): string[] {
  return services.map((s) => s.slug);
}

export const lightingServices = services.filter((s) => s.category === "lighting");
export const cleaningServices = services.filter((s) => s.category === "cleaning");
/** True when `slug` is one of the exterior cleaning services (quiet-mode gating). */
export function isCleaningService(slug?: string): boolean {
  return !!slug && cleaningServices.some((s) => s.slug === slug);
}
export const featuredServices = services.filter((s) => s.featured);
