import { useState } from "react";
import toast from "react-hot-toast";
import { useAddresses } from "../hooks/useAddresses";
import AddressForm from "./AddressForm";

export default function AddressBook() {
  const { addresses, loading, error, add, update, setDefault, remove } = useAddresses();
  const [mode, setMode] = useState(null); // null | "new" | an address object being edited
  const [busyId, setBusyId] = useState(null);

  const run = async (id, action, successMessage) => {
    setBusyId(id);
    try {
      await action();
      if (successMessage) toast.success(successMessage);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = (a) => {
    if (!window.confirm("Delete this address?")) return;
    run(a.id, () => remove(a.id), "Address deleted");
  };

  const closeAfter = (action, message) => async (payload) => {
    await action(payload);
    toast.success(message);
    setMode(null);
  };

  const linkBtn =
    "text-xs text-stone-500 underline hover:text-stone-900 disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <section className="border border-stone-200 p-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-medium uppercase tracking-wider text-stone-600">
          Saved addresses
        </h2>
        {mode === null && !loading && (
          <button
            onClick={() => setMode("new")}
            className="border border-stone-900 px-4 py-2 text-xs font-semibold uppercase tracking-wider transition hover:bg-stone-900 hover:text-white"
          >
            Add new
          </button>
        )}
      </div>

      {error && <p className="mt-4 text-sm text-red-700">{error}</p>}

      {mode === "new" && (
        <div className="mt-6">
          <AddressForm
            onSubmit={closeAfter(add, "Address saved")}
            onCancel={() => setMode(null)}
          />
        </div>
      )}

      {loading ? (
        <div className="mt-4 h-24 animate-pulse bg-stone-200" />
      ) : (
        <ul className="mt-4 space-y-4">
          {addresses.length === 0 && mode !== "new" && !error && (
            <li className="text-sm text-stone-500">
              No saved addresses yet. Add one to check out faster.
            </li>
          )}

          {addresses.map((a) => {
            const editing = mode && mode !== "new" && mode.id === a.id;

            return (
              <li key={a.id} className="border border-stone-200 p-4">
                {editing ? (
                  <AddressForm
                    initial={a}
                    submitLabel="Update address"
                    onSubmit={closeAfter((p) => update(a.id, p), "Address updated")}
                    onCancel={() => setMode(null)}
                  />
                ) : (
                  <>
                    <div className="flex items-start justify-between gap-4">
                      <div className="text-sm text-stone-700">
                        <p className="font-medium text-stone-900">{a.full_name}</p>
                        <p>{a.line1}</p>
                        {a.line2 && <p>{a.line2}</p>}
                        <p>{a.city}, {a.state} {a.postal_code}</p>
                        <p className="mt-1 text-stone-500">Mobile: {a.phone}</p>
                      </div>
                      {a.is_default && (
                        <span className="shrink-0 bg-stone-900 px-2 py-1 text-[10px] uppercase tracking-wider text-white">
                          Default
                        </span>
                      )}
                    </div>

                    <div className="mt-4 flex gap-4">
                      <button onClick={() => setMode(a)} disabled={busyId === a.id} className={linkBtn}>
                        Edit
                      </button>
                      {!a.is_default && (
                        <button
                          onClick={() => run(a.id, () => setDefault(a.id), "Default address updated")}
                          disabled={busyId === a.id}
                          className={linkBtn}
                        >
                          Set as default
                        </button>
                      )}
                      <button onClick={() => handleDelete(a)} disabled={busyId === a.id} className={linkBtn}>
                        Delete
                      </button>
                    </div>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}