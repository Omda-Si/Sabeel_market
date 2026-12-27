export function productSearchFilter(q) {
  if (!q) return {};
  return {
    OR: [
      { titleAr: { contains: q, mode: 'insensitive' } },
      { titleEn: { contains: q, mode: 'insensitive' } },
      { descriptionAr: { contains: q, mode: 'insensitive' } },
      { descriptionEn: { contains: q, mode: 'insensitive' } },
      { storyAr: { contains: q, mode: 'insensitive' } },
      { storyEn: { contains: q, mode: 'insensitive' } },
    ],
  };
}
