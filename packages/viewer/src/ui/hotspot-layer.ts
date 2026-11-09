import type { Hotspot } from '../core/hotspots';

export interface HotspotPosition {
  id: string;
  x: number;
  y: number;
  facing: boolean;
}

/**
 * DOM buttons positioned over the canvas. Each hotspot is a toggle button
 * with a label that shows on hover/focus and expands (with its description)
 * when selected. Selection is single: opening one closes the others.
 */
export class HotspotLayer {
  readonly #container: HTMLElement;
  readonly #onSelect: (hotspot: Hotspot) => void;
  readonly #items = new Map<string, { root: HTMLElement; button: HTMLButtonElement; hotspot: Hotspot }>();
  #openId: string | null = null;

  constructor(container: HTMLElement, onSelect: (hotspot: Hotspot) => void) {
    this.#container = container;
    this.#onSelect = onSelect;
    container.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && this.#openId) {
        const id = this.#openId;
        this.setOpen(null);
        this.#items.get(id)?.button.focus();
      }
    });
  }

  get openId(): string | null {
    return this.#openId;
  }

  render(hotspots: readonly Hotspot[]): void {
    this.#items.clear();
    const elements = hotspots.map((hotspot, index) => {
      const root = document.createElement('div');
      root.className = 'hotspot';
      root.part.add('hotspot');
      root.dataset.hotspot = hotspot.id;
      root.style.visibility = 'hidden'; // until the first projected frame

      const labelId = `hotspot-label-${hotspot.id}`;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'hotspot-button';
      button.part.add('hotspot-button');
      button.textContent = String(index + 1);
      button.setAttribute('aria-expanded', 'false');
      button.setAttribute('aria-label', hotspot.label);
      button.setAttribute('aria-describedby', labelId);
      button.addEventListener('click', () => {
        const opening = this.#openId !== hotspot.id;
        this.setOpen(opening ? hotspot.id : null);
        if (opening) this.#onSelect(hotspot);
      });

      const label = document.createElement('div');
      label.className = 'hotspot-label glass';
      label.part.add('hotspot-label');
      label.id = labelId;
      const title = document.createElement('strong');
      title.textContent = hotspot.label;
      label.append(title);
      if (hotspot.description) {
        const description = document.createElement('span');
        description.textContent = hotspot.description;
        label.append(description);
      }

      root.append(button, label);
      this.#items.set(hotspot.id, { root, button, hotspot });
      return root;
    });
    this.#container.replaceChildren(...elements);
    if (this.#openId && !this.#items.has(this.#openId)) this.#openId = null;
    this.setOpen(this.#openId);
  }

  setOpen(id: string | null): void {
    this.#openId = id && this.#items.has(id) ? id : null;
    for (const [itemId, { root, button }] of this.#items) {
      const open = itemId === this.#openId;
      root.dataset.open = String(open);
      button.setAttribute('aria-expanded', String(open));
    }
  }

  get(id: string): Hotspot | undefined {
    return this.#items.get(id)?.hotspot;
  }

  update(positions: readonly HotspotPosition[]): void {
    const width = this.#container.clientWidth;
    for (const position of positions) {
      const item = this.#items.get(position.id);
      if (!item) continue;
      item.root.style.visibility = '';
      item.root.style.transform = `translate3d(${position.x.toFixed(1)}px, ${position.y.toFixed(1)}px, 0)`;
      item.root.dataset.facing = String(position.facing);
      // Flip labels that would overflow the right edge.
      item.root.dataset.flip = String(position.x > width * 0.6);
    }
  }
}
