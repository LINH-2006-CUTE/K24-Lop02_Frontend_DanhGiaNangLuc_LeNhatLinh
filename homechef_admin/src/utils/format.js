import { categoryNames as defaultCategoryNames } from '../data/sample.js';

export function formatPrice(price) {
  const num = Number(price);
  if (Number.isNaN(num)) return '0 ₫';
  return `${num.toLocaleString('vi-VN')} ₫`;
}

export function getCategoryName(categoryId, categories = []) {
  const found = categories.find((c) => c.id === categoryId);
  if (found) return found.name;
  return defaultCategoryNames[categoryId] || categoryId;
}

export function getStatusLabel(status) {
  return status === 'inactive' ? 'Tạm ngưng bán' : 'Đang bày bán';
}
