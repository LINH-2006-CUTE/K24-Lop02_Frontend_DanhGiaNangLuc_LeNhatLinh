import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../api/axiosClient.js';
import { categoryNames } from '../data/sample.js';

const FALLBACK_CATEGORIES = Object.entries(categoryNames).map(([id, name]) => ({ id, name }));
const SKU_REGEX = /^[A-Z]{3}\d{5}$/;
const KNOWN_FIELDS = new Set(['name', 'sku', 'category', 'price', 'stock', 'status']);

const INITIAL_VALUES = {
  name: '',
  sku: '',
  category: '',
  price: '',
  stock: '',
  status: 'active',
};

function validateProduct(values) {
  const errors = {};

  const trimmedName = values.name.trim();
  if (trimmedName.length < 3 || trimmedName.length > 100) {
    errors.name = 'Tên sản phẩm từ 3 đến 100 ký tự';
  }

  const trimmedSku = values.sku.trim();
  if (!values.category) {
    errors.category = 'Vui lòng chọn danh mục';
  }

  const priceStr = String(values.price).trim();
  const priceNum = Number(priceStr);
  if (!priceStr || Number.isNaN(priceNum) || priceNum <= 0) {
    errors.price = 'Giá phải lớn hơn 0';
  }

  const stockStr = String(values.stock).trim();
  const stockNum = Number(stockStr);
  if (
    stockStr === '' ||
    Number.isNaN(stockNum) ||
    !Number.isInteger(stockNum) ||
    stockNum < 0
  ) {
    errors.stock = 'Tồn kho là số nguyên không âm';
  }

  if (!['active', 'inactive'].includes(values.status)) {
    errors.status = 'Trạng thái không hợp lệ';
  }
  
  if (!SKU_REGEX.test(trimmedSku)) {
    errors.sku = 'SKU phải đúng dạng ABC12345 (3 chữ in hoa và 5 chữ số)';
  }

  return errors;
}

