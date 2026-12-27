export function parsePagination(query, { defaultLimit = 20, maxLimit = 50 } = {}) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, Number.parseInt(query.limit, 10) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
}

export function paginated(data, { page, limit, total }) {
  return {
    data,
    meta: {
      page,
      limit,
      total,
      pageCount: Math.ceil(total / limit) || 0,
    },
  };
}
