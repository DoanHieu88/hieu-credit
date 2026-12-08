import { Asset, Debt, Expense } from "../types";
import { adminUser, personName } from "./people";

export const RECEIVABLE_CATEGORY = "Phải thu";

export interface Receivable {
  userId: string;
  name: string;
  debt: number;
  transferred: number;
  expense: number;
  /** Còn phải thu = nợ − đã chuyển − chi hộ (âm nghĩa là mình đang nợ lại họ) */
  remaining: number;
}

/** Tính dư nợ người khác đang nợ mình — cùng công thức với Dashboard */
export function computeReceivables(debts: Debt[], expenses: Expense[]): Receivable[] {
  const ids = new Set([...debts.map((d) => d.userId), ...expenses.map((e) => e.userId)]);
  return Array.from(ids)
    .filter((id) => id !== adminUser?.id)
    .map((userId) => {
      const mine = debts.filter((d) => d.userId === userId);
      const debt = mine.reduce((s, d) => s + d.amount, 0);
      const transferred = mine.filter((d) => d.transferred).reduce((s, d) => s + d.amount, 0);
      const expense = expenses.filter((e) => e.userId === userId).reduce((s, e) => s + e.amount, 0);
      return {
        userId,
        name: personName(userId),
        debt,
        transferred,
        expense,
        remaining: debt - transferred - expense,
      };
    })
    .filter((r) => r.remaining !== 0);
}

const fmt = (n: number) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(n);

/** Đổi phải thu thành dòng tài sản chỉ đọc (id bắt đầu bằng "recv-") */
export const receivableToAsset = (r: Receivable): Asset => ({
  id: `recv-${r.userId}`,
  name: r.remaining > 0 ? `${r.name} đang nợ` : `Mình nợ lại ${r.name}`,
  category: RECEIVABLE_CATEGORY,
  cost: r.remaining,
  value: r.remaining,
  note: `Nợ ${fmt(r.debt)} − đã chuyển ${fmt(r.transferred)} − chi hộ ${fmt(r.expense)} · tự động từ tab Dư Nợ`,
});

export const isReceivableRow = (a: Asset) => a.id.startsWith("recv-");
