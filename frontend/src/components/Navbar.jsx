import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { Heart, Menu, ShoppingBag, X } from "lucide-react";
import ProfileMenu from "./ProfileMenu";
import { useAuthPrompt } from "../context/AuthPromptContext";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";

const categories = [
  { label: "Men", to: "/men" },
  { label: "Women", to: "/women" },
  { label: "Kids", to: "/kids" },
  { label: "Beauty", to: "/beauty" },
];

const iconBtn = "rounded-full p-2 hover:bg-stone-100";

const desktopLink = ({ isActive }) =>
  `border-b-2 pb-1 text-sm uppercase tracking-widest transition ${isActive
    ? "border-stone-900 text-stone-900"
    : "border-transparent text-stone-500 hover:text-stone-900"
  }`;

const mobileLink = ({ isActive }) =>
  `block py-3 text-sm uppercase tracking-widest ${isActive ? "font-semibold text-stone-900" : "text-stone-500"
  }`;

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { requireAuth } = useAuthPrompt();
  const { cart } = useCart();
  const { wishlist } = useWishlist();

  return (
    <header className="sticky top-0 z-50 border-b border-stone-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:px-8">
        {/* Left: brand */}
        <Link to="/" className="font-display text-xl tracking-[0.25em] text-stone-900">
          URBAN COUTURE
        </Link>

        {/* Center: categories (desktop only) */}
        <nav className="hidden gap-8 lg:flex">
          {categories.map((c) => (
            <NavLink key={c.to} to={c.to} className={desktopLink}>
              {c.label}
            </NavLink>
          ))}
        </nav>



        {/* Right: icons */}
        <div className="flex items-center gap-1 lg:justify-self-end">
          <Link
            to="/wishlist"
            aria-label={`Wishlist, ${wishlist.count} items`}
            className={`${iconBtn} relative`}
            onClick={(e) => {
              if (!requireAuth({ message: "Log in to view your wishlist.", redirectTo: "/wishlist" })) {
                e.preventDefault();
              }
            }}
          >
            <Heart size={22} strokeWidth={1.5} />
            {wishlist.count > 0 && (
              <span className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center bg-stone-900 px-1 text-[10px] font-semibold text-white">
                {wishlist.count > 9 ? "9+" : wishlist.count}
              </span>
            )}
          </Link>

          <Link to="/cart" aria-label={`Cart, ${cart.item_count} items`} className={`${iconBtn} relative`} onClick={(e) => {
            if (!requireAuth({ message: "Log in to view your cart.", redirectTo: "/cart" })) {
              e.preventDefault();
            }
          }}>
            <ShoppingBag size={22} strokeWidth={1.5} />
            {cart.item_count > 0 && (
              <span className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center bg-stone-900 px-1 text-[10px] font-semibold text-white">
                {cart.item_count > 9 ? "9+" : cart.item_count}
              </span>
            )}
          </Link>
          <ProfileMenu />

          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle menu"
            aria-expanded={mobileOpen}
            className={`${iconBtn} lg:hidden`}
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile dropdown */}
      {mobileOpen && (
        <nav className="border-t border-stone-200 px-4 lg:hidden">
          {categories.map((c) => (
            <NavLink
              key={c.to}
              to={c.to}
              className={mobileLink}
              onClick={() => setMobileOpen(false)}
            >
              {c.label}
            </NavLink>
          ))}
        </nav>
      )}
    </header>
  );
}