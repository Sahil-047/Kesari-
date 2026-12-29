import { revalidateStorefront } from "../../lib/storefront/revalidate.js";
import ShopFiltersModel, { SHOP_FILTERS_ID } from "../../model/shopFilters.model.js";
import { CacheTag } from "../../util/enum/catalogue.enum.js";
import { assertUnchanged } from "../../util/helper/unchanged.js";
import type { IShopFilter } from "../../util/interface/catalogue.interface.js";
import type { ShopFiltersInput } from "../../validator/catalogueSchema.js";

/** Which product tags customers can filter the shop by, under which headings and in which order. */
class ShopFilterUseCase {
  async get() {
    const saved = await ShopFiltersModel.findById(SHOP_FILTERS_ID).lean().exec();
    return { filters: saved?.filters ?? [], updatedAt: saved?.updatedAt ?? null };
  }

  async save({ filters }: ShopFiltersInput, baseVersion?: string) {
    assertUnchanged(baseVersion, (await this.get()).updatedAt ?? undefined, "list of filters");
    await this.write(filters);
    return this.get();
  }

  /** A renamed tag keeps its place; one merged into a tag that is already a filter gives it up. */
  async renameTag(from: string, to: string) {
    await this.edit(from, (tags, taken) => (taken.has(to) ? tags.filter((t) => t !== from) : tags.map((t) => (t === from ? to : t))));
  }

  async removeTag(tag: string) {
    await this.edit(tag, (tags) => tags.filter((t) => t !== tag));
  }

  private async edit(tag: string, change: (tags: string[], taken: Set<string>) => string[]) {
    const { filters } = await this.get();
    const taken = new Set(filters.flatMap((f) => f.tags));
    if (taken.has(tag)) await this.write(filters.map((f) => ({ name: f.name, tags: change(f.tags, taken) })));
  }

  private async write(filters: IShopFilter[]) {
    await ShopFiltersModel.updateOne({ _id: SHOP_FILTERS_ID }, { $set: { filters } }, { upsert: true }).exec();
    revalidateStorefront(CacheTag.CATALOGUE);
  }
}

export default new ShopFilterUseCase();
