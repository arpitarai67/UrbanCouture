import { useState } from "react";
import { Link } from "react-router-dom";
import { X } from "lucide-react";
import toast from "react-hot-toast";
import { useWishlist } from "../context/WishlistContext";
import { useCart } from "../context/CartContext";
import { cloudinaryUrl } from "../utils/cloudinary";
import { formatPrice } from "../utils/format";

export default function Wishlist() {
  const { wishlist, loading, remove } = useWishlist();
  const { addToCart } = useCart();
  const [busyId, setBusyId] = useState(null);

  const run = async (productId, action) => {
    setBusyId(productId);
    try {
      await action();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  // Standard-variant products go straight to the cart; the wishlist entry is then removed
  const moveToCart = (item) =>
    run(item.product_id, async () => {
      await addToCart(item.quick_add_variant_id, 1);
      await remove(item.product_id);
      toast.success("Moved to cart");
    });

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 lg:px-8">
        <div className="h-8 w-48 animate-pulse bg-stone-200" />
        <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="aspect-[3/4] animate-pulse bg-stone-200" />
          ))}
        </div>
      </div>
    );
  }

  if (wishlist.items.length === 0) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-24 text-center lg:px-8">
        <h1 className="font-display text-3xl text-stone-900">Your wishlist is empty</h1>
        <p className="mt-2 text-stone-500">Tap the heart on anything you like to save it here.</p>
        <Link
          to="/women"
          className="mt-8 inline-block bg-stone-900 px-8 py-3 text-sm font-semibold uppercase tracking-widest text-white hover:bg-stone-700"
        >
          Explore the collection
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 lg:px-8">
      <h1 className="font-display text-4xl text-stone-900">
        Wishlist <span className="text-lg text-stone-500">({wishlist.count})</span>
      </h1>

      <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4">
        {wishlist.items.map((item) => {
          const busy = busyId === item.product_id;
          const hasDiscount = item.discount_percent > 0;

          return (
            <div key={item.id} className="relative">
              <Link to={`/product/${item.slug}`} className="block">
                <div className="aspect-[3/4] overflow-hidden bg-stone-200">
                  <img
                    src={cloudinaryUrl(item.image, 500)}
                    alt={item.name}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </div>
                <h3 className="mt-3 truncate text-sm text-stone-900">{item.name}</h3>
                <p className="mt-1 text-sm">
                  <span className="text-stone-900">{formatPrice(item.unit_price)}</span>
                  {hasDiscount && (
                    <span className="ml-2 text-stone-400 line-through">{formatPrice(item.price)}</span>
                  )}
                </p>
              </Link>

              <button
                onClick={() => run(item.product_id, () => remove(item.product_id))}
                disabled={busy}
                aria-label={`Remove ${item.name} from wishlist`}
                className="absolute right-2 top-2 bg-white/90 p-2 hover:bg-white disabled:opacity-50"
              >
                <X size={16} />
              </button>

              {!item.in_stock ? (
                <p className="mt-3 text-center text-xs uppercase tracking-wider text-stone-500">Sold out</p>
              ) : item.quick_add_variant_id ? (
                <button
                  onClick={() => moveToCart(item)}
                  disabled={busy}
                  className="mt-3 w-full border border-stone-900 py-2 text-xs font-semibold uppercase tracking-wider transition hover:bg-stone-900 hover:text-white disabled:opacity-50"
                >
                  {busy ? "Moving..." : "Move to cart"}
                </button>
              ) : (
                <Link
                  to={`/product/${item.slug}`}
                  className="mt-3 block w-full border border-stone-900 py-2 text-center text-xs font-semibold uppercase tracking-wider transition hover:bg-stone-900 hover:text-white"
                >
                  Select size
                </Link>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}