import { trusted } from "mongoose";
import CounterModel from "../../model/counter.model.js";
import OrderModel from "../../model/order.model.js";
import { OrderStatusEnum, PaymentStatusEnum } from "../../util/enum/order.enum.js";
import CustomError from "../../util/helper/customError.js";
import { paginate } from "../../util/helper/paginate.js";
import { searchFilter } from "../../util/helper/regex.js";
import type {
  CreateOrderInput,
  CreateOrderRequestInput,
  ListOrdersQuery,
  UpdateOrderInput,
} from "../../validator/orderSchema.js";
import type { IProduct } from "../../util/interface/catalogue.interface.js";
import type { IStockHold } from "../../util/interface/house.interface.js";
import { sellingPrice } from "../../util/helper/salePrice.js";
import ProductUseCase, { stockShortage } from "../product/productUseCase.js";

type Line = { priceInr: number; quantity: number };

function totals(items: Line[], discountInr: number) {
  const subtotalInr = items.reduce((sum, i) => sum + i.priceInr * i.quantity, 0);
  return { subtotalInr, totalInr: Math.max(0, subtotalInr - discountInr) };
}

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/** A discount can't be more than the pieces, and nobody pays more than the total. */
function assertAmounts(subtotalInr: number, discountInr: number, totalInr: number, paidInr: number) {
  if (discountInr > subtotalInr) {
    throw new CustomError(`The discount (${inr(discountInr)}) is more than the pieces add up to (${inr(subtotalInr)}).`);
  }
  if (paidInr > totalInr) {
    throw new CustomError(`Paid so far (${inr(paidInr)}) is more than the order total (${inr(totalInr)}).`);
  }
}

/**
 * Phone numbers are saved as typed ("+91 90000 00000"): a search of digits
 * matches them whatever spaces, dashes or brackets sit between.
 */
function phoneSearch(term: string) {
  const digits = term.replace(/\D/g, "");
  if (digits.length < 4 || !/^[\d\s+()-]+$/.test(term)) return [];
  return [{ "customer.phone": trusted({ $regex: digits.split("").join("\\D*") }) }];
}

/** Staff can set it explicitly; otherwise it follows the amounts. */
function paymentStatusFor(total: number, paid: number, explicit?: string): PaymentStatusEnum {
  if (explicit) return explicit as PaymentStatusEnum;
  if (total > 0 && paid >= total) return PaymentStatusEnum.PAID;
  return paid > 0 ? PaymentStatusEnum.PARTIAL : PaymentStatusEnum.UNPAID;
}

/**
 * The bag only takes sized pieces, in a size that is in stock (as the product page
 * allows); custom sizes and pieces sold without sizes are arranged by enquiry.
 */
function assertInStock(product: IProduct, size: string | undefined, quantity: number): asserts size is string {
  const { name, sizing } = product;
  if (!sizing?.enabled) throw new CustomError(`${name} is not ordered through the bag. Please enquire instead.`);
  if (!size) throw new CustomError(`Choose a size for ${name}.`);
  if (size === "Custom") throw new CustomError(`A custom size of ${name} is arranged by enquiry. Please enquire instead.`);
  const shortage = stockShortage(product, size, quantity);
  if (shortage) throw new CustomError(shortage);
}

/** The stock an order took, as plain values. */
const holdsOf = (order: { stock?: IStockHold[] }): IStockHold[] =>
  (order.stock ?? []).map(({ product, size, quantity }) => ({ product: String(product), size, quantity }));

/** One stock entry per product and size, from an order's lines. */
function holdsFor(lines: { product: string; size: string; quantity: number }[]): IStockHold[] {
  const bySize = new Map<string, IStockHold>();
  for (const { product, size, quantity } of lines) {
    const key = `${product}|${size}`;
    const hold = bySize.get(key);
    if (hold) hold.quantity += quantity;
    else bySize.set(key, { product, size, quantity });
  }
  return [...bySize.values()];
}

/** Sales: order requests from the bag and sales recorded in the CMS. */
class OrderUseCase {
  private async getOrThrow(id: string) {
    const order = await OrderModel.findById(id).exec();
    if (!order) throw CustomError.notFound("Order");
    return order;
  }

  /** Atomically issues the next number: KES-1001, KES-1002… */
  private async nextOrderNumber(): Promise<string> {
    const counter = await CounterModel.findOneAndUpdate(
      { _id: "order" },
      { $inc: { seq: 1 } },
      { new: true, upsert: true },
    ).exec();
    return `KES-${1000 + counter.seq}`;
  }

