import type { Metadata } from "next";
import { lightingServices } from "@/data/services";
import { regionLabel } from "@/lib/site";
import { PageHeader } from "@/components/layout/PageHeader";
import { ServiceCard } from "@/components/ServiceCard";
import { Section, SectionHeading } from "@/components/ui/Section";
import { ProcessSteps } from "@/components/sections/ProcessSteps";
import { Testimonials } from "@/components/sections/Testimonials";
import { CTASection } from "@/components/sections/CTASection";
import { Button } from "@/components/ui/Button";
import { CallButton } from "@/components/CallButton";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbSchema } from "@/lib/schema";

export const metadata: Metadata = {
  title: "Exterior Lighting Services — Permanent, Christmas & Landscape Lighting in Wheeling, WV",
  description: `Every Rally lighting service across the ${regionLabel} region: permanent exterior lighting, Christmas light installation, and landscape lighting. Free design consultations and same-day Christmas quotes.`,
  alternates: { canonical: "/services" },
};

export default function ServicesPage() {
  return (
    <>
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", url: "/" },
          { name: "Services", url: "/services" },
        ])}
      />

      <PageHeader
        eyebrow="Our Services"
        title="Premium exterior lighting, one trusted team"
        description={`Permanent, Christmas, and landscape lighting — designed, installed, and supported by Rally across the ${regionLabel} region.`}
        crumbs={[
          { name: "Home", href: "/" },
          { name: "Services", href: "/services" },
        ]}
      >
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button href="/design-consultation" size="lg">
            Design My Home
          </Button>
          <Button href="/christmas-quote" variant="white" size="lg">
            Get My Christmas Quote
          </Button>
          <CallButton
            source="services_header"
            variant="outline"
            size="lg"
            className="border-white/30 text-white hover:border-white hover:bg-white/10"
          />
        </div>
      </PageHeader>

      <Section tone="white">
        <SectionHeading
          eyebrow="Exterior Lighting"
          title="Lighting that makes your home unforgettable"
          description="Year-round curb appeal and stress-free holidays — professionally designed and installed."
          align="left"
          className="mb-8"
        />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {lightingServices.map((s) => (
            <ServiceCard key={s.slug} service={s} />
          ))}
        </div>
      </Section>

      <ProcessSteps />
      <Testimonials limit={3} />
      <CTASection />
    </>
  );
}
