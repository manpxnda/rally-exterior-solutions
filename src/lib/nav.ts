import { services } from "@/data/services";

export type NavLink = {
  label: string;
  href: string;
  /** Rendered smaller/quieter (kept for any future secondary menu). */
  muted?: boolean;
  children?: { label: string; href: string }[];
};

/**
 * PRIMARY NAVIGATION — lighting only ("quiet mode", 2026-12-14).
 * ----------------------------------------------------------------------------
 * Rally's front door is exterior lighting. The exterior cleaning pages stay
 * live (and in the sitemap) for returning customers and search, but they are
 * no longer linked from the header, footer, or any lighting/hub/city page.
 * See docs/LIGHTING-POSITIONING-PLAYBOOK.md §12.
 */
export const mainNav: NavLink[] = [
  { label: "Permanent Lighting", href: "/services/permanent-lighting" },
  { label: "Christmas Lighting", href: "/services/holiday-lighting" },
  { label: "Landscape Lighting", href: "/services/landscape-lighting" },
  { label: "Gallery", href: "/gallery" },
  { label: "Why Rally", href: "/about" },
];

const lightingSlugs = ["permanent-lighting", "holiday-lighting", "landscape-lighting"];

export const footerNav = {
  lighting: [
    ...lightingSlugs
      .map((slug) => services.find((s) => s.slug === slug))
      .filter((s): s is NonNullable<typeof s> => Boolean(s))
      .map((s) => ({ label: s.shortName, href: `/services/${s.slug}` })),
    { label: "Lighting Gallery", href: "/gallery" },
    { label: "Design My Home", href: "/design-consultation" },
    { label: "Get My Christmas Quote", href: "/christmas-quote" },
  ],
  company: [
    { label: "Why Rally", href: "/about" },
    { label: "Customer Reviews", href: "/reviews" },
    { label: "Guides & Pricing", href: "/guides" },
    { label: "Service Area", href: "/locations" },
    { label: "All Services", href: "/services" },
    { label: "Contact", href: "/contact" },
    { label: "Privacy Policy", href: "/privacy" },
    { label: "Terms & Conditions", href: "/terms" },
  ],
};
