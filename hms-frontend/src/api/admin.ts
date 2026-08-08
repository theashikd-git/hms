import { api } from "@/lib/api";

export interface UserRow {
  id: string;
  userNumber: number;
  username: string;
  email: string | null;
  fullName: string;
  designation: string | null;
  roles: string[];
  status: string;
}

// Optional name search (V21) - matches what's shown everywhere (Name), not the login username.
export const listUsers = async (name?: string): Promise<UserRow[]> =>
  (await api.get<{ data: UserRow[] }>("/identity/users", { params: name ? { name } : undefined })).data.data;

export interface RoleRow {
  id: string;
  name: string;
  description: string | null;
}

// Roles are data (identity.roles), not a hardcoded list - new roles for
// future modules show up here automatically once seeded on the backend.
export const listRoles = async (): Promise<RoleRow[]> =>
  (await api.get<{ data: RoleRow[] }>("/identity/roles")).data.data;

export interface UserCreatePayload {
  username: string;
  email?: string;
  password: string;
  fullName: string;
  designation: string;
  roles: string[];
}

export const createUser = async (payload: UserCreatePayload) =>
  (await api.post("/identity/users", payload)).data;

export interface UserUpdatePayload {
  fullName: string;
  designation: string;
  email?: string;
  roles: string[];
}

// Edit name/designation/email/roles - username and password aren't touched
// here (password changes go through resetUserPassword). A Super Admin
// account can only be edited by another Super Admin (backend-enforced).
export const updateUser = async (id: string, payload: UserUpdatePayload) =>
  (await api.put(`/identity/users/${id}`, payload)).data;

// Admin > Users "Reset Password" - admin sets a new temporary password
// directly, same Super Admin protection as updateUser.
export const resetUserPassword = async (id: string, newPassword: string) =>
  (await api.post(`/identity/users/${id}/reset-password`, { newPassword })).data;
