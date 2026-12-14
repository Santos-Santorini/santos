import Link from "next/link";
import JsonLd from "@/app/components/seo/JsonLd";
import StorefrontFooter from "@/app/components/storefront/StorefrontFooter";
import StorefrontHeader from "@/app/components/storefront/StorefrontHeader";
import StorefrontImage from "@/app/components/storefront/StorefrontImage";
import SizeRecommender from "@/app/components/storefront/SizeRecommender";
import Reveal from "@/app/components/motion/Reveal";
import {
  getCatalogProductByLegacyId,
  getCatalogProductModelKey,
  getCatalogProductVariantsBySku,
} from "@/lib/catalog/store";
import {
  getGeneralSizeGuide,
  getLocalizedCatalogProductName,
  getProductSizeGuide,
  getProductSizeOptions,
  type ProductSizeGuide,
} from "@/lib/storefront/product-details";
import { resolveStorefrontLanguage } from "@/lib/storefront/server-language";
import { buildBreadcrumbJsonLd, buildSeoMetadata } from "@/lib/seo";

const PATH = "/vodic-za-velicine";

export const metadata = buildSeoMetadata({
  title: "Vodič za veličine — kako da odredite veličinu | Santos & Santorini",
  description:
    "Tabele mera za sakoe, pantalone, košulje i obuću, kalkulator veličine i uputstvo kako da izmerite sebe pre porudžbine Santos odela.",
  path: PATH,
  keywords: [
    "tabela velicina",
    "vodic za velicine",
    "kako odrediti velicinu odela",
    "velicina sakoa",
    "velicina pantalona",
    "velicina kosulje",
  ],
});

const toStringParam = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] || "" : value || "";

/**
 * The guide for one product, when the product page's dialog linked here with
 * `?proizvod=`. Returns null when the id resolves to nothing visible or to a
 * category whose guide the admin switched off, so the page falls back to the
 * catalogue-wide tables instead of rendering an empty shell.
 */
const loadProductGuide = async (
  rawId: string,
  lang: "sr" | "en",
): Promise<{ guide: ProductSizeGuide; name: string; legacyId: number } | null> => {
  const legacyId = Number.parseInt(rawId, 10);
  if (!Number.isFinite(legacyId)) return null;

  const product = await getCatalogProductByLegacyId(legacyId, { allowLegacyMediaFallback: true });
  if (!product || product.hiddenFromShop) return null;

  const sizeVariants = await getCatalogProductVariantsBySku(
    product.sku,
    { applyPromotions: false, activeOnly: false, exportOnly: true },
    getCatalogProductModelKey(product),
    product,
  );
  const sizeOptions = getProductSizeOptions(product, sizeVariants);
  const guide = await getProductSizeGuide(product, lang, sizeOptions);
  /* A free-text guide (cufflinks, belts) has no tables and nothing to compute —
     that copy belongs in the product dialog, not on a measurement page. */
  if (!guide || guide.customText) return null;

  return {
    guide,
    name: getLocalizedCatalogProductName(product, lang),
    legacyId: product.legacyId,
  };
};

