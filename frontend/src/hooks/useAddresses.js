import { useCallback, useEffect, useState } from "react";
import { deleteApiData, getApiData, postApiData, putApiData } from "../api/apiservice";
import { apiList } from "../api/apiList";

export function useAddresses() {
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await getApiData(apiList.addresses);
        if (!cancelled) setAddresses(res.data);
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
  }, []);

  // Every endpoint returns the full list, so we replace our copy.
  // No try/catch: errors propagate to the component that knows how to show them.
  const add = useCallback(async (payload) => {
    const res = await postApiData(apiList.addresses, payload);
    setAddresses(res.data);
  }, []);

  const update = useCallback(async (id, payload) => {
    const res = await putApiData(`${apiList.addresses}/${id}`, payload);
    setAddresses(res.data);
  }, []);

  const setDefault = useCallback(async (id) => {
    const res = await postApiData(`${apiList.addresses}/${id}/default`);
    setAddresses(res.data);
  }, []);

  const remove = useCallback(async (id) => {
    const res = await deleteApiData(`${apiList.addresses}/${id}`);
    setAddresses(res.data);
  }, []);

  return { addresses, loading, error, add, update, setDefault, remove };
}