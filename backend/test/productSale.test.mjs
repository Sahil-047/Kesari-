import assert from "node:assert/strict";
import { test } from "node:test";
import { salePriceOf, saleProblem, sellingPrice } from "../dist/util/helper/salePrice.js";

test("a sale price counts only while the product is on sale", () => {
  assert.equal(sellingPrice(true, { priceInr: 1000, salePriceInr: 800 }), 800);
  assert.equal(sellingPrice(false, { priceInr: 1000, salePriceInr: 800 }), 1000);
  assert.equal(salePriceOf(false, { priceInr: 1000, salePriceInr: 800 }), 0);
});

test("on sale without a usable sale price keeps the price", () => {
  for (const salePriceInr of [undefined, 0, 1000, 1200]) assert.equal(sellingPrice(true, { priceInr: 1000, salePriceInr }), 1000);
  assert.equal(sellingPrice(true, { priceInr: 0, salePriceInr: 500 }), 0);
});

test("a sale price must be lower than the price, for options too", () => {
  assert.equal(saleProblem({ onSale: true, priceInr: 1000, salePriceInr: 999 }), null);
  assert.match(saleProblem({ onSale: true, priceInr: 1000, salePriceInr: 1000 }), /lower/);
  assert.match(saleProblem({ onSale: true, priceInr: 0, priceOptions: [{ label: "With blouse", priceInr: 500, salePriceInr: 600 }] }), /With blouse/);
  assert.equal(saleProblem({ onSale: false, priceInr: 1000, salePriceInr: 2000 }), null);
});
