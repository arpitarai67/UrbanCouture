import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { postApiData } from "../api/apiservice";
import { apiList } from "../api/apiList";
import { useCart } from "../context/CartContext";
import { useAddresses } from "../hooks/useAddresses";
import AddressForm from "../components/AddressForm";
import { cloudinaryUrl } from "../utils/cloudinary";
import { formatPrice } from "../utils/format";

export default function Checkout() {
  const { cart, loading: cartLoading, refresh } = useCart();
  const { addresses, loading: addrLoading, add } = useAddresses();
  const navigate = useNavigate();

  const [addressId, setAddressId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [placing, setPlacing] = useState(false);

  // One key per visit: a double-click or retry returns the same order, never two
  const idempotencyKey = useRef(crypto.randomUUID());

  const selectNewest = useRef(false);

  // Pick the default address (first in the list) once addresses arrive,
  // or the one just added from this page
  useEffect(() => {
    if (addresses.length === 0) return;
    if (selectNewest.current) {
      selectNewest.current = false;
      setAddressId(addresses.reduce((a, b) => (Number(b.id) > Number(a.id) ? b : a)).id);
    } else if (!addresses.some((a) => a.id === addressId)) {
      setAddressId(addresses[0].id);
    }
  }, [addresses, addressId]);

  if (cartLoading || addrLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 lg:px-8">
        <div className="h-8 w-48 animate-pulse bg-stone-200" />
        <div className="mt-8 h-64 animate-pulse bg-stone-200" />
      </div>
    );
  }

  const buyable = cart.items.filter((i) => i.available);
  if (buyable.length === 0 && !placing) return <Navigate to="/cart" replace />;

  const handleAddAddress = async (payload) => {
    selectNewest.current = true;
    try {
      await add(payload);
    } catch (err) {
      selectNewest.current = false;
      throw err; // AddressForm shows the error
    }
    setShowForm(false);
    toast.success("Address saved");
  };

  const placeOrder = async () => {
    setPlacing(true);
    try {
      const res = await postApiData(apiList.checkout, {
        address_id: addressId,
        idempotency_key: idempotencyKey.current,
      });
      navigate(`/checkout/pay/${res.data.order_number}`, { replace: true });
      refresh().catch(() => {}); // cart is now empty on the server
    } catch (err) {
      toast.error(err.message);
      setPlacing(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 lg:px-8">
      <Link to="/cart" className="text-xs uppercase tracking-wider text-stone-500 hover:text-stone-900">
        ← Back to cart
      </Link>
      <h1 className="mt-3 font-display text-4xl text-stone-900">Checkout</h1>

      <div className="mt-8 grid items-start gap-16 lg:grid-cols-[1fr_320px]">
        {/* Address */}
        <section>
          <h2 className="text-xs font-medium uppercase tracking-wider text-stone-600">Shipping address</h2>

          {addresses.length > 0 && (
            <ul className="mt-4 space-y-3">
              {addresses.map((a) => (
                <li key={a.id}>
                  <label
                    className={`flex cursor-pointer gap-3 border p-4 text-sm ${
                      addressId === a.id ? "border-stone-900" : "border-stone-200 hover:border-stone-400"
                    }`}
                  >
                    <input
                      type="radio"
                      name="address"
                      checked={addressId === a.id}
                      onChange={() => setAddressId(a.id)}
                      className="mt-1 accent-stone-900"
                    />
                    <span>
                      <span className="font-medium text-stone-900">{a.full_name}</span>
                      {a.is_default && (
                        <span className="ml-2 text-[10px] uppercase tracking-wider text-stone-500">Default</span>
                      )}
                      <span className="block text-stone-600">
                        {[a.line1, a.line2, a.city, a.state, a.postal_code].filter(Boolean).join(", ")}
                      </span>
                      <span className="block text-stone-500">{a.phone}</span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          )}

          {showForm || addresses.length === 0 ? (
            <div className="mt-4 border border-stone-200 p-6">
              <AddressForm
                onSubmit={handleAddAddress}
                onCancel={addresses.length > 0 ? () => setShowForm(false) : undefined}
                submitLabel="Save and use this address"
              />
            </div>
          ) : (
            <button
              onClick={() => setShowForm(true)}
              className="mt-4 text-xs font-semibold uppercase tracking-wider text-stone-900 underline"
            >
              + Add a new address
            </button>
          )}

          <h2 className="mt-10 text-xs font-medium uppercase tracking-wider text-stone-600">
            Items ({buyable.reduce((s, i) => s + i.quantity, 0)})
          </h2>
          <ul className="mt-4 divide-y divide-stone-200 border-y border-stone-200">
            {buyable.map((i) => (
              <li key={i.id} className="flex gap-4 py-4 text-sm">
                <img
                  src={cloudinaryUrl(i.product.image, 160)}
                  alt={i.product.name}
                  className="h-20 w-16 bg-stone-200 object-cover"
                />
                <div className="flex-1">
                  <p className="text-stone-900">{i.product.name}</p>
                  <p className="text-xs text-stone-500">
                    {[i.variant.color, i.variant.size !== "Standard" && `Size ${i.variant.size}`, `Qty ${i.quantity}`]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <p className="text-stone-900">{formatPrice(i.line_total)}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* Summary */}
        <aside className="h-fit border border-stone-200 bg-stone-50 p-8">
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
            <div className="flex justify-between border-t border-stone-300 pt-3 text-base font-semibold text-stone-900">
              <dt>Total</dt>
              <dd>{formatPrice(cart.grand_total)}</dd>
            </div>
          </dl>

          <button
            onClick={placeOrder}
            disabled={!addressId || placing}
            className="mt-6 w-full bg-stone-900 py-3 text-sm font-semibold uppercase tracking-widest text-white hover:bg-stone-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {placing ? "Placing order…" : "Continue to payment"}
          </button>
          {!addressId && <p className="mt-3 text-xs text-stone-500">Add a shipping address to continue.</p>}
        </aside>
      </div>
    </div>
  );
}
