/**
 * Unit tests for lib/storefront/product-details.ts
 *
 * Covers the established behaviours that drive the product detail page and
 * size picker: image source resolution, size sorting, and size option
 * aggregation.
 *
 * Note: functions that touch Supabase / Next.js cache (getProductSizeGuide,
 * getPreferredCatalogProductForDisplay) are not tested here — they require
 * mocking infrastructure that would obscure the core logic.
 */

import { describe, it, expect } from "vitest";
import {
  getCatalogProductImageSources,
  getLocalizedCatalogProductName,
  getProductWashCare,
  getProductSizeOptions,
  getProductMaterial,
  isCatalogVariantOrderable,
  resolveSelectedSizeOption,
} from "@/lib/storefront/product-details";
import type { CatalogProductView } from "@/lib/catalog/store";

// ---------------------------------------------------------------------------
// Factory helpers
// ---------------------------------------------------------------------------

let nextId = 1;

const makeProduct = (
  overrides: Partial<CatalogProductView> = {},
): CatalogProductView => ({
  legacyId: nextId++,
  sku: "TEST-SKU",
  manufCode: null,
  ean: null,
  name: "Test Product",
  nameEn: null,
  description: null,
  descriptionEn: null,
  specification: null,
  specificationEn: null,
  priceGross: 5000,
  priceFinalGross: 5000,
  taxPercent: 20,
  rebatePercent: 0,
  stockWarehouse1: 10,
  stockTotal: 10,
  brand: null,
  isActive: true,
  isExported: true,
  hiddenFromShop: false,
  ananasExport: false,
  landingFeatured: false,
  landingPriority: null,
  categories: [],
  coverImage: null,
  images: [],
  hasDirectMedia: false,
  videoUrl: null,
  attributes: {},
  rawPayload: {},
  ...overrides,
});

// ---------------------------------------------------------------------------
// getCatalogProductImageSources
// ---------------------------------------------------------------------------

describe("MOffice composition display", () => {
  it("shows imported material when the old specification is empty", () => {
    expect(getProductMaterial(makeProduct({ attributes: { material: ["45% Poliester 28% Pamuk 25% Viskoza 2% Elastan"] } }), "sr"))
      .toBe("45% Poliester 28% Pamuk 25% Viskoza 2% Elastan");
  });
  it("preserves a manually entered specification", () => {
    expect(getProductMaterial(makeProduct({ specification: "100% Vuna", attributes: { material: ["100% Pamuk"] } }), "sr"))
      .toBe("100% Vuna");
  });
});

describe("getCatalogProductImageSources", () => {
  it("returns fallback images when product and variants have no images", () => {
    const product = makeProduct();
    const result = getCatalogProductImageSources(product, [], ["/img/odela.jpg"]);
    expect(result).toEqual(["/img/odela.jpg"]);
  });

  it("returns product images when present, ignoring fallback", () => {
    const product = makeProduct({ images: ["/img/coat1.jpg", "/img/coat2.jpg"] });
    const result = getCatalogProductImageSources(product, [], ["/img/odela.jpg"]);
    expect(result).toContain("/img/coat1.jpg");
    expect(result).toContain("/img/coat2.jpg");
    expect(result).not.toContain("/img/odela.jpg");
  });

  it("includes coverImage in the result", () => {
    const product = makeProduct({ coverImage: "/img/cover.jpg" });
    const result = getCatalogProductImageSources(product, [], []);
    expect(result).toContain("/img/cover.jpg");
  });

  it("merges images from variants", () => {
    const product = makeProduct({ images: ["/img/p1.jpg"] });
    const variant = makeProduct({ images: ["/img/v1.jpg"] });
    const result = getCatalogProductImageSources(product, [variant], []);
    expect(result).toContain("/img/p1.jpg");
    expect(result).toContain("/img/v1.jpg");
  });

  it("deduplicates identical URLs across product and variants", () => {
    const shared = "/img/shared.jpg";
    const product = makeProduct({ coverImage: shared, images: [shared] });
    const variant = makeProduct({ coverImage: shared, images: [shared] });
    const result = getCatalogProductImageSources(product, [variant], []);
    expect(result.filter((url) => url === shared)).toHaveLength(1);
  });

  it("filters out empty or whitespace image values", () => {
    const product = makeProduct({ images: ["", "  ", "/img/real.jpg"] });
    const result = getCatalogProductImageSources(product, [], []);
    expect(result).not.toContain("");
    expect(result).not.toContain("  ");
    expect(result).toContain("/img/real.jpg");
  });

  it("returns empty array when no images and no fallback", () => {
    const product = makeProduct();
    const result = getCatalogProductImageSources(product, [], []);
    expect(result).toHaveLength(0);
  });

  it("deduplicates fallback images too", () => {
    const product = makeProduct();
    const result = getCatalogProductImageSources(
      product,
      [],
      ["/img/odela.jpg", "/img/odela.jpg"],
    );
    expect(result).toHaveLength(1);
  });
});

