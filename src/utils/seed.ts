/**
 * Gộp dữ liệu seed (src/data/*.json) vào dữ liệu đang lưu ở localStorage.
 *
 * Mỗi seed có `rev` (mặc định 1). Ghi nhớ rev đã áp dụng theo id:
 * - chưa nạp bao giờ → thêm vào
 * - đã nạp với rev cũ hơn và vẫn còn → cập nhật theo seed mới
 * - đã nạp nhưng người dùng đã xóa → không thêm lại
 */
export function applySeeds<T extends { id: string }>(
  current: T[],
  seeds: (T & { rev?: number })[],
  revsKey: string,
  legacyIdsKey?: string,
): T[] {
  const read = <V,>(key: string, fallback: V): V => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as V) : fallback;
    } catch {
      return fallback;
    }
  };
  const revs = read<Record<string, number>>(revsKey, {});
  if (legacyIdsKey) {
    read<string[]>(legacyIdsKey, []).forEach((id) => {
      if (!(id in revs)) revs[id] = 1;
    });
  }

  const result = [...current];
  seeds.forEach(({ rev = 1, ...rest }) => {
    const seed = rest as unknown as T;
    const done = revs[seed.id];
    if (done !== undefined && done >= rev) return;
    const idx = result.findIndex((x) => x.id === seed.id);
    if (idx >= 0) {
      if (done !== undefined) result[idx] = { ...result[idx], ...seed };
    } else if (done === undefined) {
      result.push(seed);
    }
    revs[seed.id] = rev;
  });
  localStorage.setItem(revsKey, JSON.stringify(revs));
  return result;
}
