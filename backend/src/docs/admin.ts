/**
 * @openapi
 * tags:
 *   - name: Studio
 *     description: Kesari Studio (CMS). Every route needs a Bearer token; RBAC decides the rest.
 *
 * /admin/products:
 *   get:
 *     tags: [Studio]
 *     summary: Every product, inactive included
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: status, schema: { type: string, enum: [active, draft, archived] } }
 *       - { in: query, name: search, description: "Every word must match the name, code, slug, or a tag", schema: { type: string } }
 *       - { in: query, name: tag, description: Exact internal tag, schema: { type: string, maxLength: 40 } }
 *       - { in: query, name: tags, description: "Several exact tags; products must have all of them", schema: { type: array, items: { type: string, maxLength: 40 } } }
 *       - { in: query, name: newArrival, schema: { type: boolean } }
 *       - { in: query, name: minPrice, schema: { type: integer, minimum: 0 } }
 *       - { in: query, name: maxPrice, schema: { type: integer, minimum: 0 } }
 *     responses:
 *       200: { description: "A page of products, each with its internal tags array" }
 *   post:
 *     tags: [Studio]
 *     summary: Create a product (slug generated from the name when omitted)
 *     description: Accepts an optional tags array of strings up to 40 characters each. Tags default to an empty array.
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       201: { description: Created }
 *
 * /admin/products/tags:
 *   get:
 *     tags: [Studio]
 *     summary: Suggest existing internal product tags
 *     description: Requires catalogue view permission. Returns up to 20 distinct tags in alphabetical order.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: q, description: Literal tag prefix, schema: { type: string, maxLength: 40 } }
 *     responses:
 *       200: { description: "Success envelope with data.tags as an array of strings" }
 *
 * /admin/products/tags/all:
 *   get:
 *     tags: [Studio]
 *     summary: Every tag in use, with its number of products
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: "Array of { name, products }, A to Z" }
 *
 * /admin/products/tags/rename:
 *   post:
 *     tags: [Studio]
 *     summary: Rename a tag on every product (merges into an existing tag)
 *     description: Body is { from, to }. Requires catalogue edit permission.
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: "data.updated is the number of products changed" }
 *
 * /admin/products/tags/delete:
 *   post:
 *     tags: [Studio]
 *     summary: Take a tag off every product
 *     description: Body is { tag }. Requires catalogue edit permission.
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: "data.updated is the number of products changed" }
 *
 * /admin/products/filters:
 *   get:
 *     tags: [Studio]
 *     summary: The shop's filters, each a heading with product tags
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: "data.filters is an array of { name, tags } in the order shown" }
 *   put:
 *     tags: [Studio]
 *     summary: Save the shop's filters
 *     description: Body is { filters }. Replaces the list. Only tags in it are sent to the website. Requires catalogue edit permission.
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: "The saved list" }
 *
 * /admin/products/bulk-tags:
 *   post:
 *     tags: [Studio]
 *     summary: Add or remove tags on selected products
 *     description: Requires catalogue edit permission.
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [ids, operation, tags]
 *             properties:
 *               ids: { type: array, minItems: 1, maxItems: 200, items: { type: string } }
 *               operation: { type: string, enum: [add, remove] }
 *               tags: { type: array, minItems: 1, items: { type: string, minLength: 1, maxLength: 40 } }
 *     responses:
 *       200: { description: "Success envelope with data.requested, data.matched, and data.changed product counts" }
 *
 * /admin/products/{id}:
 *   parameters: [{ in: path, name: id, required: true, schema: { type: string } }]
 *   get: { tags: [Studio], summary: One product, security: [{ bearerAuth: [] }], responses: { 200: { description: OK } } }
 *   patch:
 *     tags: [Studio]
 *     summary: Update a product
 *     description: Omit tags to preserve existing assignments, or send an empty tags array to clear them.
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: OK }
 *   delete: { tags: [Studio], summary: Delete a product, security: [{ bearerAuth: [] }], responses: { 204: { description: Deleted } } }
 *
 * /admin/enquiries:
 *   get: { tags: [Studio], summary: Enquiries, security: [{ bearerAuth: [] }], responses: { 200: { description: OK } } }
 *
 * /admin/enquiries/{id}:
 *   parameters: [{ in: path, name: id, required: true, schema: { type: string } }]
 *   patch: { tags: [Studio], summary: Status and internal note, security: [{ bearerAuth: [] }], responses: { 200: { description: OK } } }
 *   delete: { tags: [Studio], summary: Delete an enquiry, security: [{ bearerAuth: [] }], responses: { 204: { description: Deleted } } }
 *
 * /admin/media:
 *   get: { tags: [Studio], summary: "Media library; paging=cursor with after/before walks it by cursor", security: [{ bearerAuth: [] }], responses: { 200: { description: OK } } }
 *   post:
 *     tags: [Studio]
 *     summary: Upload a file to S3
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file: { type: string, format: binary }
 *               alt: { type: string }
 *               folder: { type: string, example: products/soft-ivory }
 *     responses:
 *       201: { description: Created }
 *
 * /admin/media/{id}:
 *   parameters: [{ in: path, name: id, required: true, schema: { type: string } }]
 *   patch: { tags: [Studio], summary: Update alt text, security: [{ bearerAuth: [] }], responses: { 200: { description: OK } } }
 *   delete: { tags: [Studio], summary: Delete from S3 and the library, security: [{ bearerAuth: [] }], responses: { 204: { description: Deleted } } }
 *
 * /admin/pages:
 *   get: { tags: [Studio], summary: Every editable page and its status, security: [{ bearerAuth: [] }], responses: { 200: { description: OK } } }
 *
 * /admin/pages/{slug}:
 *   parameters: [{ in: path, name: slug, required: true, schema: { type: string } }]
 *   get: { tags: [Studio], summary: Editor view (draft and published), security: [{ bearerAuth: [] }], responses: { 200: { description: OK } } }
 *   put: { tags: [Studio], summary: "Save the draft: { content }", security: [{ bearerAuth: [] }], responses: { 200: { description: OK } } }
 *
 * /admin/pages/{slug}/publish:
 *   parameters: [{ in: path, name: slug, required: true, schema: { type: string } }]
 *   post: { tags: [Studio], summary: Publish the draft, security: [{ bearerAuth: [] }], responses: { 200: { description: OK } } }
 *
 * /admin/orders:
 *   get: { tags: [Studio], summary: Orders, security: [{ bearerAuth: [] }], responses: { 200: { description: OK } } }
 *   post: { tags: [Studio], summary: Record a sale, security: [{ bearerAuth: [] }], responses: { 201: { description: Created } } }
 *
 * /admin/orders/{id}:
 *   parameters: [{ in: path, name: id, required: true, schema: { type: string } }]
 *   patch: { tags: [Studio], summary: Update an order (totals recomputed), security: [{ bearerAuth: [] }], responses: { 200: { description: OK } } }
 *   delete: { tags: [Studio], summary: Delete an order, security: [{ bearerAuth: [] }], responses: { 204: { description: Deleted } } }
 *
 * /admin/analytics/sales:
 *   get:
 *     tags: [Studio]
 *     summary: Sales dashboard
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: query, name: range, schema: { type: string, enum: [7d, 30d, 90d, 12m] } }]
 *     responses:
 *       200: { description: OK }
 *
 * /admin/users:
 *   get: { tags: [Studio], summary: The team (admin only), security: [{ bearerAuth: [] }], responses: { 200: { description: OK } } }
 *   post: { tags: [Studio], summary: Add a member (admin only), security: [{ bearerAuth: [] }], responses: { 201: { description: Created } } }
 *
 * /admin/users/{id}:
 *   parameters: [{ in: path, name: id, required: true, schema: { type: string } }]
 *   patch: { tags: [Studio], summary: Update a member (keeps one active admin), security: [{ bearerAuth: [] }], responses: { 200: { description: OK } } }
 *   delete: { tags: [Studio], summary: Remove a member, security: [{ bearerAuth: [] }], responses: { 204: { description: Deleted } } }
 */
export {};
