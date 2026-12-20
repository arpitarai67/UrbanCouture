import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { deleteApiData, getApiData, patchApiData, postApiData } from "../api/apiservice";
import { apiList } from "../api/apiList";
import { useAuth } from "./AuthContext";

const EMPTY_CART = {
  items: [], item_count: 0, subtotal: 0, discount: 0, total: 0,
  shipping_fee: 0, grand_total: 0, amount_to_free_shipping: 0,
};

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [cart, setCart] = useState(EMPTY_CART);
  const [loading, setLoading] = useState(false);

  // Load the cart when someone logs in, clear it when they log out
  useEffect(() => {
    if (!user) {
      setCart(EMPTY_CART);
      return;
    }

    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const res = await getApiData(apiList.cart);
        if (!cancelled) setCart(res.data);
      } catch {
        if (!cancelled) setCart(EMPTY_CART);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [user]);

  // Every endpoint returns the full updated cart, so we just replace our copy.
  // No try/catch: errors propagate so the calling component can show a toast.
  const addToCart = useCallback(async (variantId, quantity = 1) => {
    const res = await postApiData(apiList.cartItems, { variant_id: variantId, quantity });
    setCart(res.data);
  }, []);

  const updateQty = useCallback(async (itemId, quantity) => {
    const res = await patchApiData(`${apiList.cartItems}/${itemId}`, { quantity });
    setCart(res.data);
  }, []);

  const removeItem = useCallback(async (itemId) => {
    const res = await deleteApiData(`${apiList.cartItems}/${itemId}`);
    setCart(res.data);
  }, []);

  // Checkout empties the cart on the server, so re-read it afterwards
  const refresh = useCallback(async () => {
    const res = await getApiData(apiList.cart);
    setCart(res.data);
  }, []);

  return (
    <CartContext.Provider value={{ cart, loading, addToCart, updateQty, removeItem, refresh }}>
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);