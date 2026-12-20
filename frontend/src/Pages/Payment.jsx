import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { CheckCircle2, CreditCard, Lock, XCircle } from "lucide-react";
import toast from "react-hot-toast";
import { getApiData, postApiData } from "../api/apiservice";
import { apiList } from "../api/apiList";
import { cloudinaryUrl } from "../utils/cloudinary";
import { formatPrice } from "../utils/format";

// Simulated gateway: no real card is charged. The server decides the outcome
// from `outcome`, and only while PAYMENT_MODE=mock.
const PROCESSING_MS = 1500;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export default function Payment() {
  const { orderNumber } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [busy, setBusy] = useState(null); // "success" | "fail" | "cancel"
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await getApiData(`${apiList.orders}/${orderNumber}`);
      setOrder(res.data);
    } catch (err) {
      setLoadError(err.message);
    }
  }, [orderNumber]);

  useEffect(() => {
    load();
  }, [load]);

  const pay = async (outcome) => {
    setBusy(outcome);
    setFailed(false);
    await wait(PROCESSING_MS); // feel of a real gateway round-trip
    try {
      await postApiData(`${apiList.orders}/${orderNumber}/pay`, { outcome });
      toast.success("Payment successful");
    } catch (err) {
      if (err.status === 402) setFailed(true);
      else toast.error(err.message);
    }
    await load();
    setBusy(null);
  };

  const cancel = async () => {
    if (!window.confirm("Cancel this order? The items go back in stock.")) return;
    setBusy("cancel");
    try {
      await postApiData(`${apiList.orders}/${orderNumber}/cancel`);
      toast.success("Order cancelled");
      navigate("/cart", { replace: true });
    } catch (err) {
      toast.error(err.message);
      setBusy(null);
    }
  };

  if (loadError) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="font-display text-3xl text-stone-900">{loadError}</h1>
        <Link to="/" className="mt-6 inline-block text-sm underline">Back to the store</Link>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <div className="h-80 animate-pulse bg-stone-200" />
      </div>
    );
  }

  if (order.status !== "pending_payment") return <OrderResult order={order} />;

  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <div className="border border-stone-200">
        {/* Gateway header */}
        <div className="flex items-center justify-between bg-stone-900 px-6 py-4 text-white">
          <span className="flex items-center gap-2 text-sm font-semibold tracking-wider">
            <Lock size={14} /> UC Pay <span className="text-[10px] font-normal opacity-60">TEST MODE</span>
          </span>
          <span className="text-xs opacity-80">{order.order_number}</span>
        </div>

        <div className="p-6">
          <p className="text-xs uppercase tracking-wider text-stone-500">Amount to pay</p>
          <p className="mt-1 text-3xl text-stone-900">{formatPrice(order.total)}</p>

          {failed && (
            <div className="mt-5 flex gap-2 border border-red-200 bg-red-50 p-3 text-sm text-red-800">
              <XCircle size={18} className="shrink-0" />
              Payment declined. No money was taken. You can try again.
            </div>
          )}

          {/* Test card: display only, nothing is sent */}
          <div className="mt-6 space-y-3">
            <Field label="Card number" value="4242 4242 4242 4242" icon />
            <div className="grid grid-cols-2 gap-3">
              <Field label="Expiry" value="12 / 34" />
              <Field label="CVV" value="•••" />
            </div>
            <p className="text-xs text-stone-500">This is a simulated gateway. No real card is charged.</p>
          </div>

          <button
            onClick={() => pay("success")}
            disabled={busy !== null}
            className="mt-6 w-full bg-stone-900 py-3 text-sm font-semibold uppercase tracking-widest text-white hover:bg-stone-700 disabled:opacity-50"
          >
            {busy === "success" ? "Processing…" : `Pay ${formatPrice(order.total)}`}
          </button>
          <button
            onClick={() => pay("fail")}
            disabled={busy !== null}
            className="mt-3 w-full border border-stone-300 py-3 text-xs font-semibold uppercase tracking-widest text-stone-700 hover:border-stone-900 disabled:opacity-50"
          >
            {busy === "fail" ? "Processing…" : "Simulate a failed payment"}
          </button>
          <button
            onClick={cancel}
            disabled={busy !== null}
            className="mt-4 w-full text-xs uppercase tracking-wider text-stone-500 underline hover:text-stone-900 disabled:opacity-50"
          >
            Cancel order
          </button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, value, icon }) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-wider text-stone-500">{label}</p>
      <div className="mt-1 flex items-center gap-2 border border-stone-300 bg-stone-50 px-3 py-2 text-sm text-stone-700">
        {icon && <CreditCard size={16} className="text-stone-400" />}
        {value}
      </div>
    </div>
  );
}

