// Bọc controller async để mọi lỗi đều chảy về error handler tập trung.
export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
