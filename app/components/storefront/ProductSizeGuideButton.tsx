"use client";

import Image from "next/image";
import Link from "next/link";
import { Fragment, useState } from "react";
import { Dialog, Transition } from "@headlessui/react";
import type { StorefrontLanguage } from "@/lib/storefront/language";
import type { ProductSizeGuide } from "@/lib/storefront/product-details";

/** Standalone page that now holds the tables, the calculator and the advice. */
const SIZE_GUIDE_PATH = "/vodic-za-velicine";

/** Blank line separates paragraphs in the admin-written size-guide copy. */
const SPLIT_PARAGRAPHS = /\n\s*\n/;

type Props = {
  lang?: StorefrontLanguage;
  sizeGuide: ProductSizeGuide | null;
  /** Deep-links the guide page to this product's own tables. */
  productLegacyId?: number | null;
};

export default function ProductSizeGuideButton({
  lang = "sr",
  sizeGuide,
  productLegacyId = null,
}: Props) {
  const [open, setOpen] = useState(false);
  const isEn = lang === "en";

  if (!sizeGuide) return null;

  /* The product travels in the query so the page can show exactly the tables
     this model resolves to — including the per-model insole table a shoe has
     and the global guide does not. */
  const guideQuery = new URLSearchParams();
  if (productLegacyId != null) guideQuery.set("proizvod", String(productLegacyId));
  if (isEn) guideQuery.set("lang", "en");
  const guideQueryString = guideQuery.toString();
  const guideHref = guideQueryString ? `${SIZE_GUIDE_PATH}?${guideQueryString}` : SIZE_GUIDE_PATH;

  return (
    <>
      <button
        type="button"
        className="ss-size-guide-trigger"
        onClick={() => setOpen(true)}
      >
        {sizeGuide.buttonLabel}
      </button>

      <Transition show={open} as={Fragment}>
        <Dialog as="div" className="ss-size-guide-modal" onClose={setOpen}>
          <Transition.Child
            as={Fragment}
            enter="ease-out duration-200"
            enterFrom="opacity-0"
            enterTo="opacity-100"
            leave="ease-in duration-150"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <div className="ss-size-guide-modal__backdrop" />
          </Transition.Child>

          <div className="ss-size-guide-modal__viewport">
            <div className="ss-size-guide-modal__scroll">
              <Transition.Child
                as={Fragment}
                enter="ease-out duration-200"
                enterFrom="opacity-0 translate-y-3 sm:translate-y-0 sm:scale-95"
                enterTo="opacity-100 translate-y-0 sm:scale-100"
                leave="ease-in duration-150"
                leaveFrom="opacity-100 translate-y-0 sm:scale-100"
                leaveTo="opacity-0 translate-y-3 sm:translate-y-0 sm:scale-95"
              >
                <Dialog.Panel className="ss-size-guide-modal__panel">
                  <div className="ss-size-guide-modal__header">
                    <div>
                      <p className="ss-size-guide-modal__eyebrow">
                        {sizeGuide.customText
                          ? isEn ? "Good to know" : "Dobro je znati"
                          : isEn ? "Fit helper" : "Pomoc za fit"}
                      </p>
                      <Dialog.Title className="ss-size-guide-modal__title">
                        {sizeGuide.modalTitle}
                      </Dialog.Title>
                    </div>
                    <button
                      type="button"
                      className="ss-size-guide-modal__close"
                      onClick={() => setOpen(false)}
                      aria-label={isEn ? "Close size guide" : "Zatvori tabelu velicina"}
                    >
                      <svg width="18" height="18" viewBox="0 0 18 18" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                        <path d="M4 4L14 14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                        <path d="M14 4L4 14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                      </svg>
                    </button>
                  </div>

                  <div className="ss-size-guide-modal__body">
                    {/* A category the admin switched to free text has no tables,
                        no diagram and nothing to compute — it shows exactly the
                        copy they wrote and stops. */}
                    {sizeGuide.customText ? (
                      <div className="ss-size-guide-modal__custom-text">
                        {sizeGuide.customText
                          .split(SPLIT_PARAGRAPHS)
                          .map((paragraph) => paragraph.trim())
                          .filter(Boolean)
                          .map((paragraph, index) => (
                            <p key={index}>{paragraph}</p>
                          ))}
                      </div>
                    ) : null}

                    {sizeGuide.imageSrc ? (
                      <div className="ss-size-guide-modal__image-wrap">
                        <Image
                          src={sizeGuide.imageSrc}
                          alt={sizeGuide.imageAlt || sizeGuide.modalTitle}
                          width={980}
                          height={600}
                          className="ss-size-guide-modal__image"
                        />
                      </div>
                    ) : null}

                    {/* Everything from "Kako da odredite velicinu" down — the
                        intro, the calculator, the advice and the tables — now
                        lives on /vodic-za-velicine. The dialog keeps the
                        measurement drawing and hands the reader over. */}
                    {!sizeGuide.customText ? (
                      <div className="ss-size-guide-modal__handoff">
                        <p>
                          {isEn
                            ? "Measurement tables, the size calculator and how to measure yourself are all on the size guide page."
                            : "Tabele mera, kalkulator velicine i uputstvo za merenje nalaze se na stranici vodica za velicine."}
                        </p>
                        <Link
                          href={guideHref}
                          className="ss-size-guide-modal__handoff-link"
                          onClick={() => setOpen(false)}
                        >
                          {isEn ? "How to determine your size" : "Kako da odredite velicinu"}
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                            <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </Link>
                      </div>
                    ) : null}
                  </div>
                </Dialog.Panel>
              </Transition.Child>
            </div>
          </div>
        </Dialog>
      </Transition>
    </>
  );
}
