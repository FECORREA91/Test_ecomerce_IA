import type { APIRequestContext } from '@playwright/test';
import { step } from '@utils/step';

export interface PageResponse {
  readonly status: number;
  readonly contentType: string;
}

export interface CatalogProduct {
  readonly id: string;
  readonly name: string;
  readonly category: string;
  readonly price: number;
}

const CATALOG_PATH = '/js/products.js';
// products.js declares `const PRODUCTS = [ ...JSON-compatible literal... ];` (quoted keys, no
// trailing commas). We slice that literal and JSON.parse it: no eval, no code execution.
const CATALOG_START = /const\s+PRODUCTS\s*=\s*\[/;
const CATALOG_END = /\n\s*\];/;

function isCatalogProduct(value: unknown): value is CatalogProduct {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.name === 'string' &&
    typeof candidate.category === 'string' &&
    typeof candidate.price === 'number'
  );
}

/** Pure parser, exported for reuse: extracts the product array from the products.js source. */
export function parseCatalog(source: string): readonly CatalogProduct[] {
  const start = CATALOG_START.exec(source);
  if (!start) throw new Error('Catalog not found: "const PRODUCTS = [" is missing in products.js');
  const arrayStart = start.index + start[0].length - 1;
  const rest = source.slice(arrayStart);
  const end = CATALOG_END.exec(rest);
  if (!end) throw new Error('Catalog end "];" not found in products.js');
  const parsed: unknown = JSON.parse(rest.slice(0, end.index + end[0].length - 1));
  if (!Array.isArray(parsed)) throw new Error('PRODUCTS is not an array');
  const invalid = parsed.findIndex((item) => !isCatalogProduct(item));
  if (invalid !== -1) throw new Error(`PRODUCTS[${invalid}] does not match the expected shape`);
  return (parsed as unknown[]).filter(isCatalogProduct);
}

/** HTTP client for the static Luma site (read-only GET requests). */
export class LumaSiteClient {
  constructor(private readonly request: APIRequestContext) {}

  @step('GET {0}')
  async getPage(path: string): Promise<PageResponse> {
    const response = await this.request.get(path);
    return {
      status: response.status(),
      contentType: response.headers()['content-type'] ?? '',
    };
  }

  @step('Download and parse the product catalog')
  async getCatalog(): Promise<readonly CatalogProduct[]> {
    const response = await this.request.get(CATALOG_PATH);
    if (!response.ok()) throw new Error(`Catalog download failed: ${response.status()}`);
    return parseCatalog(await response.text());
  }
}
