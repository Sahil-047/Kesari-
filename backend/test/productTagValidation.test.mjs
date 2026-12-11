import assert from "node:assert/strict";
import { describe, it } from "node:test";

// The validators load shared config but these tests never connect to a database.
process.env.MONGODB_URI ||= "mongodb://127.0.0.1:27017/kesari_test";
process.env.JWT_SECRET ||= "local-product-tag-validation-test-secret";

const { bulkProductTagsSchema, listProductsSchema, productSchemas, productTagSuggestionsSchema } =
  await import("../dist/validator/catalogueSchema.js");

const id = "000000000000000000000001";

describe("product tag fields", () => {
  it("normalizes tag casing and whitespace while preserving punctuation and non-Latin text", async () => {
    const input = { tags: ["  Festive   Édit  ", " शादी  [2026] "] };

    const result = await productSchemas.update.validate(input);

    assert.deepEqual(result.tags, ["festive édit", "शादी [2026]"]);
  });

  it("leaves tags absent when PATCH omits the field", async () => {
    const result = await productSchemas.update.validate({ priceInr: 100 });

    assert.deepEqual(result, { priceInr: 100 });
  });

  it("preserves an explicit empty array so PATCH can clear tags", async () => {
    const result = await productSchemas.update.validate({ tags: [] });

    assert.deepEqual(result, { tags: [] });
  });

  const validTags = [
    ["one character", "a"],
    ["39 characters", "a".repeat(39)],
    ["40 characters", "a".repeat(40)],
  ];

  for (const [label, tag] of validTags) {
    it(`accepts a tag with ${label} after trimming`, async () => {
      const result = await productSchemas.update.validate({ tags: [` ${tag} `] });

      assert.deepEqual(result.tags, [tag]);
    });
  }

  const invalidTags = [
    ["a null array", null, "tags"],
    ["a string in place of the array", "festive", "tags"],
    ["a numeric tag", [3], "tags[0]"],
    ["a null tag", [null], "tags[0]"],
    ["an empty tag", [""], "tags[0]"],
    ["a whitespace-only tag", [" "], "tags[0]"],
    ["a 41-character tag", ["a".repeat(41)], "tags[0]"],
  ];

  for (const [label, tags, path] of invalidTags) {
    it(`rejects ${label} at ${path}`, async () => {
      await assert.rejects(productSchemas.update.validate({ tags }), { name: "ValidationError", path });
    });
  }
});

describe("bulk product tag requests", () => {
  const validRequest = { ids: [id], operation: "add", tags: ["festive édit"] };

  it("normalizes tags in an add request", async () => {
    const result = await bulkProductTagsSchema.validate({ ...validRequest, tags: ["  Festive   Édit  "] });

    assert.deepEqual(result, validRequest);
  });

  it("accepts a remove request with one selected product", async () => {
    const input = { ...validRequest, operation: "remove" };
    const result = await bulkProductTagsSchema.validate(input);

    assert.deepEqual(result, input);
  });

  const selectedIds = (count) =>
    Array.from({ length: count }, (_, index) => (index + 1).toString(16).padStart(24, "0"));

  for (const count of [199, 200]) {
    it(`accepts ${count} selected products`, async () => {
      const input = { ...validRequest, ids: selectedIds(count) };
      const result = await bulkProductTagsSchema.validate(input);

      assert.deepEqual(result.ids, input.ids);
    });
  }

  const invalidRequests = [
    ["zero selected products", { ids: [] }, "ids"],
    ["201 selected products", { ids: selectedIds(201) }, "ids"],
    ["an invalid product ID", { ids: ["missing"] }, "ids[0]"],
    ["an unsupported operation", { operation: "replace" }, "operation"],
    ["an empty tag selection", { tags: [] }, "tags"],
  ];

  for (const [label, override, path] of invalidRequests) {
    it(`rejects ${label} at ${path}`, async () => {
      const input = { ...validRequest, ...override };

      await assert.rejects(bulkProductTagsSchema.validate(input), { name: "ValidationError", path });
    });
  }
});

describe("tag query fields", () => {
  it("normalizes an exact tag filter", async () => {
    const result = await listProductsSchema.validate({ tag: "  Festive   Édit  " });

    assert.equal(result.tag, "festive édit");
  });

  it("rejects an exact filter containing only whitespace", async () => {
    await assert.rejects(listProductsSchema.validate({ tag: "  " }), { name: "ValidationError", path: "tag" });
  });

  it("normalizes a suggestion prefix", async () => {
    const result = await productTagSuggestionsSchema.validate({ q: "  Festive   É " });

    assert.deepEqual(result, { q: "festive é" });
  });

  it("permits an omitted suggestion prefix", async () => {
    const result = await productTagSuggestionsSchema.validate({});

    assert.deepEqual(result, {});
  });
});