export default async function SizeGuidePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const pageSearchParams = await searchParams;
  const lang = await resolveStorefrontLanguage(pageSearchParams);
  const isEn = lang === "en";

  const withLang = (href: string) => {
    if (!isEn) return href;
    if (href.includes("?")) return `${href}&lang=en`;
    return `${href}?lang=en`;
  };

  const productGuide = await loadProductGuide(toStringParam(pageSearchParams.proizvod), lang);
  const guide = productGuide?.guide ?? (await getGeneralSizeGuide(lang));

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: isEn ? "Home" : "Početna", path: "/" },
    { name: isEn ? "Size guide" : "Vodič za veličine", path: PATH },
  ]);

  return (
    <>
      <JsonLd data={breadcrumbJsonLd} />
      <StorefrontHeader lang={lang} />
      <main className="page-wrapper">
        <section className="container py-5 ss-size-guide-page">
          <nav className="ss-size-guide-page__breadcrumb" aria-label={isEn ? "Breadcrumb" : "Navigacija"}>
            <Link href={withLang("/")}>{isEn ? "Home" : "Početna"}</Link>
            <span aria-hidden>/</span>
            <Link href={withLang("/web-shop")}>{isEn ? "Shop" : "Web shop"}</Link>
            <span aria-hidden>/</span>
            <span>{isEn ? "Size guide" : "Vodič za veličine"}</span>
          </nav>

          <Reveal as="section" className="ss-size-guide-page__head">
            <p className="ss-size-guide-page__eyebrow">
              {isEn ? "Fit helper" : "Pomoć za fit"}
            </p>
            <h1 className="ss-size-guide-page__title">{guide.title}</h1>
            <p className="ss-size-guide-page__intro">{guide.intro}</p>
            {productGuide ? (
              <p className="ss-size-guide-page__product-note">
                {isEn ? "Tables shown for: " : "Tabele prikazane za: "}
                <Link href={withLang(`/web-shop/${productGuide.legacyId}`)}>{productGuide.name}</Link>
              </p>
            ) : null}
          </Reveal>

          <div className="ss-size-guide-page__body">
            {guide.imageSrc ? (
              <Reveal as="div" className="ss-size-guide-modal__image-wrap" delay={0.04}>
                <StorefrontImage
                  sources={[guide.imageSrc]}
                  alt={guide.imageAlt || guide.title}
                  width={980}
                  height={600}
                  className="ss-size-guide-modal__image"
                />
              </Reveal>
            ) : null}

            {guide.showRecommender ? (
              <Reveal as="div" delay={0.06}>
                <SizeRecommender lang={lang} tables={guide.tables} />
              </Reveal>
            ) : null}

            {guide.bullets.length ? (
              <Reveal delay={0.08}>
                <ul className="ss-size-guide-modal__bullets">
                  {guide.bullets.map((bullet) => (
                    <li key={bullet}>{bullet}</li>
                  ))}
                </ul>
              </Reveal>
            ) : null}

            {guide.fallbackNote ? (
              <div className="ss-size-guide-modal__empty">
                <p>{guide.fallbackNote}</p>
              </div>
            ) : null}

            {guide.tables.map((table) => (
              <Reveal as="section" key={table.id} className="ss-size-guide-table-card" delay={0.04}>
                <div className="ss-size-guide-table-card__head">
                  <h2>{table.title}</h2>
                  <span className="ss-size-guide-table-card__fit">
                    {table.fit === "standard" ? (isEn ? "Standard" : "Standard") : table.fit}
                  </span>
                </div>

                {table.notes.length ? (
                  <div className="ss-size-guide-table-card__notes">
                    {table.notes.map((note) => (
                      <span key={note}>{note}</span>
                    ))}
                  </div>
                ) : null}

                <div className="ss-size-guide-table-card__table-wrap">
                  <table className="ss-size-guide-table">
                    <thead>
                      <tr>
                        {table.headers.map((header) => (
                          <th key={header}>{header}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {table.rows.map((row) => (
                        <tr key={row.id}>
                          {row.cells.map((cell, index) => (
                            <td key={`${row.id}-${index}`}>{cell}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Reveal>
            ))}

            <div className="ss-size-guide-page__footer-cta">
              <p>
                {isEn
                  ? "Still unsure between two sizes? Send us your measurements and we will confirm the closest one before you order."
                  : "I dalje niste sigurni između dve veličine? Pošaljite nam svoje mere i potvrdićemo najbliži broj pre porudžbine."}
              </p>
              <div className="ss-size-guide-page__footer-actions">
                <Link href={withLang("/kontakt")} className="btn btn-primary text-uppercase fw-medium">
                  {isEn ? "Ask the atelier" : "Pitajte atelje"}
                </Link>
                <Link
                  href={withLang(productGuide ? `/web-shop/${productGuide.legacyId}` : "/web-shop")}
                  className="btn btn-outline-secondary text-uppercase fw-medium"
                >
                  {productGuide
                    ? isEn ? "Back to product" : "Nazad na proizvod"
                    : isEn ? "Back to shop" : "Nazad na shop"}
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
      <StorefrontFooter lang={lang} />
    </>
  );
}
