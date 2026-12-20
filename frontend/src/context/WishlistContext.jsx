import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { deleteApiData, getApiData, postApiData } from "../api/apiservice";
import { apiList } from "../api/apiList";
import { useAuth } from "./AuthContext";

const EMPTY = { items: [], count: 0 };

const WishlistContext = createContext(null);

export function WishlistProvider({ children }) {
  const { user } = useAuth();
  const [wishlist, setWishlist] = useState(EMPTY);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) {
      setWishlist(EMPTY);
      return;
    }

    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const res = await getApiData(apiList.wishlist);
        if (!cancelled) setWishlist(res.data);
      } catch {
        if (!cancelled) setWishlist(EMPTY);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [user]);

  // A Set makes "is this product saved?" instant for every card on a page.
  // IDs are strings (Postgres BIGINT), so everything is compared as a string.
  const ids = useMemo(
    () => new Set(wishlist.items.map((i) => String(i.product_id))),
    [wishlist.items]
  );

  const has = useCallback((productId) => ids.has(String(productId)), [ids]);

  const add = useCallback(async (productId) => {
    const res = await postApiData(apiList.wishlistItems, { product_id: productId });
    setWishlist(res.data);
  }, []);

  const remove = useCallback(async (productId) => {
    const res = await deleteApiData(`${apiList.wishlistItems}/${productId}`);
    setWishlist(res.data);
  }, []);

  // Returns true if the product is now saved, false if it was removed
  const toggle = useCallback(
    async (productId) => {
      if (ids.has(String(productId))) {
        await remove(productId);
        return false;
      }
      await add(productId);
      return true;
    },
    [ids, add, remove]
  );

  return (
    <WishlistContext.Provider value={{ wishlist, loading, has, add, remove, toggle }}>
      {children}
    </WishlistContext.Provider>
  );
}

export const useWishlist = () => useContext(WishlistContext);