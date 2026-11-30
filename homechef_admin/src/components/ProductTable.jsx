import ProductRow from './ProductRow.jsx';

export default function ProductTable({
  products = [],
  categories = [],
  onDelete,
  deletingId = null,
}) {
  return (
    <div className="table-container">
      <table className="product-table" data-testid="product-table">
        <thead>
          <tr>
            <th>Tên</th>
            <th>SKU</th>
            <th>Danh mục</th>
            <th>Giá</th>
            <th>Tồn kho</th>
            <th>Trạng thái</th>
            <th>Thao tác</th>
          </tr>
        </thead>
        <tbody>
          {products.map((product) => (
            <ProductRow
              key={product.id}
              product={product}
              categories={categories}
              onDelete={onDelete}
              deletingId={deletingId}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
