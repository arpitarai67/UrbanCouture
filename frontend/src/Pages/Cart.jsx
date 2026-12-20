import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Minus, Plus, X } from "lucide-react";
import toast from "react-hot-toast";
import { useCart } from "../context/CartContext";
import { cloudinaryUrl } from "../utils/cloudinary";
import { formatPrice } from "../utils/format";

const MAX_PER_LINE = 10;

export default function Cart() {
  const { cart, loading, updateQty, removeItem } = useCart();
  const [busyId, setBusyId] = useState(null); // item currently being changed
  const navigate = useNavigate();

  const run = async (itemId, action) => {
    setBusyId(itemId);
    try {
      await action();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 lg:px-8">
        <div className="h-8 w-40 animate-pulse bg-stone-200" />
        <div className="mt-8 space-y-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-32 animate-pulse bg-stone-200" />
          ))}
        </div>
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-24 text-center lg:px-8">
        <h1 className="font-display text-3xl text-stone-900">Your cart is empty</h1>
        <p className="mt-2 text-stone-500">Find something you love.</p>
        <Link
          to="/women"
          className="mt-8 inline-block bg-stone-900 px-8 py-3 text-sm font-semibold uppercase tracking-widest text-white hover:bg-stone-700"
        >
          Start shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 lg:px-8">
      <h1 className="font-display text-4xl text-stone-900">
        Your cart <span className="text-lg text-stone-500">({cart.item_count})</span>
      </h1>

      <div className="mt-8 grid items-start gap-20 lg:grid-cols-[1fr_320px]">
        {/* Items */}
        <ul className="divide-y divide-stone-200 border-y border-stone-200">
          {cart.items.map((item) => {
            const max = Math.min(item.variant.stock, MAX_PER_LINE);
            const busy = busyId === item.id;

            return (
              <li key={item.id} className={`flex gap-4 py-6 ${item.available ? "" : "opacity-60"}`}>
                <Link to={`/product/${item.product.slug}`} className="h-32 w-24 shrink-0 bg-stone-200">
                  <img
                    src={cloudinaryUrl(item.product.image, 300)}
                    alt={item.product.name}
                    className="h-full w-full object-cover"
                  />
                </Link>

                <div className="flex flex-1 flex-col">
                  <div className="flex justify-between gap-4">
                    <div>
                      <Link to={`/product/${item.product.slug}`} className="text-sm text-stone-900 hover:underline">
                        {item.product.name}
                      </Link>
                      <p className="mt-1 text-xs text-stone-500">
                        {[item.variant.color, item.variant.size !== "Standard" && `Size ${item.variant.size}`]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                      {!item.available && (
                        <p className="mt-1 text-xs text-red-700">No longer available</p>
                      )}
                    </div>
                    <button
                      onClick={() => run(item.id, () => removeItem(item.id))}
                      disabled={busy}
                      aria-label={`Remove ${item.product.name}`}
                      className="h-fit p-1 text-stone-400 hover:text-stone-900 disabled:opacity-40"
                    >
                      <X size={18} />
                    </button>
                  </div>

                  <div className="mt-auto flex items-end justify-between pt-4">
                    <div className="flex items-center border border-stone-300">
                      <button
                        onClick={() => run(item.id, () => updateQty(item.id, item.quantity - 1))}
                        disabled={busy || item.quantity <= 1}
                        aria-label="Decrease quantity"
                        className="p-2 hover:bg-stone-100 disabled:opacity-40"
                      >
                        <Minus size={14} />
                      </button>
                      <span className="w-8 text-center text-sm">{item.quantity}</span>
                      <button
                        onClick={() => run(item.id, () => updateQty(item.id, item.quantity + 1))}
                        disabled={busy || !item.available || item.quantity >= max}
                        aria-label="Increase quantity"
                        className="p-2 hover:bg-stone-100 disabled:opacity-40"
                      >
                        <Plus size={14} />
                      </button>
                    </div>

                    <p className="text-sm text-stone-900">{formatPrice(item.line_total)}</p>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>

        {/* Summary */}
        <aside className="h-fit border border-stone-200 bg-stone-50 p-10">
          <h2 className="text-xs font-medium uppercase tracking-wider text-stone-600">Order summary</h2>

          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-stone-600">Subtotal</dt>
              <dd>{formatPrice(cart.subtotal)}</dd>
            </div>
            {cart.discount > 0 && (
              <div className="flex justify-between text-green-700">
                <dt>Discount</dt>
                <dd>-{formatPrice(cart.discount)}</dd>
              </div>
            )}
            <div className="flex justify-between text-stone-600">
              <dt>Shipping</dt>
              <dd>{cart.shipping_fee === 0 ? "Free" : formatPrice(cart.shipping_fee)}</dd>
            </div>
            {cart.amount_to_free_shipping > 0 && (
              <p className="text-xs text-stone-500">
                Add {formatPrice(cart.amount_to_free_shipping)} more for free shipping
              </p>
            )}
            <div className="flex justify-between border-t border-stone-300 pt-3 text-base font-semibold text-stone-900">
              <dt>Total</dt>
              <dd>{formatPrice(cart.grand_total)}</dd>
            </div>
          </dl>

          <button
            onClick={() => navigate("/checkout")}
            disabled={cart.grand_total === 0 || busyId !== null}
            className="mt-6 w-full bg-stone-900 py-3 text-sm font-semibold uppercase tracking-widest text-white hover:bg-stone-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Checkout
          </button>
          {cart.items.some((i) => !i.available) && (
            <p className="mt-3 text-xs text-stone-500">Unavailable items stay in your cart and are not charged.</p>
          )}
        </aside>
      </div>
    </div>
  );
}