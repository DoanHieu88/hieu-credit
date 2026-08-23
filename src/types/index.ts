export type Role = "admin" | "user";

export interface User {
  id: string;
  username: string;
  name: string;
  role: Role;
  avatar: string;
}

export interface UserWithPassword extends User {
  password: string;
}

export interface Debt {
  id: string;
  userId: string;
  /** Loại nợ (category) — do admin chọn từ danh sách */
  category: string;
  /** Tên khoản nợ cụ thể — do admin đặt tên, vd "Tiền thuê nhà tháng 8" */
  debtName: string;
  /** Số tiền nợ */
  amount: number;
  /** Ghi chú nội bộ của admin */
  note: string;
  /** Ghi chú của user — user tự thêm để cân đối */
  userNote: string;
  createdAt: string;
  /** User đã chuyển tiền khoản này hay chưa */
  transferred: boolean;
}

export interface Expense {
  id: string;
  userId: string;
  category: string;
  /** Tên khoản chi cụ thể */
  expenseName: string;
  amount: number;
  /** Ghi chú admin */
  note: string;
  /** Ghi chú của user */
  userNote: string;
  createdAt: string;
  paidAt: string;
  /** User đã chuyển tiền khoản này hay chưa */
  transferred: boolean;
}

export interface AuthContextType {
  currentUser: User | null;
  loading: boolean;
  login: (
    username: string,
    password: string,
  ) => { success: boolean; message?: string; user?: User };
  logout: () => void;
  isAdmin: () => boolean;
  updateUserName: (newName: string) => Promise<void>;
}

export interface DataContextType {
  debts: Debt[];
  expenses: Expense[];
  loading: boolean;
  reload: () => Promise<void>;
  getDebtsByUser: (userId: string) => Debt[];
  getAllDebts: () => Debt[];
  addDebt: (data: Omit<Debt, "id" | "createdAt">) => Promise<void>;
  updateDebt: (id: string, updates: Partial<Debt>) => Promise<void>;
  deleteDebt: (id: string) => Promise<void>;
  clearDebtsByUser: (userId: string) => Promise<void>;
  markAllDebtsTransferredByUser: (
    userId: string,
    transferred: boolean,
  ) => Promise<void>;
  getExpensesByUser: (userId: string) => Expense[];
  getAllExpenses: () => Expense[];
  addExpense: (
    data: Omit<Expense, "id" | "createdAt" | "paidAt">,
  ) => Promise<void>;
  updateExpense: (id: string, updates: Partial<Expense>) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;
  clearExpensesByUser: (userId: string) => Promise<void>;
  markAllExpensesTransferredByUser: (
    userId: string,
    transferred: boolean,
  ) => Promise<void>;
}
