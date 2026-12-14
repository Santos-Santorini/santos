"use client";

import { useState } from "react";
import type { SizeGuideTable } from "@/lib/catalog/sizeGuides";
import type { StorefrontLanguage } from "@/lib/storefront/language";
import { computeRecommendedSize } from "@/lib/storefront/sizeRecommendation";

type Props = {
  lang?: StorefrontLanguage;
  tables: SizeGuideTable[];
};

/**
 * The chest/waist calculator that used to live inside the product page's size
 * modal. It moved out with the rest of "Kako da odredite velicinu" when that
 * section became the standalone /vodic-za-velicine page, so it is now its own
 * client island on an otherwise server-rendered page.
 */
export default function SizeRecommender({ lang = "sr", tables }: Props) {
  const [measurements, setMeasurements] = useState({
    height: "",
    weight: "",
    chest: "",
    waist: "",
    sleeveLength: "",
    shoulderWidth: "",
  });
  const [submitted, setSubmitted] = useState(false);
  const isEn = lang === "en";

  const recommendation = submitted ? computeRecommendedSize(tables, measurements) : null;

  return (
    <div className="ss-size-guide-recommender">
      <div>
        <h3>{isEn ? "Size recommendation" : "Preporuka velicine"}</h3>
        <p>
          {isEn
            ? "Enter the measurements you know. The recommendation is a helper, not a final tailoring measurement."
            : "Unesite mere koje znate. Preporuka je pomoc pri izboru, ne finalna krojacka mera."}
        </p>
      </div>
      <div className="ss-size-guide-recommender__grid">
        {[
          { key: "height", label: isEn ? "Height (cm)" : "Visina (cm)" },
          { key: "weight", label: isEn ? "Weight (kg)" : "Tezina (kg)" },
          { key: "chest", label: isEn ? "Chest circumference (cm)" : "Obim grudi (cm)" },
          { key: "waist", label: isEn ? "Waist circumference (cm)" : "Obim struka (cm)" },
          { key: "sleeveLength", label: isEn ? "Sleeve length (cm)" : "Duzina rukava (cm)" },
          { key: "shoulderWidth", label: isEn ? "Shoulder width (cm)" : "Sirina ramena (cm)" },
        ].map((field) => (
          <label key={field.key}>
            <span>{field.label}</span>
            <input
              inputMode="decimal"
              value={measurements[field.key as keyof typeof measurements]}
              onChange={(event) =>
                setMeasurements((prev) => ({
                  ...prev,
                  [field.key]: event.target.value,
                }))
              }
              placeholder="cm"
            />
          </label>
        ))}
      </div>
      <button
        type="button"
        className="ss-size-guide-recommender__btn"
        onClick={() => setSubmitted(true)}
      >
        {isEn ? "Find my size" : "Odredi mi velicinu"}
      </button>
      {submitted ? (
        <div className="ss-size-guide-recommender__result">
          {recommendation
            ? `${isEn ? "Recommended size" : "Preporucena velicina"}: ${recommendation}`
            : isEn
              ? "No match found — try entering chest and/or waist measurements."
              : "Nije pronadjena preporuka — unesite obim grudi i/ili struka."}
        </div>
      ) : null}
    </div>
  );
}
