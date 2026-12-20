import { Link } from "react-router-dom";
import { Truck, RotateCcw, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { getApiData } from "../api/apiservice";
import { apiList } from "../api/apiList";
import ProductCard from "../components/ProductCard";

/* ---------- Placeholder data (replaced by the API later) ---------- */

const categories = [
  { label: "Women", to: "/women", image: "/images/categories/women.jpg" },
  { label: "Men", to: "/men", image: "/images/categories/men.jpg" },
  { label: "Kids", to: "/kids", image: "/images/categories/kids.jpg" },
  { label: "Beauty", to: "/beauty", image: "/images/categories/beauty.jpg" },
];


const perks = [
  { icon: Truck, title: "Free shipping", text: "On all orders above ₹1,999" },
  { icon: RotateCcw, title: "Easy returns", text: "30-day hassle-free returns" },
  { icon: ShieldCheck, title: "Secure payments", text: "Your data stays protected" },
];

/* ---------- Sections ---------- */

function Hero() {
  return (
    <section className="relative flex min-h-[calc(100vh-4rem)] items-end">
      <img
        src="/images/auth/image.jpg"
        alt="Model wearing the new season collection"
        className="absolute inset-0 h-full w-full object-cover object-top"
      />
      {/* Dark gradient so white text stays readable on any photo */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />

      <div className="relative mx-auto w-full max-w-7xl px-4 pb-16 lg:px-8 lg:pb-24">
        <p className="text-xs uppercase tracking-[0.3em] text-stone-200">New season</p>
        <h1 className="mt-4 max-w-2xl font-display text-5xl leading-tight text-white lg:text-7xl">
          Dress the way you live.
        </h1>
        <Link
          to="/men"
          className="mt-8 inline-block bg-white px-8 py-3 text-sm font-semibold uppercase tracking-widest text-stone-900 transition hover:bg-stone-200"
        >
          Shop the collection
        </Link>
      </div>
    </section>
  );
}

function SectionHeading({ title, linkTo, linkText }) {
  return (
    <div className="mb-8 flex items-end justify-between">
      <h2 className="font-display text-3xl text-stone-900">{title}</h2>
      {linkTo && (
        <Link to={linkTo} className="text-sm uppercase tracking-widest text-stone-500 underline hover:text-stone-900">
          {linkText}
        </Link>
      )}
    </div>
  );
}

function CategoryTiles() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 lg:px-8">
      <SectionHeading title="Shop by category" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {categories.map((c) => (
          <Link
            key={c.to}
            to={c.to}
            className="group relative flex aspect-[3/4] items-end overflow-hidden bg-stone-300 p-5"
          >
            <img
              src={c.image}
              alt={`${c.label} collection`}
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
            <span className="relative font-display text-2xl text-white transition group-hover:translate-x-1">
              {c.label}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

function NewArrivals() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const res = await getApiData(apiList.products, { params: { limit: 4 } });
        if (!cancelled) setProducts(res.data);
      } catch {
        if (!cancelled) setProducts([]); // section simply hides on failure
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  // Don't show an empty section if the request failed or there are no products
  if (!loading && products.length === 0) return null;

  return (
    <section className="bg-stone-50 py-16">
      <div className="mx-auto max-w-7xl px-4 lg:px-8">
        <SectionHeading title="New arrivals" linkTo="/women" linkText="View all" />
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4">
          {loading
            ? Array.from({ length: 4 }).map((_, i) => (
                <div key={i}>
                  <div className="aspect-[3/4] animate-pulse bg-stone-200" />
                  <div className="mt-3 h-4 w-3/4 animate-pulse bg-stone-200" />
                  <div className="mt-2 h-4 w-1/3 animate-pulse bg-stone-200" />
                </div>
              ))
            : products.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      </div>
    </section>
  );
}

function ValueStrip() {
  return (
    <section className="border-y border-stone-200">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-3 lg:px-8">
        {perks.map(({ icon: Icon, title, text }) => (
          <div key={title} className="flex items-center gap-4">
            <Icon size={28} strokeWidth={1.25} className="text-stone-900" />
            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wider text-stone-900">{title}</h3>
              <p className="text-sm text-stone-500">{text}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <>
      <Hero />
      <CategoryTiles />
      <NewArrivals />
      <ValueStrip />
    </>
  );
}