import { useState } from "react";
import { Heart } from "lucide-react";
import toast from "react-hot-toast";
import { useWishlist } from "../context/WishlistContext";
import { useAuthPrompt } from "../context/AuthPromptContext";

export default function WishlistButton({ productId, variant = "overlay" }) {
  const { has, toggle } = useWishlist();
  const { requireAuth } = useAuthPrompt();
  const [busy, setBusy] = useState(false);

  const active = has(productId);

  const handleClick = async () => {
    if (!requireAuth({ message: "Log in to save items to your wishlist." })) return;

    setBusy(true);
    try {
      const nowSaved = await toggle(productId);
      toast.success(nowSaved ? "Saved to wishlist" : "Removed from wishlist");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const styles =
    variant === "overlay"
      ? "absolute right-2 top-2 bg-white/90 p-2 hover:bg-white"
      : "border border-stone-300 p-3 hover:border-stone-900";

  return (
    <button
      onClick={handleClick}
      disabled={busy}
      aria-label={active ? "Remove from wishlist" : "Add to wishlist"}
      aria-pressed={active}
      className={`${styles} transition disabled:opacity-50`}
    >
      <Heart
        size={variant === "overlay" ? 18 : 22}
        strokeWidth={1.5}
        fill={active ? "currentColor" : "none"}
        className={active ? "text-red-700" : "text-stone-900"}
      />
    </button>
  );
}