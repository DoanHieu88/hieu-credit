import { User } from "../types";
import usersData from "../data/users.json";

/**
 * Người nợ gồm 2 loại:
 * - user đăng nhập (users.json) → userId = id của user
 * - người ngoài, không có tài khoản → userId = "ext:<tên>"
 */
export const EXT_PREFIX = "ext:";
export const isExternalId = (id: string) => id.startsWith(EXT_PREFIX);
export const externalId = (name: string) => `${EXT_PREFIX}${name.trim()}`;

const users = usersData as User[];
export const loginUsers = users.filter((u) => u.role === "user");
export const adminUser = users.find((u) => u.role === "admin");

export const personName = (id: string) =>
  isExternalId(id)
    ? id.slice(EXT_PREFIX.length)
    : (users.find((u) => u.id === id)?.name ?? id).trim();

/** Danh sách người ngoài suy ra từ dữ liệu (nợ, chi tiêu) */
export function externalPeople(...lists: { userId: string }[][]): User[] {
  const ids = new Set(lists.flat().map((x) => x.userId).filter(isExternalId));
  return Array.from(ids)
    .sort((a, b) => a.localeCompare(b, "vi"))
    .map((id) => ({ id, username: id, name: personName(id), role: "user", avatar: "" }));
}
