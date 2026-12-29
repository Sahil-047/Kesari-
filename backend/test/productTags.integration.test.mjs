import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { after, before, describe, it } from "node:test";
import express from "express";
import mongoose from "mongoose";

// Run after npm run build with KESARI_PRODUCT_TAGS_INTEGRATION=1.
// This uses loopback MongoDB and leaves fixtures in a fresh database for inspection.
const enabled = process.env.KESARI_PRODUCT_TAGS_INTEGRATION === "1";
const products = "/admin/products";

describe("product tag API with MongoDB", { skip: !enabled && "Set KESARI_PRODUCT_TAGS_INTEGRATION=1 to use local MongoDB" }, () => {
  let server;
  let baseUrl;
  let token;
  let category;
  let ProductModel;
  let RolePermissions;

  before(async (suite) => {
    const database = `kesari_tags_test_${randomBytes(8).toString("hex")}`;
    process.env.MONGODB_URI = `mongodb://127.0.0.1:27017/${database}`;
    process.env.JWT_SECRET = "local-product-tag-integration-test-secret";
    process.env.STOREFRONT_URL = "";
    process.env.REVALIDATE_SECRET = "";

    const { default: productRouter } = await import("../dist/routes/product/index.js");
    const { default: CategoryModel } = await import("../dist/model/category.model.js");
    const { default: UserModel } = await import("../dist/model/user.model.js");
    const { errorHandler } = await import("../dist/middleware/errorHandler.js");
    const { signToken } = await import("../dist/util/helper/jwt.js");
    ({ default: ProductModel } = await import("../dist/model/product.model.js"));
    ({ RolePermissions } = await import("../dist/util/enum/permission.enum.js"));
    await import("../dist/lib/mongoose/index.js");

    await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 3000 });
    suite.diagnostic(`MongoDB fixture database ${database}`);
    await ProductModel.init();
    category = await CategoryModel.create({ name: "Occasionwear", slug: "occasionwear" });
    const editor = await UserModel.create({
      name: "Tag tester",
      email: "tags@example.invalid",
      role: "editor",
      passwordHash: "fixture",
    });
    token = signToken({ id: editor.id, email: editor.email, role: editor.role });

    const app = express();
    app.use(express.json());
    app.use("/api", productRouter);
    app.use(errorHandler);
    server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    baseUrl = `http://127.0.0.1:${server.address().port}/api`;
  });

  after(async () => {
    try {
      if (server?.listening) await new Promise((resolve) => server.close(resolve));
    } finally {
      await mongoose.disconnect();
    }
  });

  async function request(path, { method = "GET", payload, status = 200, authenticated = true } = {}) {
    const response = await fetch(baseUrl + path, {
      method,
      headers: {
        ...(authenticated && { authorization: `Bearer ${token}` }),
        ...(payload !== undefined && { "content-type": "application/json" }),
      },
      body: payload === undefined ? undefined : JSON.stringify(payload),
      signal: AbortSignal.timeout(5000),
    });
    const body = await response.json();
    assert.equal(response.status, status, JSON.stringify(body));
    return body;
  }

  async function createProduct(name, tags, status = "draft") {
    const { data } = await request(products, {
      method: "POST",
      status: 201,
      payload: { name, tags, status, category: category.id, priceInr: 100 },
    });
    return data;
  }

  const bulk = (ids, operation, tags, options = {}) =>
    request(`${products}/bulk-tags`, { ...options, method: "POST", payload: { ids, operation, tags } });

  it("copies normalized, deduplicated tags and allows the copy to be cleared independently", async () => {
    const original = await createProduct("Sample dress", ["  Sample   Rack ", "sample rack", "[internal]"], "archived");

    const { data: duplicate } = await request(`${products}/${original.id}/duplicate`, { method: "POST", status: 201 });
    const { data: cleared } = await request(`${products}/${duplicate.id}`, { method: "PATCH", payload: { tags: [] } });

    assert.equal(duplicate.status, "draft");
    assert.deepEqual(duplicate.tags, ["sample rack", "[internal]"]);
    assert.deepEqual(cleared.tags, []);
    assert.deepEqual((await request(`${products}/${original.id}`)).data.tags, ["sample rack", "[internal]"]);
  });

  it("reports real bulk changes and preserves other tags across add and remove retries", async () => {
    const alreadyTagged = await createProduct("Pleated skirt", ["bulk edit", "keep this"]);
    const untagged = await createProduct("Draped skirt", []);
    const unchecked = await createProduct("Linen skirt", ["unchecked"]);
    const missingId = String(new mongoose.Types.ObjectId());
    const ids = [alreadyTagged.id, untagged.id, missingId, untagged.id];

    const added = await bulk(ids, "add", [" Bulk Edit "]);
    const repeatedAdd = await bulk(ids, "add", ["bulk edit"]);
    const removed = await bulk(ids, "remove", ["bulk edit"]);
    const repeatedRemove = await bulk(ids, "remove", ["bulk edit"]);

    assert.deepEqual(added.data, { requested: 3, matched: 2, changed: 1 });
    assert.deepEqual(repeatedAdd.data, { requested: 3, matched: 2, changed: 0 });
    assert.deepEqual(removed.data, { requested: 3, matched: 2, changed: 2 });
    assert.deepEqual(repeatedRemove.data, { requested: 3, matched: 2, changed: 0 });
    assert.deepEqual((await request(`${products}/${alreadyTagged.id}`)).data.tags, ["keep this"]);
    assert.deepEqual((await request(`${products}/${unchecked.id}`)).data.tags, ["unchecked"]);
  });

  it("preserves concurrent tag additions through a PATCH that omits tags", async () => {
    const id = new mongoose.Types.ObjectId();
    const craft = new mongoose.Types.ObjectId();
    await ProductModel.collection.insertOne({
      _id: id, name: "Legacy coat", slug: "legacy-coat", category: category._id, crafts: [craft], priceInr: 100,
    });

    await Promise.all([bulk([id], "add", ["winter edit"]), bulk([id], "add", ["spring edit"])]);
    const { data } = await request(`${products}/${id}`, { method: "PATCH", payload: { priceInr: 125 } });

    assert.equal(data.priceInr, 125);
    assert.deepEqual(data.crafts, [String(craft)]);
    assert.deepEqual(new Set(data.tags), new Set(["winter edit", "spring edit"]));
  });

  it("rejects an invalid bulk request before applying any tags", async () => {
    const item = await createProduct("Twill trousers", ["existing"]);

    const { error } = await bulk([item.id], "add", ["valid tag", " "], { status: 400 });

    assert.deepEqual(error.details.map(({ path }) => path), ["tags[1]"]);
    assert.deepEqual((await request(`${products}/${item.id}`)).data.tags, ["existing"]);
  });

  it("combines partial search and exact tag filters with cursor pagination", async () => {
    const firstMatch = await createProduct("Satin blouse", ["shoot queue"]);
    const secondMatch = await createProduct("Silk blouse", ["shoot queue"]);
    const extendedMatch = await createProduct("Linen blouse", ["shoot queue archive"], "archived");
    const query = new URLSearchParams({ search: "shoot", tag: "shoot queue", limit: "1", category: category.id });

    const partial = await request(`${products}?search=shoot`);
    const firstPage = await request(`${products}?${query}`);
    assert.ok(firstPage.meta.nextCursor);
    query.set("after", firstPage.meta.nextCursor);
    const secondPage = await request(`${products}?${query}`);

    assert.deepEqual(new Set(partial.data.map(({ id }) => id)), new Set([firstMatch.id, secondMatch.id, extendedMatch.id]));
    assert.equal(firstPage.meta.total, 2);
    assert.equal(secondPage.meta.nextCursor, null);
    assert.equal(firstPage.data.length, 1);
    assert.equal(secondPage.data.length, 1);
    assert.deepEqual(new Set([firstPage.data[0].id, secondPage.data[0].id]), new Set([firstMatch.id, secondMatch.id]));
  });

  it("omits an unused tag from suggestions and treats special characters literally", async () => {
    const item = await createProduct("Sleeveless vest", ["[suggestion]", "other suggestion"]);
    const path = `${products}/tags?q=%5Bsuggest`;

    const before = await request(path);
    await bulk([item.id], "remove", ["[suggestion]"]);
    const after = await request(path);

    assert.deepEqual(before.data.tags, ["[suggestion]"]);
    assert.deepEqual(after.data.tags, []);
  });

  it("requires view permission for suggestions and edit permission for bulk writes", async () => {
    const item = await createProduct("Embroidered jacket", []);
    await request(`${products}/tags`, { authenticated: false, status: 401 });
    await bulk([item.id], "add", ["restricted"], { authenticated: false, status: 401 });

    const original = RolePermissions.editor.CATALOGUE;
    try {
      RolePermissions.editor.CATALOGUE = [];
      await request(`${products}/tags`, { status: 403 });
      RolePermissions.editor.CATALOGUE = ["view"];
      await request(`${products}/tags`);
      await bulk([item.id], "add", ["restricted"], { status: 403 });
    } finally {
      RolePermissions.editor.CATALOGUE = original;
    }
    assert.deepEqual((await request(`${products}/${item.id}`)).data.tags, []);
  });

  it("exposes the published product through the public API while keeping its tags private", async () => {
    const internalTag = "private shop-floor reference";
    const item = await createProduct("Printed tunic", [internalTag], "active");

    const { data } = await request("/storefront/catalogue", { authenticated: false });
    const visible = data.products.find(({ slug }) => slug === item.slug);

    assert.ok(visible);
    assert.equal(Object.hasOwn(visible, "tags"), false);
    assert.equal(JSON.stringify(data).includes(internalTag), false);
  });

  it("shows customers only the tags chosen as filters, and follows renamed and deleted tags", async () => {
    const filters = `${products}/filters`;
    const save = (list, options = {}) => request(filters, { method: "PUT", payload: { filters: list }, ...options });
    const piece = await createProduct("Filter lehenga", ["evening", "bridal party", "supplier x"], "active");
    const shop = async () => {
      const { data } = await request("/storefront/catalogue", { authenticated: false });
      return { filters: data.filters, tags: data.products.find((p) => p.slug === piece.slug).filterTags, all: JSON.stringify(data) };
    };

    assert.deepEqual((await request(filters)).data.filters, []);
    await request(filters, { authenticated: false, status: 401 });
    const { data: first } = await save([{ name: " Occasion ", tags: ["  Evening ", "bridal party"] }, { name: "Work", tags: [] }]);
    assert.deepEqual(first.filters, [{ name: "Occasion", tags: ["evening", "bridal party"] }, { name: "Work", tags: [] }]);
    const chosen = await shop();
    assert.deepEqual(chosen.filters, first.filters);
    assert.deepEqual(chosen.tags, ["evening", "bridal party"]);
    assert.equal(chosen.all.includes("supplier x"), false);

    // A renamed tag keeps its place; one merged into another filter's tag is listed once; a deleted one goes.
    await request(`${products}/tags/rename`, { method: "POST", payload: { from: "evening", to: "night" } });
    assert.deepEqual((await shop()).filters[0].tags, ["night", "bridal party"]);
    await request(`${products}/tags/rename`, { method: "POST", payload: { from: "night", to: "bridal party" } });
    assert.deepEqual((await shop()).filters[0].tags, ["bridal party"]);
    await request(`${products}/tags/delete`, { method: "POST", payload: { tag: "bridal party" } });
    const after = await shop();
    assert.deepEqual([after.filters[0].tags, after.tags], [[], []]);

    await save([{ name: "", tags: [] }], { status: 400 });
    await save([{ name: "A", tags: ["x"] }, { name: "a", tags: [] }], { status: 400 });
    await save([{ name: "A", tags: ["x"] }, { name: "B", tags: ["X "] }], { status: 400 });
  });
});
