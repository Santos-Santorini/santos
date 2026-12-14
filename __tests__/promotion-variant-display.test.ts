/**
 * A promotion scoped to one legacyId has to be visible on that product's own
 * page. It was not: the admin editor had blanked the variant's `attributes.size`
 * (it sends `shoe: null` on every non-footwear save), so the variant never
 * appeared in `sizeOptions`, and the page's "first size still in stock" fallback
 * moved pricing onto an undiscounted sibling of the same SKU. The discount was
 * computed correctly and then thrown away one step before rendering.
 *
 * The sibling pages are intentionally unaffected: the rule names one legacyId.
 */

import { describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({
  unstable_cache: (fn: unknown) => fn,
  revalidateTag: () => {},
}));

import { applyPromotionRulesToProducts, type PromotionRule } from "@/lib/catalog/promotions";
import {
  getProductSizeOptions,
  resolveSelectedSizeOption,
} from "@/lib/storefront/product-details";
import { resolveSelectedVariantPrice, calcDiscountPercent } from "@/lib/catalog/pricing";
import type { CatalogProductView } from "@/lib/catalog/store";

const makeVariant = (
  legacyId: number,
  size: string[],
  stock: number,
): CatalogProductView => ({
  legacyId,
  sku: "133342",
  manufCode: "KARLO HC/1",
  ean: null,
  name: "KARLO HC/1 M.Odelo",
  nameEn: null,
  description: null,
  descriptionEn: null,
  specification: null,
  specificationEn: null,
  priceGross: 24900,
  priceFinalGross: 24900,
  taxPercent: 20,
  rebatePercent: 0,
  stockWarehouse1: stock,
  stockTotal: stock,
  brand: null,
  isActive: true,
  isExported: true,
  hiddenFromShop: false,
  ananasExport: false,
  landingFeatured: false,
  landingPriority: null,
  categories: [{ id: 289, name: "Odelo", path: ["Odeca", "Odelo"] }],
  coverImage: "/fajlovi/product/173.jpg",
  images: ["/fajlovi/product/173.jpg"],
  hasDirectMedia: true,
  videoUrl: null,
  attributes: { size },
  rawPayload: {},
});

const PROMOTED_ID = 13334256;

/** The variant an admin edited: its size attribute was wiped by that save. */
const promotedVariant = makeVariant(PROMOTED_ID, [], 4);

const catalog: CatalogProductView[] = [
  makeVariant(13334248, ["48"], 3),
  makeVariant(13334250, ["50"], 3),
  makeVariant(13334252, ["52"], 3),
  promotedVariant,
  makeVariant(13334258, ["58"], 3),
];

const rule: PromotionRule = {
  id: "promo_test",
  name: "tt2",
  isActive: true,
  scopeType: "product",
  scopeValues: [PROMOTED_ID],
  discountType: "percent",
  discountValue: 22,
  priority: 0,
  startAt: null,
  endAt: null,
  createdAt: "2026-12-14T06:15:30.922Z",
  updatedAt: "2026-12-14T06:15:30.922Z",
};

/** The detail page's chain, from catalog rows to the number it prints. */
const renderPrice = (legacyId: number) => {
  const priced = applyPromotionRulesToProducts(catalog, [rule]);
  const product = priced.find((item) => item.legacyId === legacyId)!;
  const sizeOptions = getProductSizeOptions(product, priced);
  const selectedSizeOption = resolveSelectedSizeOption(product, sizeOptions);
  const selectedProduct =
    (selectedSizeOption
      ? priced.find((variant) => variant.legacyId === selectedSizeOption.legacyId)
      : null) || product;
  const { priceGross, priceFinalGross } = resolveSelectedVariantPrice(
    selectedProduct,
    product,
    priced,
  );
  return {
    cartedLegacyId: selectedProduct.legacyId,
    priceGross,
    priceFinalGross,
    discountPercent: calcDiscountPercent(priceGross, priceFinalGross),
    sizeLabels: sizeOptions.map((option) => option.label),
  };
};

describe("promotion on a variant whose size attribute was wiped", () => {
  it("still applies the rule to the catalog row", () => {
    const priced = applyPromotionRulesToProducts(catalog, [rule]);
    const promoted = priced.find((item) => item.legacyId === PROMOTED_ID)!;
    expect(promoted.priceFinalGross).toBe(19422);
    expect(promoted.rebatePercent).toBe(22);
  });

  it("leaves the variant out of the size picker (the underlying data fault)", () => {
    const priced = applyPromotionRulesToProducts(catalog, [rule]);
    expect(renderPrice(PROMOTED_ID).sizeLabels).toEqual(["48", "50", "52", "58"]);
    expect(priced.find((item) => item.legacyId === PROMOTED_ID)!.attributes.size).toEqual([]);
  });

  it("prices and carts the promoted product itself, not a sibling", () => {
    const rendered = renderPrice(PROMOTED_ID);
    expect(rendered.cartedLegacyId).toBe(PROMOTED_ID);
    expect(rendered.priceGross).toBe(24900);
    expect(rendered.priceFinalGross).toBe(19422);
    expect(rendered.discountPercent).toBe(22);
  });

  it("does not leak the discount onto the siblings' own pages", () => {
    for (const siblingId of [13334248, 13334250, 13334252, 13334258]) {
      const rendered = renderPrice(siblingId);
      expect(rendered.cartedLegacyId).toBe(siblingId);
      expect(rendered.priceFinalGross).toBe(24900);
      expect(rendered.discountPercent).toBe(0);
    }
  });

  it("still quotes a buyable sibling when the promoted variant is sold out", () => {
    const soldOut = [
      ...catalog.filter((item) => item.legacyId !== PROMOTED_ID),
      makeVariant(PROMOTED_ID, [], 0),
    ];
    const priced = applyPromotionRulesToProducts(soldOut, [rule]);
    const product = priced.find((item) => item.legacyId === PROMOTED_ID)!;
    const selected = resolveSelectedSizeOption(product, getProductSizeOptions(product, priced));
    expect(selected?.legacyId).toBe(13334248);
  });
});