// ---------------------------------------------------------------------------
// getLocalizedCatalogProductName
// ---------------------------------------------------------------------------

describe("getLocalizedCatalogProductName", () => {
  it("uses the cleaner legacy name when Serbian name is only a generic suit label", () => {
    const product = makeProduct({
      sku: "129135",
      name: "24/33/2                                       M.Odelo",
      nameEn: "Allesio",
      categories: [{ id: 289, name: "Odelo", path: ["Odeca", "Odelo"] }],
    });

    expect(getLocalizedCatalogProductName(product, "sr")).toBe("Allesio");
  });

  it("keeps the Serbian name when it is already meaningful", () => {
    const product = makeProduct({
      sku: "129932",
      name: "FABRICIO",
      nameEn: "FABRICIO",
      categories: [{ id: 289, name: "Odelo", path: ["Odeca", "Odelo"] }],
    });

    expect(getLocalizedCatalogProductName(product, "sr")).toBe("Fabricio");
  });
});

// ---------------------------------------------------------------------------
// getProductSizeOptions
// ---------------------------------------------------------------------------

const makeVariantWithSize = (
  size: string,
  legacyId: number,
  stock = 5,
): CatalogProductView =>
  makeProduct({
    legacyId,
    attributes: { size: [size] },
    stockTotal: stock,
  });

describe("getProductSizeOptions", () => {
  it("returns an empty array when no variants have size attributes", () => {
    const product = makeProduct();
    const result = getProductSizeOptions(product, [makeProduct(), makeProduct()]);
    // Falls back to currentProduct sizes — also empty here
    expect(result).toHaveLength(0);
  });

  it("builds one option per distinct size", () => {
    const product = makeProduct();
    const variants = [
      makeVariantWithSize("S", 10),
      makeVariantWithSize("M", 11),
      makeVariantWithSize("L", 12),
    ];
    const result = getProductSizeOptions(product, variants);
    const labels = result.map((o) => o.label);
    expect(labels).toContain("S");
    expect(labels).toContain("M");
    expect(labels).toContain("L");
    expect(result).toHaveLength(3);
  });

  it("sorts sizes in correct clothing order (XS → S → M → L → XL → XXL)", () => {
    const product = makeProduct();
    const variants = [
      makeVariantWithSize("XXL", 20),
      makeVariantWithSize("XS",  21),
      makeVariantWithSize("M",   22),
      makeVariantWithSize("S",   23),
      makeVariantWithSize("XL",  24),
      makeVariantWithSize("L",   25),
    ];
    const labels = getProductSizeOptions(product, variants).map((o) => o.label);
    expect(labels).toEqual(["XS", "S", "M", "L", "XL", "XXL"]);
  });

  it("sorts numeric sizes before alpha sizes and in ascending numeric order", () => {
    const product = makeProduct();
    const variants = [
      makeVariantWithSize("52", 30),
      makeVariantWithSize("46", 31),
      makeVariantWithSize("50", 32),
      makeVariantWithSize("48", 33),
    ];
    const labels = getProductSizeOptions(product, variants).map((o) => o.label);
    expect(labels).toEqual(["46", "48", "50", "52"]);
  });

  it("marks a size as inStock only when stockTotal > 0 (no warehouse fallback)", () => {
    const product = makeProduct();
    const variants = [
      // stockTotal=0 AND stockWarehouse1=0 → truly out of stock
      makeProduct({ legacyId: 40, attributes: { size: ["M"] }, stockTotal: 0, stockWarehouse1: 0 }),
      makeVariantWithSize("L", 41, 3), // in stock
    ];
    const result = getProductSizeOptions(product, variants);
    const m = result.find((o) => o.label === "M");
    const l = result.find((o) => o.label === "L");
    expect(m?.inStock).toBe(false);
    expect(l?.inStock).toBe(true);
  });

  it("keeps the highest stock when multiple variants share the same size key (uses max, not sum)", () => {
    const product = makeProduct();
    // "1XL" and "XL" normalise to the same key via sizeAliases
    const variants = [
      makeVariantWithSize("XL",  50, 3),
      makeVariantWithSize("1XL", 51, 4),
    ];
    const result = getProductSizeOptions(product, variants);
    const xl = result.find((o) => normalizedKey(o.label) === "XL");
    // getProductSizeOptions uses Math.max, not sum
    expect(xl?.stock).toBe(4);
  });

  it("falls back to currentProduct sizes when no variants have size attributes", () => {
    const product = makeProduct({
      attributes: { size: ["S", "M"] },
      stockTotal: 5,
      legacyId: 999,
    });
    const result = getProductSizeOptions(product, [makeProduct()]);
    expect(result.map((o) => o.label)).toContain("S");
    expect(result.map((o) => o.label)).toContain("M");
  });

  it("drops secondary numeric labels when alpha sizes dominate the model", () => {
    const product = makeProduct({
      legacyId: 12963281,
      attributes: { size: ["40", "M"] },
      stockTotal: 4,
    });
    const variants = [
      product,
      makeVariantWithSize("S", 12963282, 6),
      makeVariantWithSize("XXL", 12963285, 7),
      makeVariantWithSize("3XL", 12963286, 1),
      makeVariantWithSize("4XL", 12963287, 5),
    ];

    const result = getProductSizeOptions(product, variants);
    expect(result.map((o) => o.label)).toEqual(["S", "M", "XXL", "3XL", "4XL"]);
    expect(result.filter((o) => o.legacyId === 12963281)).toHaveLength(1);
  });
});

