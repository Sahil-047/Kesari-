import assert from "node:assert/strict";
import test from "node:test";

// Exercise validation and persistence without connecting to a database.
process.env.MONGODB_URI ||= "mongodb://127.0.0.1:27017/kesari_test";
process.env.JWT_SECRET ||= "local-product-availability-test-secret";
process.env.STOREFRONT_URL = "";
process.env.REVALIDATE_SECRET = "";

const [
  { productSchemas },
  { default: ProductModel },
  { default: ProductUseCase },
  { default: StorefrontUseCase },
  { default: CategoryModel },
  { default: CollectionModel },
  { default: MediaModel },
  { default: TermModel },
  { default: ShopFiltersModel },
] = await Promise.all([
  import("../dist/validator/catalogueSchema.js"),
  import("../dist/model/product.model.js"),
  import("../dist/usecase/product/productUseCase.js"),
  import("../dist/usecase/storefront/storefrontUseCase.js"),
  import("../dist/model/category.model.js"),
  import("../dist/model/collection.model.js"),
  import("../dist/model/media.model.js"),
  import("../dist/model/term.model.js"),
  import("../dist/model/shopFilters.model.js"),
]);

const product = { name: "Sample dress", slug: "sample-dress", category: "000000000000000000000001", priceInr: 100 };

test("availability defaults to made to order and accepts an explicit null on creation", async () => {
  const defaultProduct = new ProductModel(await productSchemas.create.validate(product));
  assert.equal(defaultProduct.availability, "made-to-order");
  await defaultProduct.validate();

  const clearedProduct = new ProductModel(await productSchemas.create.validate({ ...product, availability: null }));
  await clearedProduct.validate();
  assert.equal(clearedProduct.toJSON().availability, null);
  await assert.rejects(productSchemas.update.validate({ availability: "invalid" }), { path: "availability" });
});

test("clearing availability on update persists null and allows a selection again", async (t) => {
  let stored = new ProductModel({ ...product, availability: "ready" }).toObject();
  t.mock.method(ProductModel.collection, "findOne", async () => stored);
  t.mock.method(ProductModel.collection, "findOneAndUpdate", async (_filter, update) => {
    assert.ok(!Object.hasOwn(update.$unset ?? {}, "availability"));
    stored = { ...stored, ...update.$set };
    return stored;
  });

  const cleared = await ProductUseCase.update(String(stored._id), await productSchemas.update.validate({ availability: null }));
  assert.equal(cleared.availability, null);
  assert.equal((await ProductUseCase.get(String(stored._id))).availability, null);

  await ProductUseCase.update(String(stored._id), await productSchemas.update.validate({ priceInr: 200 }));
  assert.equal(stored.availability, null);

  const selected = await ProductUseCase.update(String(stored._id), await productSchemas.update.validate({ availability: "made-to-order" }));
  assert.equal(selected.availability, "made-to-order");
});

test("the public catalogue preserves cleared availability and defaults missing legacy values", async (t) => {
  const find = (rows) => () => ({ sort: () => ({ lean: () => ({ exec: async () => rows }) }) });
  t.mock.method(CategoryModel, "find", find([{ _id: product.category, name: "Dresses", slug: "dresses" }]));
  t.mock.method(CollectionModel, "find", find([]));
  t.mock.method(TermModel, "find", find([]));
  t.mock.method(ShopFiltersModel, "findById", () => ({ lean: () => ({ exec: async () => null }) }));
  t.mock.method(MediaModel.collection, "find", () => ({ sort: () => ({ toArray: async () => [] }) }));
  t.mock.method(ProductModel, "find", find([
    { ...product, _id: "cleared", availability: null },
    { ...product, _id: "legacy" },
    { ...product, _id: "ready", availability: "ready" },
  ]));

  const catalogue = await StorefrontUseCase.catalogue();
  assert.deepEqual(catalogue.products.map((p) => p.availability), [null, "made-to-order", "ready"]);
});
