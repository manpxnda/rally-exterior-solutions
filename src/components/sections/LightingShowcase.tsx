import { showcase } from "@/data/gallery";
import { getService } from "@/data/services";
import { Section, SectionHeading } from "@/components/ui/Section";
import { MediaFrame } from "@/components/ui/MediaFrame";
import { Button } from "@/components/ui/Button";

const DEFAULT_IDS = ["perm-warm-white", "xmas-warm-white", "perm-christmas"];

/**
 * Three finished lighting projects on a dark band — the lighting-only stand-in
 * for the old before/after proof slider on the city pages (quiet mode, 2026-12-14).
 */
export function LightingShowcase({
  ids = DEFAULT_IDS,
  eyebrow = "See The Difference",
  title = "Real Rally homes, after dark",
  description = "Permanent and Christmas lighting on real Ohio Valley homes.",
}: {
  ids?: string[];
  eyebrow?: string;
  title?: string;
  description?: string;
}) {
  const items = ids
    .map((id) => showcase.find((s) => s.id === id))
    .filter((s): s is NonNullable<typeof s> => Boolean(s));

  return (
    <Section tone="gradient" id="showcase">
      <SectionHeading
        eyebrow={eyebrow}
        title={title}
        description={description}
        tone="light"
        className="mb-12"
      />

      <div className="grid gap-6 md:grid-cols-3">
        {items.map((item) => {
          const service = getService(item.service);
          return (
            <figure key={item.id} className="overflow-hidden rounded-2xl shadow-card">
              <MediaFrame
                src={item.src}
                alt={item.title}
                label={item.title}
                icon={service?.icon ?? "image"}
                aspect="photo"
                rounded="rounded-none"
                sizes="(max-width: 768px) 100vw, 33vw"
              />
              <figcaption className="bg-white/5 px-4 py-3">
                <p className="font-semibold text-white">{item.title}</p>
                <p className="text-sm text-ink-300">{service?.shortName}</p>
              </figcaption>
            </figure>
          );
        })}
      </div>

      <div className="mt-12 text-center">
        <Button href="/gallery" variant="white" size="lg">
          See the Full Gallery
        </Button>
      </div>
    </Section>
  );
}
