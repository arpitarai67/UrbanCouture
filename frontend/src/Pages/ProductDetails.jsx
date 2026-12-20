import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { getApiData } from "../api/apiservice";
import { apiList } from "../api/apiList";
import { cloudinaryUrl } from "../utils/cloudinary";
import { formatPrice, discountedPrice } from "../utils/format";
import { useAuthPrompt } from "../context/AuthPromptContext";
import { useCart } from "../context/CartContext";
import WishlistButton from "../components/WishlistButton";

export default function ProductDetail() {
    const { slug } = useParams();
    const { requireAuth } = useAuthPrompt();
    const { addToCart } = useCart();
    const [adding, setAdding] = useState(false);

    const [product, setProduct] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null); // { status, message }
    const [selectedSize, setSelectedSize] = useState(null);
    const [activeImage, setActiveImage] = useState(0);

    useEffect(() => {
        let cancelled = false;

        const load = async () => {
            setLoading(true);
            setError(null);
            setSelectedSize(null);
            setActiveImage(0);
            try {
                const res = await getApiData(`${apiList.products}/${slug}`);
                if (!cancelled) setProduct(res.data);
            } catch (err) {
                if (!cancelled) setError({ status: err.status, message: err.message });
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        load();
        return () => {
            cancelled = true;
        };
    }, [slug]);

    if (loading) {
        return (
            <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 lg:grid-cols-2 lg:px-8">
                <div className="aspect-[3/4] animate-pulse bg-stone-200" />
                <div className="space-y-4">
                    <div className="h-8 w-2/3 animate-pulse bg-stone-200" />
                    <div className="h-6 w-1/4 animate-pulse bg-stone-200" />
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="mx-auto max-w-7xl px-4 py-24 text-center lg:px-8">
                <h1 className="font-display text-3xl text-stone-900">
                    {error.status === 404 ? "Product not found" : "Something went wrong"}
                </h1>
                <p className="mt-2 text-stone-500">{error.message}</p>
                <Link to="/" className="mt-6 inline-block underline">Back to home</Link>
            </div>
        );
    }

    const { name, description, price, discount_percent, category, images, variants } = product;
    const hasDiscount = discount_percent > 0;
    const anyInStock = variants.some((v) => v.stock_quantity > 0);
    const chosen = variants.find((v) => v.size === selectedSize);
    const color = variants[0]?.color;
    const onlyStandard = variants.length === 1 && variants[0].size === "Standard";

    const handleAddToCart = async () => {
        if (!requireAuth({ message: "Log in to add items to your cart." })) return;

        // Beauty products have one "Standard" variant, so use it directly
        const variant = onlyStandard ? variants[0] : chosen;

        if (!variant) {
            toast.error("Please select a size");
            return;
        }

        setAdding(true);
        try {
            await addToCart(variant.id, 1);
            toast.success("Added to cart");
        } catch (err) {
            toast.error(err.message); // e.g. "You can add at most 3 of this item"
        } finally {
            setAdding(false);
        }
    };
    return (
        <div className="mx-auto max-w-7xl px-4 py-6 lg:px-8">
            <nav className="mb-6 text-sm text-stone-500">
                <Link to="/" className="hover:text-stone-900">Home</Link> /{" "}
                <Link to={`/${category.slug}`} className="hover:text-stone-900">{category.name}</Link> /{" "}
                <span className="text-stone-900">{name}</span>
            </nav>

            <div className="grid gap-10 lg:grid-cols-2">
                {/* Images */}
                <div>
                    <div className="h-[500px] w-[400px] overflow-hidden bg-stone-200">
                        <img
                            src={cloudinaryUrl(images[activeImage]?.public_id, 400)}
                            alt={images[activeImage]?.alt_text || name}
                            className="object-contain"
                        />
                    </div>
                    {images.length > 1 && (
                        <div className="mt-3 flex gap-3">
                            {images.map((img, i) => (
                                <button
                                    key={img.position}
                                    onClick={() => setActiveImage(i)}
                                    className={`h-20 w-16 overflow-hidden border-2 ${i === activeImage ? "border-stone-900" : "border-transparent"
                                        }`}
                                >
                                    <img src={cloudinaryUrl(img.public_id, 150)} alt="" className="h-full w-full object-cover" />
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                {/* Info */}
                <div>
                    <h1 className="font-display text-4xl text-stone-900">{name}</h1>

                    <p className="mt-4 text-xl">
                        {hasDiscount ? (
                            <>
                                <span className="text-stone-900">
                                    {formatPrice(discountedPrice(price, discount_percent))}
                                </span>{" "}
                                <span className="text-base text-stone-400 line-through">{formatPrice(price)}</span>{" "}
                                <span className="text-sm text-red-700">{discount_percent}% off</span>
                            </>
                        ) : (
                            <span className="text-stone-900">{formatPrice(price)}</span>
                        )}
                    </p>
                    <p className="mt-1 text-xs text-stone-500">Inclusive of all taxes</p>

                    {color && (
                        <p className="mt-6 text-sm text-stone-600">
                            Color: <span className="text-stone-900">{color}</span>
                        </p>
                    )}

                    {!onlyStandard && (
                        <div className="mt-6">
                            <p className="mb-2 text-xs font-medium uppercase tracking-wider text-stone-600">Size</p>
                            <div className="flex flex-wrap gap-2">
                                {variants.map((v) => {
                                    const soldOut = v.stock_quantity === 0;
                                    const active = v.size === selectedSize;
                                    return (
                                        <button
                                            key={v.id}
                                            disabled={soldOut}
                                            onClick={() => setSelectedSize(v.size)}
                                            className={`min-w-14 mb-4 border px-4 py-2 text-sm transition ${active
                                                ? "border-stone-900 bg-stone-900 text-white"
                                                : "border-stone-300 hover:border-stone-900"
                                                } disabled:cursor-not-allowed disabled:text-stone-300 disabled:line-through disabled:hover:border-stone-300`}
                                        >
                                            {v.size}
                                        </button>
                                    );
                                })}
                            </div>
                            {chosen && chosen.stock_quantity <= 3 && (
                                <p className="mt-2 text-sm text-red-700">Only {chosen.stock_quantity} left</p>
                            )}
                        </div>
                    )}
                <div className="flex gap-3">
                    <button
                        onClick={handleAddToCart}
                        disabled={!anyInStock || adding}
                        className=" bg-stone-900 py-3 px-3 text-sm font-semibold uppercase tracking-widest text-white transition hover:bg-stone-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {!anyInStock ? "Sold out" : adding ? "Adding..." : "Add to cart"}
                    </button>
                    <WishlistButton productId={product.id} variant="inline" />
                </div>

                    {description && (
                        <div className="mt-10 border-t border-stone-200 pt-6">
                            <h2 className="mb-2 text-xs font-medium uppercase tracking-wider text-stone-600">Details</h2>
                            <p className="text-sm leading-relaxed text-stone-600">{description}</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}