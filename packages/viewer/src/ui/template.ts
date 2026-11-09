import { ICONS } from './icons';
import { STYLES } from './styles';

/** Shadow DOM parts the element wires up, looked up once after cloning. */
export interface ViewerParts {
  canvasHost: HTMLDivElement;
  poster: HTMLImageElement;
  placeholder: HTMLDivElement;
  progress: HTMLDivElement;
  reveal: HTMLDivElement;
  revealButton: HTMLButtonElement;
  message: HTMLDivElement;
  messageTitle: HTMLParagraphElement;
  messageDetail: HTMLParagraphElement;
  retryButton: HTMLButtonElement;
  arButton: HTMLButtonElement;
  fullscreenButton: HTMLButtonElement;
  hotspots: HTMLDivElement;
  swatches: HTMLDivElement;
  announcer: HTMLDivElement;
}

const MARKUP = /* html */ `
<div class="stage" part="stage">
  <div class="canvas-host" part="canvas" role="img" aria-roledescription="3D model" tabindex="0"></div>
  <div class="placeholder" part="placeholder">${ICONS.cube}</div>
  <img class="poster" part="poster" alt="" decoding="async" hidden>
  <div class="hotspots" part="hotspots"></div>
  <div class="progress" part="progress" role="progressbar" aria-label="Loading 3D model" aria-valuemin="0" aria-valuemax="100"><div class="bar"></div></div>
  <div class="center reveal" hidden>
    <button class="pill-button" part="button reveal-button" type="button">${ICONS.cube}<span>View in 3D</span></button>
  </div>
  <div class="center" hidden data-message>
    <div class="message glass" part="message" role="alert">
      <p class="title"></p>
      <p class="detail"></p>
      <button class="pill-button" part="button retry-button" type="button">Try again</button>
    </div>
  </div>
  <div class="toolbar" part="toolbar">
    <button class="icon-button glass" part="button ar-button" type="button" aria-label="View in your space" hidden>${ICONS.ar}</button>
    <button class="icon-button glass" part="button fullscreen-button" type="button" aria-label="Enter full screen" hidden>${ICONS.enterFullscreen}</button>
  </div>
  <div class="swatches glass" part="swatches" role="radiogroup" aria-label="Choose a variant" hidden></div>
  <div class="sr-only" aria-live="polite"></div>
</div>`;

let template: HTMLTemplateElement | null = null;

export function renderShadow(root: ShadowRoot): ViewerParts {
  if (!template) {
    template = document.createElement('template');
    template.innerHTML = `<style>${STYLES}</style>${MARKUP}`;
  }
  root.append(template.content.cloneNode(true));

  const query = <T extends Element>(selector: string): T => {
    const element = root.querySelector<T>(selector);
    if (!element) throw new Error(`product-viewer template is missing ${selector}`);
    return element;
  };
  const message = query<HTMLDivElement>('[data-message]');

  return {
    canvasHost: query('.canvas-host'),
    poster: query('.poster'),
    placeholder: query('.placeholder'),
    progress: query('.progress'),
    reveal: query('.reveal'),
    revealButton: query('.reveal button'),
    message,
    messageTitle: query('.message .title'),
    messageDetail: query('.message .detail'),
    retryButton: query('[part~="retry-button"]'),
    arButton: query('[part~="ar-button"]'),
    fullscreenButton: query('[part~="fullscreen-button"]'),
    hotspots: query('.hotspots'),
    swatches: query('.swatches'),
    announcer: query('[aria-live]'),
  };
}
