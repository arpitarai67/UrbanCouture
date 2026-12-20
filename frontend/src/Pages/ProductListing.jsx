import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { getApiData } from "../api/apiservice";
import { apiList } from "../api/apiList";
import ProductCard from "../components/ProductCard";
import Pagination from "../components/Pagination";

const LIMIT = 12;

export default function ProductListing({ category, title }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Math.max(1, Number(searchParams.get("page")) || 1);

  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false; // ignore responses that arrive after we've moved on

    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await getApiData(apiList.products, {
          params: { category, page, limit: LIMIT },
        });
        if (cancelled) return;
        setProducts(res.data);
        setPagination(res.pagination);
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [category, page]);

  const goToPage = (p) => {
    setSearchParams(p === 1 ? {} : { page: p });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 lg:px-8">
      <div className="mb-6 flex items-end justify-between">
        <h1 className="font-display text-4xl text-stone-900">{title}</h1>
        {pagination && (
          <p className="text-sm text-stone-500">{pagination.total} products</p>
        )}
      </div>

      {error && <p className="text-red-700">{error}</p>}

      {loading ? (
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4">
          {Array.from({ length: LIMIT }).map((_, i) => (
            <div key={i}>
              <div className="aspect-[3/4] animate-pulse bg-stone-200" />
              <div className="mt-3 h-4 w-3/4 animate-pulse bg-stone-200" />
              <div className="mt-2 h-4 w-1/3 animate-pulse bg-stone-200" />
            </div>
          ))}
        </div>
      ) : (
        <>
          {products.length === 0 && !error && (
            <p className="text-stone-500">No products found.</p>
          )}
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
          {pagination && (
            <Pagination page={page} totalPages={pagination.totalPages} onChange={goToPage} />
          )}
        </>
      )}
    </div>
  );
}