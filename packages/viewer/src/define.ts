// Side-effect entry: `import '@turntable/viewer/define'` or the CDN <script> registers <product-viewer>.
import { defineProductViewer } from './register';

defineProductViewer();

export { ProductViewerElement } from './element/product-viewer';
