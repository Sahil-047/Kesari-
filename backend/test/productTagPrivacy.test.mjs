import assert from "node:assert/strict";
import test from "node:test";

process.env.MONGODB_URI ||= "mongodb://127.0.0.1:27017/kesari_test";
process.env.JWT_SECRET ||= "local-product-tag-privacy-test-secret";

const [
  { default: StorefrontUseCase },
  { default: CategoryModel },
  { default: CollectionModel },
  { default: MediaModel },
  { default: ProductModel },
  { default: TermModel },
  { default: ShopFiltersModel },
] = await Promise.all([
  import("../dist/usecase/storefront/storefrontUseCase.js"),
  import("../dist/model/category.model.js"),
  import("../dist/model/collection.model.js"),
  import("../dist/model/media.model.js"),
  import("../dist/model/product.model.js"),
  import("../dist/model/term.model.js"),
  import("../dist/model/shopFilters.model.js"),
]);

const catalogueWith = (t, { tags, filters }) => {
  const find = (rows) => () => ({ sort: () => ({ lean: () => ({ exec: async () => rows }) }) });
  t.mock.method(CategoryModel, "find", find([{ _id: "category", name: "Occasionwear", slug: "occasionwear" }]));
  t.mock.method(CollectionModel, "find", find([]));
  t.mock.method(TermModel, "find", find([]));
  t.mock.method(MediaModel.collection, "find", () => ({ sort: () => ({ toArray: async () => [] }) }));
  t.mock.method(ProductModel, "find", find([{
    _id: "product",
    name: "Lehenga",
    slug: "lehenga",
    category: "category",
    tags,
  }]));
  t.mock.method(ShopFiltersModel, "findById", () => ({ lean: () => ({ exec: async () => (filters ? { filters } : null) }) }));
  return StorefrontUseCase.catalogue();
};

test("the public catalogue omits internal tags from visible products", async (t) => {
  const catalogue = await catalogueWith(t, { tags: ["internal-merchandising-code"] });
  assert.deepEqual(catalogue.products.map((product) => product.slug), ["lehenga"]);
  assert.equal(Object.hasOwn(catalogue.products[0], "tags"), false);
  assert.equal(JSON.stringify(catalogue).includes("internal-merchandising-code"), false);
});

test("the public catalogue shows only the tags chosen as filters", async (t) => {
  const filters = [{ name: "Occasion", tags: ["festive", "bridal"] }];
  const catalogue = await catalogueWith(t, { tags: ["internal-merchandising-code", "festive"], filters });
  assert.deepEqual(catalogue.filters, filters);
  assert.deepEqual(catalogue.products[0].filterTags, ["festive"]);
  assert.equal(JSON.stringify(catalogue).includes("internal-merchandising-code"), false);
});
