import { PaginationOptions } from '../repositories/base.repository';

export function parsePaginationQuery(query: {
  page?: string;
  limit?: string;
  sort?: string;
}): PaginationOptions {
  const page = Math.max(1, parseInt(query.page || '1', 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit || '20', 10) || 20));

  const sortStr = query.sort || '-createdAt';
  const sort: Record<string, 1 | -1> = {};

  for (const field of sortStr.split(',')) {
    const trimmed = field.trim();
    if (trimmed.startsWith('-')) {
      sort[trimmed.slice(1)] = -1;
    } else {
      sort[trimmed] = 1;
    }
  }

  return { page, limit, sort };
}
