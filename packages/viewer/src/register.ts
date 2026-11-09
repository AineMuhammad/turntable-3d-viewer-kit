import { ProductViewerElement } from './element/product-viewer';

export const TAG_NAME = 'product-viewer';

/**
 * Registers the element. Safe to call more than once (and from several
 * bundles on one page): the first registration wins.
 */
export function defineProductViewer(tagName: string = TAG_NAME): void {
  if (typeof customElements === 'undefined' || customElements.get(tagName)) return;
  // A subclass per extra tag name, since one constructor can only be defined once.
  const constructor = tagName === TAG_NAME ? ProductViewerElement : class extends ProductViewerElement {};
  customElements.define(tagName, constructor);
}

declare global {
  interface HTMLElementTagNameMap {
    'product-viewer': ProductViewerElement;
  }
}
