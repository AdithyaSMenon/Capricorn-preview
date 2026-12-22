export const names = { products: 'Product', categories: 'Category', brands: 'Brand' };
export const smallPhoto = 600;

export function webLink(value) {
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password;
  } catch { return false; }
}

export function describeError(error) {
  if (error.code === '23505') return 'This entry already exists. Please check the name.';
  if (error.code === '23503') return 'Another record depends on this entry. Check its linked products.';
  if (['42501', 'PGRST116'].includes(error.code)) return 'Check your admin access and refresh the list. This entry may have changed.';
  return error.message || 'Check your connection and try again.';
}
