import { Link } from 'react-router-dom';
import { formatPrice, getCategoryName, getStatusLabel } from '../utils/format.js';

export default function ProductRow({
  product,
  categories = [],
  onDelete,
  deletingId = null,
}) {
  const isOutOfStock = Number(product.stock) === 0;
  const isDeleting = deletingId === product.id;

  return (
    <tr data-testid="product-row">
      <td data-label="Tên" className="cell-name">
        {product.name}
      </td>
      <td data-label="SKU" className="cell-sku">
        {product.sku}
      </td>
      <td data-label="Danh mục">
        {getCategoryName(product.category, categories)}
      </td>
      <td data-label="Giá" className="cell-price">
        {formatPrice(product.price)}
      </td>
      <td data-label="Tồn kho" className="cell-stock">
        {isOutOfStock ? (
          <span className="stock-empty">Cháy hàng</span>
        ) : (
          product.stock
        )}
      </td>
      <td data-label="Trạng thái">
        <span
          data-testid="product-status"
          className={`status-badge status-${product.status === 'inactive' ? 'inactive' : 'active'}`}
        >
          {getStatusLabel(product.status)}
        </span>
      </td>
      <td data-label="Thao tác" className="cell-actions">
        <div className="actions-group">
          <Link
            to={`/products/${product.id}/edit`}
            className="btn-action btn-edit"
            data-testid="edit-button"
          >
            Sửa
          </Link>
          <button
            type="button"
            className="btn-action btn-delete"
            data-testid="delete-button"
            disabled={isDeleting}
            onClick={() => onDelete?.(product)}
          >
            {isDeleting ? 'Đang xoá' : 'Xoá'}
          </button>
        </div>
      </td>
    </tr>
  );
}
