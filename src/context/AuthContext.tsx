import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import usersData from "../data/users.json";
import { User, AuthContextType, UserWithPassword } from "../types";

const AuthContext = createContext<AuthContextType | null>(null);

const SCRIPT_URL = process.env.REACT_APP_SCRIPT_URL ?? "";

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem("debtapp_user");
    if (saved) {
      try {
        setCurrentUser(JSON.parse(saved));
      } catch {
        localStorage.removeItem("debtapp_user");
      }
    }
    setLoading(false);
  }, []);

  const login = (username: string, password: string) => {
    const found = (usersData as UserWithPassword[]).find(
      (u) => u.username === username && u.password === password,
    );
    if (found) {
      const { password: _pw, ...safeUser } = found;
      setCurrentUser(safeUser);
      localStorage.setItem("debtapp_user", JSON.stringify(safeUser));
      return { success: true, user: safeUser };
    }
    return {
      success: false,
      message: "Tên đăng nhập hoặc mật khẩu không đúng",
    };
  };

  const logout = () => {
    setCurrentUser(null);
    localStorage.removeItem("debtapp_user");
  };

  const isAdmin = () => currentUser?.role === "admin";

  const updateUserName = useCallback(
    async (newName: string) => {
      if (!currentUser) throw new Error("Chưa đăng nhập");

      // Cập nhật qua Google Apps Script
      if (SCRIPT_URL) {
        const url = `${SCRIPT_URL}?${new URLSearchParams({
          action: "updateUserName",
          resource: "users",
          payload: JSON.stringify({ userId: currentUser.id, newName }),
        })}`;
        const res = await fetch(url, { redirect: "follow" });
        const text = await res.text();
        if (text.trim().startsWith("<")) {
          throw new Error("Apps Script trả về HTML — kiểm tra lại deployment");
        }
        const data = JSON.parse(text);
        if (data && data.error) {
          throw new Error(data.error);
        }
      }

      // Cập nhật state local
      const updatedUser = { ...currentUser, name: newName };
      setCurrentUser(updatedUser);
      localStorage.setItem("debtapp_user", JSON.stringify(updatedUser));
    },
    [currentUser],
  );

  return (
    <AuthContext.Provider
      value={{ currentUser, loading, login, logout, isAdmin, updateUserName }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be inside AuthProvider");
  return ctx;
};
