import "server-only";
import { api } from "@/lib/api";
import type { AdminCategory, AdminService, AdminServiceList } from "@/lib/types";

export const listAdminCategories = () => api<AdminCategory[]>("/admin/catalog/categories");

export const getAdminCategory = (id: string) =>
  api<AdminCategory>(`/admin/catalog/categories/${id}`);

export const getAdminService = (id: string) => api<AdminService>(`/admin/catalog/services/${id}`);

export interface ServiceQuery {
  category?: string;
  q?: string;
  status?: "active" | "inactive";
  availability?: "available" | "unavailable";
  page?: number;
  limit?: number;
}

export function listAdminServices(query: ServiceQuery = {}) {
  const params = new URLSearchParams();
  if (query.category) params.set("category", query.category);
  if (query.q) params.set("q", query.q);
  if (query.status) params.set("status", query.status);
  if (query.availability) params.set("availability", query.availability);
  if (query.page) params.set("page", String(query.page));
  if (query.limit) params.set("limit", String(query.limit));

  const qs = params.toString();
  return api<AdminServiceList>(`/admin/catalog/services${qs ? `?${qs}` : ""}`);
}