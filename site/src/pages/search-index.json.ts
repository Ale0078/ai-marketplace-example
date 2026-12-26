import { gzipSync } from 'node:zlib';
import MiniSearch from 'minisearch';
import { catalog } from '../lib/catalog';
import { summarize } from '../lib/glyphs';
import { indexOptions } from '../lib/search';

const MAX_GZIP_BYTES = 1024 * 1024;

export function GET() {
  const index = new MiniSearch(indexOptions);
  index.addAll(catalog.artifacts);
  const plugins = Object.fromEntries(
    catalog.plugins.map((p) => [p.name, { parts: p.parts, summary: summarize(p.parts), external: p.external }]),
  );
  const body = JSON.stringify({ index, ids: catalog.artifacts.map((a) => a.id), plugins });
  const size = gzipSync(body).length;
  if (size > MAX_GZIP_BYTES) {
    console.warn(`${process.env.GITHUB_ACTIONS ? '::warning::' : ''}search-index.json is ${(size / MAX_GZIP_BYTES).toFixed(1)} MB compressed. The limit is 1 MB.`);
  }
  return new Response(body, { headers: { 'Content-Type': 'application/json' } });
}
