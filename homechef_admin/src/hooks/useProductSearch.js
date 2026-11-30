import axios from 'axios';
import { useCallback, useEffect, useState } from 'react';
import api from '../api/axiosClient.js';

export default function useProductSearch({
  q = '',
  category = '',
  status = '',
  page = 1,
  limit = 15,
} = {}) {
  const [data, setData] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadCount, setReloadCount] = useState(0);

  const refetch = useCallback(() => {
    setReloadCount((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const requestParams = { page, limit };
        if (q) requestParams.q = q;
        if (category) requestParams.category = category;
        if (status) requestParams.status = status;

        const res = await api.get('/products', {
          params: requestParams,
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        setData(res.data?.data ?? []);
        setTotal(res.data?.total ?? 0);
      } catch (err) {
        if (
          axios.isCancel(err) ||
          err.code === 'ERR_CANCELED' ||
          err.name === 'CanceledError'
        ) {
          return;
        }
        if (!controller.signal.aborted) {
          setError(err.response?.data?.message || 'Không thể tải danh sách sản phẩm');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    load();
    return () => controller.abort();
  }, [q, category, status, page, limit, reloadCount]);

  return { data, total, loading, error, refetch };
}
