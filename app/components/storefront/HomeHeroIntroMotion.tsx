"use client";

import Link from "next/link";
import { m, useReducedMotion } from "framer-motion";

type Props = {
  eyebrow: string;
  titleLine1: string;
  titleLine2: string;
  subtitle?: string;
  primaryLabel: string;
  primaryHref: string;
  secondaryLabel?: string;
  secondaryHref?: string;
};

const ease = [0.22, 1, 0.36, 1] as const;

const prefetchIfWebShop = (href: string) => href.includes("/web-shop");

const item = (y: number, duration = 0.6) => ({
  hidden: { opacity: 0, y },
  visible: { opacity: 1, y: 0, transition: { duration, ease } },
});

export default function HomeHeroIntroMotion({
  eyebrow,
  titleLine1,
  titleLine2,
  subtitle,
  primaryLabel,
  primaryHref,
  secondaryLabel,
  secondaryHref,
}: Props) {
  const prefersReduced = useReducedMotion();
  const title = [titleLine1, titleLine2].map((line) => line.trim()).filter(Boolean);

  const children = (
    <>
      {eyebrow ? (
        <m.p className="ss-concept-hero__eyebrow" variants={item(12)}>
          {eyebrow}
        </m.p>
      ) : null}
      {/* The hero headline is the page's only h1. */}
      <m.h1 className="ss-concept-hero__title" variants={item(36, 0.88)}>
        {title.map((line, index) => (
          <span key={index} className="d-block">
            {line}
          </span>
        ))}
      </m.h1>
      {subtitle ? (
        <m.p className="ss-concept-hero__subtitle" variants={item(16)}>
          {subtitle}
        </m.p>
      ) : null}
      <m.div className="ss-concept-hero__cta" variants={item(18)}>
        <Link href={primaryHref} prefetch={prefetchIfWebShop(primaryHref)} className="ss-concept-btn ss-concept-btn--solid">
          {primaryLabel}
        </Link>
        {secondaryLabel && secondaryHref ? (
          <Link href={secondaryHref} prefetch={false} className="ss-concept-btn ss-concept-btn--ghost">
            {secondaryLabel}
          </Link>
        ) : null}
      </m.div>
    </>
  );

  return (
    <m.div
      className="ss-concept-hero__intro"
      data-hero-intro
      initial={prefersReduced ? false : "hidden"}
      animate="visible"
      variants={{
        hidden: {},
        visible: { transition: { staggerChildren: 0.13, delayChildren: 0.1 } },
      }}
    >
      {children}
    </m.div>
  );
}
