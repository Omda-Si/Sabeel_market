import { productSearchFilter } from './postgres.js';

export function getSearchProvider() {
  // Meilisearch can replace this later; listing currently uses Postgres contains search.
  return { name: 'postgres', productSearchFilter };
}