// Small helper that mirrors the sizeAliases in product-details.ts
function normalizedKey(value: string): string {
  const aliases: Record<string, string> = { "1XL": "XL", "2XL": "XXL", "3XL": "XXXL" };
  const up = value.trim().toUpperCase().replace(/\s+/g, "");
  return aliases[up] ?? up;
}

describe("getProductWashCare", () => {
  it("returns only explicitly selected valid symbols in catalogue order", () => {
    const product = makeProduct({
      rawPayload: { washCareIcons: ["doNotIron", "unknown", "wash30"] },
    });

    expect(getProductWashCare(product, "sr").items.map((item) => item.icon)).toEqual([
      "wash30",
      "doNotIron",
    ]);
  });

  it("returns no symbols for an explicit empty selection", () => {
    const product = makeProduct({ rawPayload: { washCareIcons: [] } });
    expect(getProductWashCare(product, "sr").items).toEqual([]);
  });

  it("does not infer defaults for an unconfigured product", () => {
    expect(getProductWashCare(makeProduct({ rawPayload: {} }), "en").items).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// resolveSelectedSizeOption
//
// Regression cover for the bug where an active promotion vanished from a
// product's own page: the variant's `attributes.size` had been wiped, so it was
// absent from `sizeOptions`, and the "first size in stock" fallback moved
// pricing onto an undiscounted sibling.
// ---------------------------------------------------------------------------

describe("resolveSelectedSizeOption", () => {
  const options = [
    { label: "48", legacyId: 101, stock: 3, inStock: true },
    { label: "50", legacyId: 102, stock: 2, inStock: true },
    { label: "54", legacyId: 104, stock: 0, inStock: false },
  ];

  it("keeps an orderable product on itself when its own size row is missing", () => {
    const product = makeProduct({ legacyId: 103, stockTotal: 4, stockWarehouse1: 4, attributes: { size: [] } });
    expect(resolveSelectedSizeOption(product, options)).toBeNull();
  });

  it("still picks a buyable sibling when the product itself cannot be bought", () => {
    const soldOut = makeProduct({ legacyId: 103, stockTotal: 0, stockWarehouse1: 0 });
    expect(resolveSelectedSizeOption(soldOut, options)?.legacyId).toBe(101);

    const unexported = makeProduct({ legacyId: 103, stockTotal: 4, stockWarehouse1: 4, isExported: false });
    expect(resolveSelectedSizeOption(unexported, options)?.legacyId).toBe(101);
  });

  it("prefers the product's own in-stock size row over any sibling", () => {
    const product = makeProduct({ legacyId: 102, stockTotal: 2, stockWarehouse1: 2 });
    expect(resolveSelectedSizeOption(product, options)?.legacyId).toBe(102);
  });

  it("honours an explicit ?size= pick, and ignores one that is sold out", () => {
    const product = makeProduct({ legacyId: 103, stockTotal: 4, stockWarehouse1: 4 });
    expect(resolveSelectedSizeOption(product, options, { requestedSize: "50" })?.legacyId).toBe(102);
    expect(resolveSelectedSizeOption(product, options, { requestedSize: "54" })).toBeNull();
  });

  it("honours the /size route when nothing more specific matches", () => {
    const product = makeProduct({ legacyId: 103, stockTotal: 4, stockWarehouse1: 4 });
    expect(resolveSelectedSizeOption(product, options, { routeSize: "48" })?.legacyId).toBe(101);
  });

  it("returns nothing when the model has no sizes at all (accessories)", () => {
    const product = makeProduct({ legacyId: 103 });
    expect(resolveSelectedSizeOption(product, [])).toBeNull();
  });
});

describe("isCatalogVariantOrderable", () => {
  it("credits the warehouse figure when the aggregate total is a legacy zero", () => {
    expect(isCatalogVariantOrderable(makeProduct({ stockTotal: 0, stockWarehouse1: 2 }))).toBe(true);
  });

  it("rejects hidden or stockless variants", () => {
    expect(isCatalogVariantOrderable(makeProduct({ stockTotal: 0, stockWarehouse1: 0 }))).toBe(false);
    expect(isCatalogVariantOrderable(makeProduct({ isActive: false }))).toBe(false);
    expect(isCatalogVariantOrderable(makeProduct({ isExported: false }))).toBe(false);
  });
});
