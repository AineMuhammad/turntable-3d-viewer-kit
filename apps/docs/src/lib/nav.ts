export interface NavItem {
  href: string;
  label: string;
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

export const NAV: NavSection[] = [
  {
    title: 'Getting started',
    items: [
      { href: '/docs', label: 'Installation' },
      { href: '/docs/api', label: 'API reference' },
      { href: '/showcase', label: 'Showcase' },
    ],
  },
  {
    title: 'Examples',
    items: [
      { href: '/examples/basic', label: 'Basic viewer' },
      { href: '/examples/variants', label: 'Material variants' },
      { href: '/examples/manual-variants', label: 'Manual variants & swatches' },
      { href: '/examples/hotspots', label: 'Hotspots & camera' },
      { href: '/examples/camera', label: 'Controls & zoom limits' },
      { href: '/examples/environment', label: 'Lighting & environments' },
      { href: '/examples/ar-fullscreen', label: 'AR & fullscreen' },
      { href: '/examples/lazy-loading', label: 'Lazy loading & posters' },
    ],
  },
  {
    title: 'Integrations',
    items: [
      { href: '/integrations/html', label: 'Plain HTML' },
      { href: '/integrations/react', label: 'React & Next.js' },
      { href: '/integrations/shopify', label: 'Shopify (Liquid)' },
      { href: '/integrations/wordpress', label: 'WordPress' },
    ],
  },
];
