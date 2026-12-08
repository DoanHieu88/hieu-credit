import { Asset } from "../types";
import seedAssets from "../data/assets.json";
import { applySeeds } from "./seed";

export const ASSETS_KEY = "debtapp_assets";

/** Đọc tài sản từ localStorage, gộp seed (src/data/assets.json) và ghi lại */
export function readAssets(): Asset[] {
  let current: Asset[] = [];
  try {
    current = JSON.parse(localStorage.getItem(ASSETS_KEY) || "[]") as Asset[];
  } catch {
    /* dữ liệu hỏng → bắt đầu lại từ rỗng */
  }
  const merged = applySeeds(
    current,
    seedAssets as Asset[],
    "debtapp_assets_seed_revs",
    "debtapp_assets_seeded_ids",
  );
  localStorage.setItem(ASSETS_KEY, JSON.stringify(merged));
  return merged;
}
