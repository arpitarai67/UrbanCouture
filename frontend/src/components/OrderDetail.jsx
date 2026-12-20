import toast from "react-hot-toast";
import { postApiData } from "../api/apiservice";

const [tick, setTick] = useState(0);
// in the load effect: change deps to [orderNumber, tick]  (and drop the setOrder(null) so it doesn't flash)

const act = async (path, body) => {
  try {
    const res = await postApiData(`${apiList.orders}/${orderNumber}/${path}`, body);
    toast.success(res.message);
  } catch (err) {
    toast.error(err.message);
  }
  setTick((t) => t + 1);
};

{order.status === "pending_payment" && (
  <div className="mt-8 flex flex-wrap items-center gap-3 border border-stone-200 bg-stone-50 p-4">
    <p className="w-full text-sm text-stone-600">Test payment (simulated gateway)</p>
    <button onClick={() => act("pay", { outcome: "success" })}
      className="bg-stone-900 px-5 py-2 text-xs font-semibold uppercase tracking-wider text-white hover:bg-stone-700">
      Pay {formatPrice(order.total)}
    </button>
    <button onClick={() => act("pay", { outcome: "fail" })}
      className="border border-stone-300 px-5 py-2 text-xs font-semibold uppercase tracking-wider hover:border-stone-900">
      Simulate failure
    </button>
    <button onClick={() => act("cancel")}
      className="px-3 py-2 text-xs uppercase tracking-wider text-stone-500 underline">Cancel order</button>
  </div>
)}