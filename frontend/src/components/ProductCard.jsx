import { Link } from "react-router-dom";
import { cloudinaryUrl } from "../utils/cloudinary";
import { formatPrice, discountedPrice } from "../utils/format";
import WishlistButton from "./WishlistButton";

export default function ProductCard({ product }) {
  const { id, name, slug, price, discount_percent, image, in_stock } = product;
  const hasDiscount = discount_percent > 0;

  return (
    <div className="group relative">
      <Link to={`/product/${slug}`} className="block">
        <div className="relative aspect-[3/4] overflow-hidden bg-stone-200">
          <img
            src={cloudinaryUrl(image, 500)}
            alt={name}
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
          {!in_stock && (
            <span className="absolute left-0 top-3 bg-stone-900 px-3 py-1 text-xs uppercase tracking-wider text-white">
              Sold out
            </span>
          )}
          {hasDiscount && in_stock && (
            <span className="absolute left-0 top-3 bg-red-700 px-3 py-1 text-xs uppercase tracking-wider text-white">
              {discount_percent}% off
            </span>
          )}
        </div>

        <h3 className="mt-3 truncate text-sm text-stone-900">{name}</h3>
        <p className="mt-1 text-sm">
          {hasDiscount ? (
            <>
              <span className="text-stone-900">
                {formatPrice(discountedPrice(price, discount_percent))}
              </span>{" "}
              <span className="text-stone-400 line-through">{formatPrice(price)}</span>
            </>
          ) : (
            <span className="text-stone-500">{formatPrice(price)}</span>
          )}
        </p>
      </Link>

      {/* Sibling of the link, positioned over the image's top-right corner */}
      <WishlistButton productId={id} />
    </div>
  );
}