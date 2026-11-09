import type { SwatchPosition, SwatchShape } from '../core/attributes';
import type { VariantOption } from '../core/variants';

export interface SwatchSettings {
  position: SwatchPosition;
  shape: SwatchShape;
  showLabels: boolean;
}

/**
 * Renders variants as an ARIA radio group with roving tabindex: Tab enters the
 * group once, arrow keys move between swatches and select them.
 */
export class SwatchPicker {
  readonly #container: HTMLElement;
  readonly #onSelect: (name: string) => void;
  #buttons: HTMLButtonElement[] = [];
  #renderedKey = '';

  constructor(container: HTMLElement, onSelect: (name: string) => void) {
    this.#container = container;
    this.#onSelect = onSelect;
    container.addEventListener('keydown', this.#onKeyDown);
  }

  render(options: readonly VariantOption[], selected: string | null, settings: SwatchSettings): void {
    this.#container.dataset.position = settings.position;
    this.#container.dataset.shape = settings.shape;
    this.#container.hidden = settings.position === 'none' || options.length < 2;

    // Rebuilding the buttons would drop keyboard focus, so only do it when something visible changed.
    const key = JSON.stringify([options.map((o) => [o.name, o.label, o.swatch]), settings.showLabels]);
    if (key === this.#renderedKey) {
      this.select(selected);
      return;
    }
    this.#renderedKey = key;
    this.#buttons = options.map((option) => this.#createButton(option, settings.showLabels));
    this.#container.replaceChildren(...this.#buttons);
    this.select(selected);
  }

  select(name: string | null): void {
    const index = Math.max(
      this.#buttons.findIndex((b) => b.dataset.variant === name),
      0,
    );
    this.#buttons.forEach((button, i) => {
      const checked = button.dataset.variant === name;
      button.setAttribute('aria-checked', String(checked));
      button.part.toggle('swatch-selected', checked);
      button.tabIndex = i === index ? 0 : -1;
    });
  }

  #createButton(option: VariantOption, showLabels: boolean): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'swatch';
    button.setAttribute('role', 'radio');
    button.part.add('swatch');
    button.dataset.variant = option.name;
    button.title = option.label;

    if (option.swatch) {
      const chip = document.createElement('span');
      chip.className = 'chip';
      chip.style.setProperty(
        '--swatch',
        option.swatch.kind === 'color' ? option.swatch.color : `url(${JSON.stringify(option.swatch.url)})`,
      );
      button.append(chip);
    } else {
      button.classList.add('text-only');
    }

    if (showLabels || !option.swatch) {
      const label = document.createElement('span');
      label.className = 'label';
      label.textContent = option.label;
      button.append(label);
    } else {
      button.setAttribute('aria-label', option.label);
    }

    button.addEventListener('click', () => this.#onSelect(option.name));
    return button;
  }

  readonly #onKeyDown = (event: KeyboardEvent): void => {
    const current = this.#buttons.indexOf(event.target as HTMLButtonElement);
    if (current === -1) return;
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    let next: number | undefined;
    if (step !== undefined) next = (current + step + this.#buttons.length) % this.#buttons.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = this.#buttons.length - 1;
    if (next === undefined) return;

    event.preventDefault();
    const button = this.#buttons[next]!;
    button.focus();
    this.#onSelect(button.dataset.variant!);
  };
}