  /** Public order request from the bag; prices always come from the catalogue. */
  async requestOrder({ customer, items, note, channel }: CreateOrderRequestInput) {
    const products = await ProductUseCase.findActiveBySlugs(items.map((i) => i.slug));
    const bySlug = new Map(products.map((p) => [p.slug, p]));
    // One piece in one size may sit on several lines (other options): stock covers them together.
    const wanted = new Map<string, number>();
    for (const { slug, size, quantity } of items) wanted.set(`${slug}|${size}`, (wanted.get(`${slug}|${size}`) ?? 0) + quantity);

    const lines = items.map(({ slug, quantity, size, option, addOns = [] }) => {
      const product = bySlug.get(slug);
      if (!product) throw new CustomError(`"${slug}" is no longer available`);
      assertInStock(product, size, wanted.get(`${slug}|${size}`) ?? quantity);
      // The unit price is rebuilt from the catalogue: chosen option, plus add-ons.
      const chosen = option ? product.priceOptions.find((o) => o.label === option) : undefined;
      if (option && !chosen) throw new CustomError(`"${option}" is not offered for ${product.name}`);
      const extras = addOns.map((name) => {
        const addOn = product.addOns.find((a) => a.name === name);
        if (!addOn) throw new CustomError(`"${name}" is not offered for ${product.name}`);
        return addOn;
      });
      // No price set: the line stays at 0 (not just its add-ons) until the house quotes it.
      const base = sellingPrice(product.onSale, chosen ?? product);
      return {
        product: String(product.id),
        slug,
        name: product.name,
        image: product.media.find((m) => m.kind === "image")?.url,
        size,
        option: [chosen?.label, ...extras.map((a) => a.name)].filter(Boolean).join(" + ") || undefined,
        priceInr: base && base + extras.reduce((n, a) => n + a.priceInr, 0),
        quantity,
      };
    });

    // The pieces come out of stock with the order; cancelling it puts them back.
    const stock = holdsFor(lines);
    await ProductUseCase.takeStock(stock);
    try {
      const order = await OrderModel.create({
        orderNumber: await this.nextOrderNumber(),
        source: channel,
        customer,
        items: lines,
        ...totals(lines, 0),
        status: OrderStatusEnum.PENDING,
        paymentStatus: PaymentStatusEnum.UNPAID,
        note,
        stock,
        stockHeld: true,
      });
      return { orderNumber: order.orderNumber, totalInr: order.totalInr };
    } catch (error) {
      await ProductUseCase.returnStock(stock);
      throw error;
    }
  }

  /** A sale entered in the CMS. */
  async recordSale({ placedAt, paymentStatus, ...input }: CreateOrderInput, userId: string) {
    const sums = totals(input.items, input.discountInr);
    assertAmounts(sums.subtotalInr, input.discountInr, sums.totalInr, input.amountPaidInr);
    return OrderModel.create({
      ...input,
      ...sums,
      orderNumber: await this.nextOrderNumber(),
      paymentStatus: paymentStatusFor(sums.totalInr, input.amountPaidInr, paymentStatus),
      placedAt: placedAt ? new Date(placedAt) : new Date(),
      createdBy: userId,
    });
  }

  listOrders({ page, limit, status, paymentStatus, source, search }: ListOrdersQuery) {
    return paginate(OrderModel, {
      filter: {
        ...(status && { status }),
        ...(paymentStatus && { paymentStatus }),
        ...(source && { source }),
        ...(search && {
          $or: [
            ...searchFilter(["orderNumber", "customer.name", "customer.phone", "customer.email"], search).$or,
            ...phoneSearch(search),
          ],
        }),
      },
      sort: { placedAt: -1 },
      page,
      limit,
    });
  }

  getOrder(id: string) {
    return this.getOrThrow(id);
  }

  /** Totals and payment status are recomputed whenever the amounts change. */
  async updateOrder(id: string, { placedAt, paymentStatus, ...input }: UpdateOrderInput) {
    const order = await this.getOrThrow(id);
    order.set(input);
    if (placedAt) order.placedAt = new Date(placedAt);

    const sums = totals(order.items, order.discountInr ?? 0);
    assertAmounts(sums.subtotalInr, order.discountInr ?? 0, sums.totalInr, order.amountPaidInr ?? 0);
    order.subtotalInr = sums.subtotalInr;
    order.totalInr = sums.totalInr;
    order.paymentStatus = paymentStatusFor(order.totalInr, order.amountPaidInr ?? 0, paymentStatus);

    // Cancelling a shop order puts its pieces back in stock; reopening it takes them again.
    const stock = holdsOf(order);
    const cancelled = order.status === OrderStatusEnum.CANCELLED;
    let moved: "returned" | "taken" | null = null;
    if (order.stockHeld && cancelled) {
      await ProductUseCase.returnStock(stock);
      order.stockHeld = false;
      moved = "returned";
    } else if (!order.stockHeld && stock.length && !cancelled) {
      try {
        await ProductUseCase.takeStock(stock);
      } catch (error) {
        const reason = error instanceof Error ? error.message : "";
        throw new CustomError(`This order can't be reopened: ${reason} Add stock to the product first.`);
      }
      order.stockHeld = true;
      moved = "taken";
    }

    try {
      await order.save();
    } catch (error) {
      if (moved === "returned") await ProductUseCase.takeStock(stock).catch(() => undefined);
      if (moved === "taken") await ProductUseCase.returnStock(stock);
      throw error;
    }
    return order;
  }

  /** Deleting an order that still holds stock puts it back, unless the pieces were delivered. */
  async deleteOrder(id: string) {
    const order = await this.getOrThrow(id);
    await OrderModel.findByIdAndDelete(id).exec();
    if (order.stockHeld && order.status !== OrderStatusEnum.DELIVERED) await ProductUseCase.returnStock(holdsOf(order));
  }
}

export default new OrderUseCase();
