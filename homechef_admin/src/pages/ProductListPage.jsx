import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../api/axiosClient.js';
import ConfirmModal from '../components/ConfirmModal.jsx';
import ProductTable from '../components/ProductTable.jsx';
import { categoryNames } from '../data/sample.js';
import useDebounce from '../hooks/useDebounce.js';
import useProductSearch from '../hooks/useProductSearch.js';

const PAGE_SIZE = 15;
const FALLBACK_CATEGORIES = Object.entries(categoryNames).map(([id, name]) => ({ id, name }));

function parsePage(raw) {
  if (!raw) return 1;
  const num = Number(raw);
  if (!Number.isInteger(num) || num < 1) return 1;
  return num;
}

function buildSearchParams({ q, category, status, page }) {
  const next = new URLSearchParams();
  const trimmedQ = q.trim();
  if (trimmedQ) next.set('q', trimmedQ);
  if (category) next.set('category', category);
  if (status) next.set('status', status);
  if (page > 1) next.set('page', String(page));
  return next;
}

export default function ProductListPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const urlQ = (searchParams.get('q') ?? '').trim();
  const urlCategory = searchParams.get('category') ?? '';
  const urlStatus = searchParams.get('status') ?? '';
  const currentPage = parsePage(searchParams.get('page'));

  const [searchInput, setSearchInput] = useState(() => searchParams.get('q') ?? '');
  const debouncedSearch = useDebounce(searchInput, 450);

  const [categories, setCategories] = useState(FALLBACK_CATEGORIES);
  const [actionError, setActionError] = useState(null);
  const [feedback, setFeedback] = useState(() => location.state?.successMessage || null);

  const [productToDelete, setProductToDelete] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const {
    data: products,
    total,
    loading,
    error,
    refetch,
  } = useProductSearch({
    q: urlQ,
    category: urlCategory,
    status: urlStatus,
    page: currentPage,
    limit: PAGE_SIZE,
  });

  const totalPages = total > 0 ? Math.ceil(total / PAGE_SIZE) : 1;

  useEffect(() => {
    if (location.state?.successMessage) {
      navigate(`${location.pathname}${location.search}`, { replace: true, state: {} });
    }
  }, [location.pathname, location.search, location.state, navigate]);

  useEffect(() => {
    const controller = new AbortController();
    api
      .get('/categories', { signal: controller.signal })
      .then((res) => {
        if (Array.isArray(res.data) && res.data.length > 0) {
          setCategories(res.data);
        }
      })
      .catch(() => {});

    return () => controller.abort();
  }, []);

  // Đồng bộ từ URL vào ô tìm kiếm khi người dùng mở link hoặc bấm Back/Forward
  useEffect(() => {
    const rawUrlQ = searchParams.get('q') ?? '';
    setSearchInput((prev) => (prev.trim() === rawUrlQ.trim() ? prev : rawUrlQ));
  }, [searchParams]);

  // Chỉ cập nhật URL (và quay về trang 1) sau khi người dùng ngừng gõ 450 ms
  useEffect(() => {
    if (debouncedSearch !== searchInput) return;
    const trimmed = debouncedSearch.trim();
    if (trimmed === urlQ) return;

    setSearchParams(
      buildSearchParams({
        q: trimmed,
        category: urlCategory,
        status: urlStatus,
        page: 1,
      }),
    );
  }, [debouncedSearch, searchInput, urlQ, urlCategory, urlStatus, setSearchParams]);

  // Xử lý trường hợp biên: số trang trên URL vượt quá tổng số trang thực tế (ví dụ page=999)
  useEffect(() => {
    if (!loading && !error && total > 0 && currentPage > totalPages) {
      setSearchParams(
        buildSearchParams({
          q: urlQ,
          category: urlCategory,
          status: urlStatus,
          page: totalPages,
        }),
        { replace: true },
      );
    }
  }, [loading, error, total, currentPage, totalPages, urlQ, urlCategory, urlStatus, setSearchParams]);

  const handleCategoryChange = (event) => {
    setSearchParams(
      buildSearchParams({
        q: urlQ,
        category: event.target.value,
        status: urlStatus,
        page: 1,
      }),
    );
  };

  const handleStatusChange = (event) => {
    setSearchParams(
      buildSearchParams({
        q: urlQ,
        category: urlCategory,
        status: event.target.value,
        page: 1,
      }),
    );
  };

  const handlePageChange = (nextPage) => {
    if (nextPage < 1 || nextPage > totalPages || nextPage === currentPage) return;
    setSearchParams(
      buildSearchParams({
        q: urlQ,
        category: urlCategory,
        status: urlStatus,
        page: nextPage,
      }),
    );
  };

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
      refetch();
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
        <Link to="/products/new" className="btn-primary" data-testid="add-button">
          Thêm sản phẩm
        </Link>
      </div>

      <div className="filter-bar">
        <div className="filter-field filter-field-search">
          <label htmlFor="search-input" className="filter-label">
            Tìm kiếm
          </label>
          <input
            id="search-input"
            type="search"
            className="form-input"
            data-testid="search-input"
            placeholder="Tìm theo tên hoặc SKU..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>

        <div className="filter-field">
          <label htmlFor="category-filter" className="filter-label">
            Danh mục
          </label>
          <select
            id="category-filter"
            className="form-input"
            data-testid="category-filter"
            value={urlCategory}
            onChange={handleCategoryChange}
          >
            <option value="">Tất cả</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-field">
          <label htmlFor="status-filter" className="filter-label">
            Trạng thái
          </label>
          <select
            id="status-filter"
            className="form-input"
            data-testid="status-filter"
            value={urlStatus}
            onChange={handleStatusChange}
          >
            <option value="">Tất cả</option>
            <option value="active">Đang bày bán</option>
            <option value="inactive">Tạm ngưng bán</option>
          </select>
        </div>
      </div>

      {feedback && (
        <div className="alert alert-success" role="status" data-testid="toast">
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
        <div className="state-box" role="status" data-testid="loading">
          <p className="state-text">Đang tải danh sách sản phẩm...</p>
        </div>
      ) : error ? (
        <div className="state-box state-box-error" role="alert" data-testid="error-message">
          <p className="state-error-text">{error}</p>
          <button
            type="button"
            className="btn-secondary"
            data-testid="retry-button"
            onClick={refetch}
          >
            Thử lại
          </button>
        </div>
      ) : products.length === 0 ? (
        <div className="state-box" data-testid="empty-state">
          <p className="state-text">Chưa có sản phẩm nào.</p>
        </div>
      ) : (
        <>
          <ProductTable
            products={products}
            categories={categories}
            deletingId={deletingId}
            onDelete={(product) => {
              setActionError(null);
              setProductToDelete(product);
            }}
          />

          <nav className="pagination-bar" aria-label="Phân trang" data-testid="pagination">
            <button
              type="button"
              className="btn-secondary"
              data-testid="page-prev"
              disabled={currentPage <= 1}
              onClick={() => handlePageChange(currentPage - 1)}
            >
              Trước
            </button>
            <span className="page-current" data-testid="page-current">
              {currentPage} / {totalPages}
            </span>
            <button
              type="button"
              className="btn-secondary"
              data-testid="page-next"
              disabled={currentPage >= totalPages}
              onClick={() => handlePageChange(currentPage + 1)}
            >
              Sau
            </button>
          </nav>
        </>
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