function OrderResult({ order }) {
  const paid = order.status !== "cancelled" && order.status !== "payment_failed";
  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <div className="text-center">
        {paid ? (
          <CheckCircle2 size={48} className="mx-auto text-green-700" />
        ) : (
          <XCircle size={48} className="mx-auto text-stone-400" />
        )}
        <h1 className="mt-4 font-display text-3xl text-stone-900">
          {paid ? "Thank you for your order" : "This order was cancelled"}
        </h1>
        <p className="mt-2 text-sm text-stone-500">
          Order <span className="font-medium text-stone-900">{order.order_number}</span>
          {paid && " is confirmed and will ship soon."}
        </p>
      </div>

      <ul className="mt-10 divide-y divide-stone-200 border-y border-stone-200">
        {order.items.map((i, idx) => (
          <li key={idx} className="flex gap-4 py-4 text-sm">
            <img
              src={cloudinaryUrl(i.image_public_id, 160)}
              alt={i.product_name}
              className="h-20 w-16 bg-stone-200 object-cover"
            />
            <div className="flex-1">
              <Link to={`/product/${i.product_slug}`} className="text-stone-900 hover:underline">
                {i.product_name}
              </Link>
              <p className="text-xs text-stone-500">
                {[i.color, i.size !== "Standard" && `Size ${i.size}`, `Qty ${i.quantity}`].filter(Boolean).join(" · ")}
              </p>
            </div>
            <p>{formatPrice(i.line_total)}</p>
          </li>
        ))}
      </ul>

      <div className="mt-6 grid gap-6 text-sm sm:grid-cols-2">
        <div>
          <p className="text-xs uppercase tracking-wider text-stone-500">Shipping to</p>
          <p className="mt-2 text-stone-900">{order.ship_name}</p>
          <p className="text-stone-600">
            {[order.ship_line1, order.ship_line2, order.ship_city, order.ship_state, order.ship_postal_code]
              .filter(Boolean)
              .join(", ")}
          </p>
        </div>
        <dl className="space-y-1">
          <div className="flex justify-between"><dt className="text-stone-600">Subtotal</dt><dd>{formatPrice(order.subtotal)}</dd></div>
          {order.discount > 0 && (
            <div className="flex justify-between text-green-700"><dt>Discount</dt><dd>-{formatPrice(order.discount)}</dd></div>
          )}
          <div className="flex justify-between"><dt className="text-stone-600">Shipping</dt><dd>{order.shipping_fee === 0 ? "Free" : formatPrice(order.shipping_fee)}</dd></div>
          <div className="flex justify-between border-t border-stone-300 pt-2 font-semibold"><dt>{paid ? "Paid" : "Total"}</dt><dd>{formatPrice(order.total)}</dd></div>
        </dl>
      </div>

      <div className="mt-10 text-center">
        <Link
          to="/"
          className="inline-block bg-stone-900 px-8 py-3 text-sm font-semibold uppercase tracking-widest text-white hover:bg-stone-700"
        >
          Continue shopping
        </Link>
      </div>
    </div>
  );
}