export default function ProductFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [values, setValues] = useState(INITIAL_VALUES);
  const [categories, setCategories] = useState(FALLBACK_CATEGORIES);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [loadingProduct, setLoadingProduct] = useState(isEdit);
  const [loadError, setLoadError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchProduct = useCallback(
    async (signal) => {
      if (!isEdit) return;
      setLoadingProduct(true);
      setLoadError(null);
      try {
        const res = await api.get(`/products/${id}`, { signal });
        const p = res.data;
        setValues({
          name: p.name ?? '',
          sku: p.sku ?? '',
          category: p.category ?? '',
          price: p.price !== undefined && p.price !== null ? String(p.price) : '',
          stock: p.stock !== undefined && p.stock !== null ? String(p.stock) : '',
          status: p.status ?? 'active',
        });
      } catch (err) {
        if (err.code === 'ERR_CANCELED' || err.name === 'CanceledError') return;
        setLoadError(err.response?.data?.message || 'Không tải được thông tin sản phẩm');
      } finally {
        if (!signal?.aborted) {
          setLoadingProduct(false);
        }
      }
    },
    [id, isEdit],
  );

  useEffect(() => {
    const controller = new AbortController();

    api
      .get('/categories', { signal: controller.signal })
      .then((res) => {
        if (Array.isArray(res.data) && res.data.length > 0) {
          setCategories(res.data);
        }
      })
      .catch(() => {
      });

    if (isEdit) {
      fetchProduct(controller.signal);
    }

    return () => controller.abort();
  }, [fetchProduct, isEdit]);

  const handleChange = (field) => (event) => {
    const value = event.target.value;
    setValues((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (submitError) {
      setSubmitError(null);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;
    const errors = validateProduct(values);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    setFieldErrors({});
    setSubmitError(null);

    const payload = {
      name: values.name.trim(),
      sku: values.sku.trim(),
      category: values.category,
      price: Number(values.price),
      stock: Number(values.stock),
      status: values.status,
    };

    try {
      if (isEdit) {
        await api.put(`/products/${id}`, payload);
      } else {
        await api.post('/products', payload);
      }
      navigate('/products', {
        state: {
          successMessage: isEdit
            ? 'Đã cập nhật sản phẩm'
            : 'Đã thêm sản phẩm',
        },
      });
    } catch (err) {
      const errData = err.response?.data;
      if (errData?.field && KNOWN_FIELDS.has(errData.field) && errData?.message) {
        setFieldErrors({ [errData.field]: errData.message });
      } else {
        setSubmitError(errData?.message || 'Không thể lưu sản phẩm, vui lòng thử lại');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="page-section form-section">
      <div className="page-toolbar">
        <h1 className="page-title">
          {isEdit ? 'Chỉnh sửa sản phẩm' : 'Thêm sản phẩm'}
        </h1>
        <Link to="/products" className="btn-secondary">
          Quay lại
        </Link>
      </div>

      {loadingProduct ? (
        <div className="state-box" role="status" data-testid="loading">
          <p className="state-text">Đang tải thông tin sản phẩm...</p>
        </div>
      ) : loadError ? (
        <div className="state-box state-box-error" role="alert" data-testid="error-message">
          <p className="state-error-text">{loadError}</p>
          <div className="state-actions">
            <button
              type="button"
              className="btn-secondary"
              data-testid="retry-button"
              onClick={() => fetchProduct()}
            >
              Thử lại
            </button>
            <Link to="/products" className="btn-primary">
              Về danh sách
            </Link>
          </div>
        </div>
      ) : (
        <form className="product-form" data-testid="product-form" onSubmit={handleSubmit} noValidate>
          {submitError && (
            <div className="alert alert-error" role="alert">
              <span>{submitError}</span>
            </div>
          )}

          <div className="form-group">
            <label htmlFor="name" className="form-label">
              Tên sản phẩm <span className="required">*</span>
            </label>
            <input
              id="name"
              name="name"
              type="text"
              className={`form-input ${fieldErrors.name ? 'input-error' : ''}`}
              value={values.name}
              onChange={handleChange('name')}
              placeholder="Ví dụ: Nồi inox 3 đáy 24cm"
              disabled={submitting}
            />
            {fieldErrors.name && (
              <p className="field-error" role="alert" data-testid="field-error-name">
                {fieldErrors.name}
              </p>
            )}
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="sku" className="form-label">
                SKU <span className="required">*</span>
              </label>
              <input
                id="sku"
                name="sku"
                type="text"
                className={`form-input ${fieldErrors.sku ? 'input-error' : ''}`}
                value={values.sku}
                onChange={handleChange('sku')}
                placeholder="Ví dụ: NOC00001"
                disabled={submitting}
              />
              {fieldErrors.sku && (
                <p className="field-error" role="alert" data-testid="field-error-sku">
                  {fieldErrors.sku}
                </p>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="category" className="form-label">
                Danh mục <span className="required">*</span>
              </label>
              <select
                id="category"
                name="category"
                className={`form-input ${fieldErrors.category ? 'input-error' : ''}`}
                value={values.category}
                onChange={handleChange('category')}
                disabled={submitting}
              >
                <option value="">-- Chọn danh mục --</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
              {fieldErrors.category && (
                <p className="field-error" role="alert" data-testid="field-error-category">
                  {fieldErrors.category}
                </p>
              )}
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="price" className="form-label">
                Giá (VNĐ) <span className="required">*</span>
              </label>
              <input
                id="price"
                name="price"
                type="number"
                min="1"
                step="1000"
                className={`form-input ${fieldErrors.price ? 'input-error' : ''}`}
                value={values.price}
                onChange={handleChange('price')}
                placeholder="Ví dụ: 890000"
                disabled={submitting}
              />
              {fieldErrors.price && (
                <p className="field-error" role="alert" data-testid="field-error-price">
                  {fieldErrors.price}
                </p>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="stock" className="form-label">
                Tồn kho <span className="required">*</span>
              </label>
              <input
                id="stock"
                name="stock"
                type="number"
                min="0"
                step="1"
                className={`form-input ${fieldErrors.stock ? 'input-error' : ''}`}
                value={values.stock}
                onChange={handleChange('stock')}
                placeholder="Ví dụ: 10"
                disabled={submitting}
              />
              {fieldErrors.stock && (
                <p className="field-error" role="alert" data-testid="field-error-stock">
                  {fieldErrors.stock}
                </p>
              )}
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="status" className="form-label">
              Trạng thái
            </label>
            <select
              id="status"
              name="status"
              className={`form-input ${fieldErrors.status ? 'input-error' : ''}`}
              value={values.status}
              onChange={handleChange('status')}
              disabled={submitting}
            >
              <option value="active">Đang bày bán</option>
              <option value="inactive">Tạm ngưng bán</option>
            </select>
            {fieldErrors.status && (
              <p className="field-error" role="alert" data-testid="field-error-status">
                {fieldErrors.status}
              </p>
            )}
          </div>

          <div className="form-actions">
            <Link to="/products" className="btn-secondary">
              Huỷ
            </Link>
            <button
              type="submit"
              className="btn-primary"
              data-testid="submit-button"
              disabled={submitting}
            >
              {submitting
                ? 'Đang lưu...'
                : isEdit
                  ? 'Lưu thay đổi'
                  : 'Lưu sản phẩm'}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
