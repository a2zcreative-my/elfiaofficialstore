"use client";

/** /cart — the same page as Quick order since v1.65.0 (app/order-page.tsx):
    the shades, with the order beside them. On a phone it opens with the order
    already up, because that is what someone who pressed Cart came to see. */
import OrderPage from "./../order-page";

export default function Cart() {
  return <OrderPage showOrder />;
}
