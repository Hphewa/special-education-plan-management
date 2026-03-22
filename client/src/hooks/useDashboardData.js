import { useEffect, useState } from "react";
import { extractErrorMessage } from "../lib/api";

export function useDashboardData(loader) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = async () => {
    try {
      setLoading(true);
      setError("");
      const result = await loader();
      setData(result);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [loader]);

  return { data, loading, error, reload: load };
}
