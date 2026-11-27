// Mỗi khóa học có một màu bìa vở, chọn ổn định theo danh mục (hoặc id khóa học).
const COVERS = ['#2748ae', '#0f766e', '#86316f', '#a8620b', '#2f6b3b', '#3b4a6b'];

export function coverFor(course) {
  const key = String(course?.category?.id || course?.id || '');
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return COVERS[h % COVERS.length];
}
