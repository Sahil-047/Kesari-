import assert from "node:assert/strict";
import test from "node:test";

// These checks exercise the product schema and API mapping without a database connection.
process.env.MONGODB_URI ||= "mongodb://127.0.0.1:27017/kesari_test";
process.env.JWT_SECRET ||= "local-product-craftsmanship-test-secret";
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
const craftsmanship = "  Handcrafted in  raw silk.\n\n\n  • Embroidery\n\t• Hand finishing\n";

test("product creation preserves craftsmanship whitespace and defaults omitted text to empty", async () => {
  const input = await productSchemas.create.validate({ ...product, craftsmanship });
  const created = new ProductModel(input);
  await created.validate();
  assert.equal(created.toJSON().craftsmanship, craftsmanship);
  assert.equal(new ProductModel(product).craftsmanship, "");
  await assert.rejects(productSchemas.update.validate({ craftsmanship: "a".repeat(4001) }), { path: "craftsmanship" });
});

test("editing, reloading and clearing craftsmanship preserves the submitted text", async (t) => {
  let stored = new ProductModel(product).toObject();
  t.mock.method(ProductModel.collection, "findOne", async () => stored);
  t.mock.method(ProductModel.collection, "findOneAndUpdate", async (_filter, update) => {
    stored = { ...stored, ...update.$set };
    return stored;
  });

  const id = String(stored._id);
  const updated = await ProductUseCase.update(id, await productSchemas.update.validate({ craftsmanship }));
  assert.equal(updated.craftsmanship, craftsmanship);
  assert.equal((await ProductUseCase.get(id)).craftsmanship, craftsmanship);

  await ProductUseCase.update(id, await productSchemas.update.validate({ priceInr: 200 }));
  assert.equal(stored.craftsmanship, craftsmanship);

  const cleared = await ProductUseCase.update(id, await productSchemas.update.validate({ craftsmanship: "" }));
  assert.equal(cleared.craftsmanship, "");
  assert.equal((await ProductUseCase.get(id)).craftsmanship, "");
});

test("the public catalogue preserves formatting and handles products created before craftsmanship existed", async (t) => {
  const find = (rows) => () => ({ sort: () => ({ lean: () => ({ exec: async () => rows }) }) });
  t.mock.method(CategoryModel, "find", find([{ _id: product.category, name: "Dresses", slug: "dresses" }]));
  t.mock.method(CollectionModel, "find", find([]));
  t.mock.method(TermModel, "find", find([]));
  t.mock.method(ShopFiltersModel, "findById", () => ({ lean: () => ({ exec: async () => null }) }));
  t.mock.method(MediaModel.collection, "find", () => ({ sort: () => ({ toArray: async () => [] }) }));
  t.mock.method(ProductModel, "find", find([
    { ...product, _id: "formatted", craftsmanship },
    { ...product, _id: "legacy" },
  ]));

  const catalogue = await StorefrontUseCase.catalogue();
  assert.deepEqual(catalogue.products.map((p) => p.craftsmanship), [craftsmanship, ""]);
});
