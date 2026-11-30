import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import api from '../api/axiosClient.js';
import ConfirmModal from '../components/ConfirmModal.jsx';
import ProductTable from '../components/ProductTable.jsx';
import { categoryNames } from '../data/sample.js';

const FALLBACK_CATEGORIES = Object.entries(categoryNames).map(([id, name]) => ({ id, name }));

export default function ProductListPage() {
  const location = useLocation();
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState(FALLBACK_CATEGORIES);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [feedback, setFeedback] = useState(() => location.state?.successMessage || null);

  const [productToDelete, setProductToDelete] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    if (location.state?.successMessage) {
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.pathname, location.state, navigate]);

  const fetchProducts = useCallback(async (signal) => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/products', { signal });
      setProducts(res.data?.data ?? []);
    } catch (err) {
      if (err.code === 'ERR_CANCELED' || err.name === 'CanceledError') return;
      setError(err.response?.data?.message || 'Không thể tải danh sách sản phẩm');
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchProducts(controller.signal);

    api
      .get('/categories', { signal: controller.signal })
      .then((res) => {
        if (Array.isArray(res.data) && res.data.length > 0) {
          setCategories(res.data);
        }
      })
      .catch(() => {
      });

    return () => controller.abort();
  }, [fetchProducts]);

  const handleConfirmDelete = async () => {
    if (!productToDelete) return;
    const target = productToDelete;
    setDeletingId(target.id);
    setActionError(null);
    setFeedback(null);

    try {
      await api.delete(`/products/${target.id}`);
      setProductToDelete(null);
      setFeedback(`Đã xoá sản phẩm "${target.name}"`);
      await fetchProducts();
    } catch (err) {
      setProductToDelete(null);
      setActionError(err.response?.data?.message || 'Xoá sản phẩm thất bại, vui lòng thử lại');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section className="page-section">
      <div className="page-toolbar">
        <h1 className="page-title">Sản phẩm</h1>
        <Link to="/products/new" className="btn-primary">
          Thêm sản phẩm
        </Link>
      </div>

      {feedback && (
        <div className="alert alert-success" role="status">
          <span>{feedback}</span>
          <button
            type="button"
            className="alert-close"
            aria-label="Đóng thông báo"
            onClick={() => setFeedback(null)}
          >
            ×
          </button>
        </div>
      )}

      {actionError && (
        <div className="alert alert-error" role="alert">
          <span>{actionError}</span>
          <button
            type="button"
            className="alert-close"
            aria-label="Đóng thông báo lỗi"
            onClick={() => setActionError(null)}
          >
            ×
          </button>
        </div>
      )}

      {loading ? (
        <div className="state-box" role="status">
          <p className="state-text">Đang tải danh sách sản phẩm...</p>
        </div>
      ) : error ? (
        <div className="state-box state-box-error" role="alert">
          <p className="state-error-text">{error}</p>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => fetchProducts()}
          >
            Thử lại
          </button>
        </div>
      ) : products.length === 0 ? (
        <div className="state-box">
          <p className="state-text">Chưa có sản phẩm nào.</p>
        </div>
      ) : (
        <ProductTable
          products={products}
          categories={categories}
          deletingId={deletingId}
          onDelete={(product) => {
            setActionError(null);
            setProductToDelete(product);
          }}
        />
      )}

      <ConfirmModal
        open={Boolean(productToDelete)}
        title="Xác nhận xoá sản phẩm"
        message={
          productToDelete
            ? `Bạn có chắc chắn muốn xoá sản phẩm "${productToDelete.name}" (${productToDelete.sku})?`
            : ''
        }
        loading={Boolean(deletingId)}
        onCancel={() => !deletingId && setProductToDelete(null)}
        onConfirm={handleConfirmDelete}
      />
    </section>
  );
}
