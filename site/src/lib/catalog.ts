import { extractCatalog } from './extract';

// `npm run dev:fixtures` points this at the test catalog. A normal build reads the repository root.
export const catalog = extractCatalog(process.env.MARKETPLACE_ROOT ?? '..');
