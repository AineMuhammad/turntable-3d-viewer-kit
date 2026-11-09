/**
 * Reads `{ "variants": [...], "hotspots": [...] }` from a child
 * <script type="application/json">, the friendliest way to pass structured
 * config from CMS templates (Liquid, PHP) without escaping JSON into attributes.
 */
export function readInlineConfig(host: HTMLElement): { variants?: unknown; hotspots?: unknown } {
  const script = host.querySelector(':scope > script[type="application/json"]');
  if (!script?.textContent?.trim()) return {};
  try {
    const parsed: unknown = JSON.parse(script.textContent);
    if (parsed && typeof parsed === 'object') {
      const { variants, hotspots } = parsed as Record<string, unknown>;
      return { variants, hotspots };
    }
  } catch {
    console.warn('[product-viewer] Ignoring inline config: it is not valid JSON.');
  }
  return {};
}
