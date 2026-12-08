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

/** Khoản tài sản / đầu tư — chỉ admin quản lý */
export interface Asset {
  id: string;
  name: string;
  /** Danh mục tài khoản, vd "Ngân hàng", "Chứng khoán" */
  category: string;
  /** Vốn đã bỏ ra */
  cost: number;
  /** Giá trị hiện tại (VNĐ) — tự tính lại khi F5 nếu có priceSource */
  value: number;
  note: string;
  /** Nguồn giá tự động: Binance (crypto, giá USDT) hoặc bảng giá VPS (chứng khoán VN) */
  priceSource?: "binance" | "vnstock";
  /** Mã: "SOL", "SHB"... */
  symbol?: string;
  /** Số lượng coin / cổ phiếu đang nắm */
  quantity?: number;
  /** Giá lần cập nhật gần nhất (USDT với crypto, VNĐ với cổ phiếu) */
  lastPrice?: number;
  /** Thời điểm cập nhật giá (ISO) */
  priceAt?: string;
}

/** Khoản nợ của chính mình (vay ngân hàng, thẻ tín dụng, vay người quen...) — chỉ admin */
export interface Liability {
  id: string;
  name: string;
  /** Chủ nợ, vd "VPBank", "Thẻ tín dụng TCB" */
  lender: string;
  /** Dư nợ còn lại */
  remaining: number;
  /** Số tiền phải trả mỗi tháng */
  monthlyPayment: number;
  /** Lãi suất %/năm (0 nếu không lãi) */
  interestRate: number;
  /** Ngày đến hạn trong tháng (1–31), 0 = không cố định */
  dueDay: number;
  note: string;
}

/** Khoản chi cố định hàng tháng — chỉ admin */
export interface FixedExpense {
  id: string;
  name: string;
  category: string;
  amount: number;
  /** Ngày đến hạn trong tháng (1–31), 0 = không cố định — dùng khi đóng hằng tháng */
  dueDay: number;
  /** Chu kỳ đóng (tháng), mặc định 1. `amount` luôn là số tiền quy ra mỗi tháng */
  periodMonths?: number;
  /** Hạn đóng kế tiếp (YYYY-MM-DD) — dùng khi chu kỳ > 1 tháng */
  nextDueDate?: string;
  note: string;
}
