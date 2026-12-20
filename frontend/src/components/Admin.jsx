import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { getApiData, patchApiData } from "../api/apiservice";
import { formatPrice } from "../utils/format";
import { apiList } from "../api/apiList";

const NEXT = { paid: "processing", processing: "shipped", shipped: "delivered" };
const TABS = ["Overview", "Orders", "Products"];

export default function Admin() {
  const [tab, setTab] = useState("Overview");
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);

  const load = useCallback(async () => {
    try {
      const [s, o, p] = await Promise.all([
        getApiData(apiList.adminStats),
        getApiData(apiList.adminOrders),
        getApiData(apiList.adminProducts),
      ]);
      setStats(s.data); setOrders(o.data); setProducts(p.data);
    } catch (err) { toast.error(err.message); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const save = async (url, body, msg) => {
    try { await patchApiData(url, body); toast.success(msg); load(); }
    catch (err) { toast.error(err.message); }
  };

  const th = "px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-stone-500";
  const td = "px-3 py-2 text-sm";

  return (
    <div className="min-h-screen">
    <header className="border-b border-stone-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 lg:px-8">
        <Link to="/" className="font-display text-xl tracking-[0.25em] text-stone-900">
          URBAN COUTURE
        </Link>
        <nav className="flex items-center gap-6 text-xs uppercase tracking-wider">
          <Link to="/" className="flex items-center gap-1 text-stone-600 hover:text-stone-900">
            <ArrowLeft size={14} /> Back to store
          </Link>
          <Link to="/profile" className="text-stone-600 hover:text-stone-900">My account</Link>
        </nav>
      </div>
    </header>
    <div className="mx-auto max-w-6xl px-4 py-12 lg:px-8">
      <h1 className="font-display text-4xl text-stone-900">Admin dashboard</h1>

      <div className="mt-6 flex gap-6 border-b border-stone-200">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`pb-2 text-sm uppercase tracking-wider ${tab === t ? "border-b-2 border-stone-900 text-stone-900" : "text-stone-500"}`}>
            {t}
          </button>
        ))}
      </div>

      {tab === "Overview" && stats && (
        <div className="mt-8">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[["Revenue", formatPrice(stats.revenue)], ["Orders", stats.orders],
              ["Customers", stats.customers], ["Low-stock variants", stats.low_stock]].map(([k, v]) => (
              <div key={k} className="border border-stone-200 p-5">
                <p className="text-xs uppercase tracking-wider text-stone-500">{k}</p>
                <p className="mt-2 text-2xl text-stone-900">{v}</p>
              </div>
            ))}
          </div>
          <h2 className="mt-10 text-xs font-medium uppercase tracking-wider text-stone-600">Top sellers</h2>
          <ul className="mt-3 divide-y divide-stone-200 border-y border-stone-200 text-sm">
            {stats.top_products.length === 0 && <li className="py-3 text-stone-500">No sales yet</li>}
            {stats.top_products.map((p) => (
              <li key={p.product_name} className="flex justify-between py-3">
                <span>{p.product_name}</span><span className="text-stone-500">{p.sold} sold</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {tab === "Orders" && (
        <div className="mt-8 overflow-x-auto">
          <table className="w-full">
            <thead><tr><th className={th}>Order</th><th className={th}>Customer</th><th className={th}>Total</th><th className={th}>Status</th><th className={th}></th></tr></thead>
            <tbody className="divide-y divide-stone-200">
              {orders.map((o) => (
                <tr key={o.order_number}>
                  <td className={td}>{o.order_number}</td>
                  <td className={td}>{o.email}</td>
                  <td className={td}>{formatPrice(o.total)}</td>
                  <td className={td}>{o.status}</td>
                  <td className={td}>
                    {NEXT[o.status] && (
                      <button onClick={() => save(`${apiList.adminOrders}/${o.order_number}/status`, { status: NEXT[o.status] }, "Order updated")}
                        className="border border-stone-900 px-3 py-1 text-xs uppercase tracking-wider hover:bg-stone-900 hover:text-white">
                        Mark {NEXT[o.status]}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "Products" && (
        <div className="mt-8 overflow-x-auto">
          <table className="w-full">
            <thead><tr><th className={th}>Product</th><th className={th}>Category</th><th className={th}>Status</th><th className={th}>Stock by size</th></tr></thead>
            <tbody className="divide-y divide-stone-200">
              {products.map((p) => (
                <tr key={p.id}>
                  <td className={td}>{p.name}</td>
                  <td className={td}>{p.category}</td>
                  <td className={td}>
                    <select value={p.status}
                      onChange={(e) => save(`${apiList.adminProducts}/${p.id}/status`, { status: e.target.value }, "Status updated")}
                      className="border border-stone-300 px-2 py-1 text-sm">
                      <option>draft</option><option>active</option><option>discontinued</option>
                    </select>
                  </td>
                  <td className={td}>
                    <div className="flex flex-wrap gap-2">
                      {p.variants.map((v) => (
                        <label key={v.id} className="flex items-center gap-1 text-xs text-stone-500">
                          {v.size}
                          <input type="number" min="0" defaultValue={v.stock}
                            onBlur={(e) => Number(e.target.value) !== v.stock &&
                              save(`/admin/variants/${v.id}/stock`, { stock_quantity: e.target.value }, "Stock updated")}
                            className="w-16 border border-stone-300 px-1 py-0.5 text-sm text-stone-900" />
                        </label>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
    </div>
  );
}
