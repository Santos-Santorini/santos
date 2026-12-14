import Link from "next/link";
import { decodeHtmlEntities } from "@/lib/catalog/presentation";
import type { StorefrontLanguage } from "@/lib/storefront/language";
import { localizeDynamicStorefrontText } from "@/lib/storefront/dynamicCopy";
import HomeHeroMedia from "@/app/components/storefront/HomeHeroMedia";
import HomeHeroIntroMotion from "@/app/components/storefront/HomeHeroIntroMotion";
import StorefrontImage from "@/app/components/storefront/StorefrontImage";

type HomeCategory = {
  id: number;
  name: string;
  path: string[];
};

type HeroCard = {
  id: string;
  title: string;
  image: string;
  href: string;
};

type Props = {
  categories: HomeCategory[];
  showProductCards?: boolean;
  cards: HeroCard[];
  content: {
    heroEyebrow: string;
    heroTitleLine1: string;
    heroTitleLine2: string;
    heroPrimaryCtaLabel: string;
    heroPrimaryCtaHref: string;
    heroSecondaryCtaLabel: string;
    heroSecondaryCtaHref: string;
  };
  lang?: StorefrontLanguage;
  heroVideoUrl?: string;
  heroVideoMobileUrl?: string;
  heroVideoPosterUrl?: string;
  heroTextColor?: string;
};

const hrefForCategoryGroup = (categoryGroup: string) => `/web-shop?categoryGroup=${categoryGroup}`;

export default function HomeHeroVideo({ categories: _categories, showProductCards = true, cards: cardsInput, content, lang = "sr", heroVideoUrl, heroVideoMobileUrl, heroVideoPosterUrl, heroTextColor }: Props) {
  const isEn = lang === "en";
  const tx = (value: string, fallbackEn?: string) => localizeDynamicStorefrontText(value, lang, fallbackEn);
  const withLang = (href: string) => {
    if (lang !== "en" || !href.startsWith("/")) return href;
    if (href.includes("?")) return `${href}&lang=en`;
    return `${href}?lang=en`;
  };
  const cards =
    cardsInput.length > 0
      ? cardsInput.slice(0, 4)
      : [
          { id: "fallback-1", title: tx("Odela", "Suits"), image: "/img/odela2.jpg", href: withLang(hrefForCategoryGroup("odelo")) },
          { id: "fallback-2", title: tx("Obuća", "Footwear"), image: "/img/obuca.jpg", href: withLang(hrefForCategoryGroup("obuca")) },
          { id: "fallback-3", title: tx("Nova kolekcija", "New Collection"), image: "/img/hero.jpg", href: withLang("/web-shop") },
          { id: "fallback-4", title: tx("Aktuelne akcije", "Current Sale"), image: "/img/hero2.jpg", href: withLang("/akcije") },
        ];

  return (
    <>
      <section id="ss-home-hero" className="ss-home18-hero ss-concept-hero">
        {heroTextColor ? (
          <style>{`#ss-home-hero#ss-home-hero .ss-concept-hero__title { color: ${heroTextColor} !important; }`}</style>
        ) : null}
        <HomeHeroMedia
          desktopVideoId="18WbTwdI0Vs"
          mobileVideoId="U8g-651j3yo"
          desktopPosterSrc={heroVideoPosterUrl || "/img/hero2.jpg"}
          mobilePosterSrc={heroVideoPosterUrl || "/img/hero.jpg"}
          heroVideoUrl={heroVideoUrl || undefined}
          heroVideoMobileUrl={heroVideoMobileUrl || undefined}
        />
        <div className="ss-concept-hero__shade" aria-hidden="true" />

        <div className="ss-concept-hero__bottom">
          <HomeHeroIntroMotion
            eyebrow={decodeHtmlEntities(content.heroEyebrow)}
            titleLine1={decodeHtmlEntities(content.heroTitleLine1)}
            titleLine2={decodeHtmlEntities(content.heroTitleLine2)}
            subtitle={
              isEn
                ? "Hand-tailored suits from our own atelier, cut from 100% Italian virgin wool."
                : "Ručno šivena odela iz naše manufakture, od 100% italijanske runske vune."
            }
            primaryLabel={decodeHtmlEntities(content.heroPrimaryCtaLabel)}
            primaryHref={withLang(content.heroPrimaryCtaHref)}
            secondaryLabel={decodeHtmlEntities(content.heroSecondaryCtaLabel)}
            secondaryHref={withLang(content.heroSecondaryCtaHref)}
          />
          <a href="#ss-home-featured" className="ss-concept-hero__scroll">
            {isEn ? "Scroll" : "Skroluj"} <span aria-hidden="true">↓</span>
          </a>
        </div>
      </section>

      {showProductCards ? (
        <section id="ss-home-featured" className="ss-concept-featured">
          <div className="ss-concept-featured__head">
            <h2 className="ss-concept-featured__title">{isEn ? "Featured" : "Izdvojeno"}</h2>
            <Link href={withLang("/web-shop")} prefetch={false} className="ss-concept-featured__all">
              {isEn ? "View all" : "Pogledaj sve"} →
            </Link>
          </div>
          <div className="ss-concept-featured__grid">
            {cards.map((card) => (
              <Link key={card.id} href={card.href} prefetch={false} className="ss-concept-tile">
                <StorefrontImage
                  sources={[card.image]}
                  fallbackSrc="/img/hero.jpg"
                  width={480}
                  height={640}
                  alt={card.title}
                  className="ss-concept-tile__image"
                  sizes="(max-width: 575px) 100vw, (max-width: 1199px) 50vw, 25vw"
                />
                <span className="ss-concept-tile__caption">
                  <span className="ss-concept-tile__title">{card.title}</span>
                  <span className="ss-concept-tile__cta">{isEn ? "View" : "Pogledaj"} →</span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </>
  );
}
