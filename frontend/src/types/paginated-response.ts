import type { UrlEntry } from "./url-entry";

export type PaginatedResponse = {
  data: UrlEntry[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
};