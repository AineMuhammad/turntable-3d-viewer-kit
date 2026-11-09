# @turntable/react

React component for the `<product-viewer>` 3D product viewer.

```bash
npm install @turntable/react three
```

```tsx
import { ProductViewer } from '@turntable/react';

<ProductViewer src="/models/chair.glb" alt="Lounge chair" autoRotate ar onVariantChange={({ name }) => console.log(name)} />;
```

Props mirror the element's attributes in camelCase; `variants` and `hotspots` take arrays; `ref` gives you the element for `showView('back')`, `focusHotspot(id)`, `animateCamera()` and the rest of the API. Safe to render on the server; the element registers on the client.
