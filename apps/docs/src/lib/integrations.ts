import { SITE } from './site';

export interface IntegrationStep {
  title: string;
  body: string;
  code?: { lang: 'html' | 'tsx' | 'bash' | 'liquid' | 'php' | 'json'; filename?: string; source: string };
}

export interface Integration {
  slug: string;
  title: string;
  summary: string;
  steps: IntegrationStep[];
}

const SHOPIFY_SECTION = `{%- comment -%}
  sections/product-3d-viewer.liquid
  Shows the product's first 3D model with the Turntable viewer.
{%- endcomment -%}
{%- assign model = product.media | where: 'media_type', 'model' | first -%}
{%- if model -%}
  {%- assign glb = model.sources | where: 'format', 'glb' | first -%}
  {%- assign usdz = model.sources | where: 'format', 'usdz' | first -%}

  <script type="module" src="${SITE.cdnScript}"></script>

  <product-viewer
    id="ProductViewer-{{ section.id }}"
    src="{{ glb.url }}"
    {% if usdz %}ios-src="{{ usdz.url }}"{% endif %}
    poster="{{ model.preview_image | image_url: width: 1200 }}"
    alt="{{ model.alt | default: product.title | escape }}"
    environment="{{ section.settings.environment }}"
    swatches="{{ section.settings.swatches }}"
    {% if section.settings.auto_rotate %}auto-rotate{% endif %}
    fullscreen
    ar
    style="--pv-aspect-ratio: 1 / 1;"
  >
    {%- if product.metafields.custom.viewer_config != blank -%}
      <script type="application/json">{{ product.metafields.custom.viewer_config.value | json }}</script>
    {%- endif -%}
  </product-viewer>

  <script type="module">
    // Keep the model in sync with the theme's variant picker: when the option named
    // below changes, show the viewer variant with the same name or label.
    const viewer = document.getElementById('ProductViewer-{{ section.id }}');
    const optionName = {{ section.settings.option_name | downcase | json }};

    document.addEventListener('change', (event) => {
      const input = event.target;
      if (!(input instanceof HTMLInputElement || input instanceof HTMLSelectElement)) return;
      if (!input.name.toLowerCase().includes(optionName)) return;
      const value = input.value.toLowerCase();
      const match = viewer.availableVariants.find(
        (v) => v.name.toLowerCase() === value || v.label.toLowerCase() === value,
      );
      if (match) viewer.variant = match.name;
    });
  </script>
{%- endif -%}

{% schema %}
{
  "name": "3D product viewer",
  "enabled_on": { "templates": ["product"] },
  "settings": [
    { "type": "checkbox", "id": "auto_rotate", "label": "Auto-rotate", "default": true },
    {
      "type": "select",
      "id": "environment",
      "label": "Lighting",
      "default": "studio",
      "options": [
        { "value": "studio", "label": "Studio" },
        { "value": "soft", "label": "Soft" },
        { "value": "warm", "label": "Warm" },
        { "value": "dusk", "label": "Dusk" },
        { "value": "contrast", "label": "Contrast" }
      ]
    },
    {
      "type": "select",
      "id": "swatches",
      "label": "Swatch position",
      "default": "bottom",
      "options": [
        { "value": "bottom", "label": "Bottom" },
        { "value": "top", "label": "Top" },
        { "value": "left", "label": "Left" },
        { "value": "right", "label": "Right" },
        { "value": "none", "label": "Hidden (use the theme's variant picker)" }
      ]
    },
    {
      "type": "text",
      "id": "option_name",
      "label": "Product option that switches the 3D variant",
      "default": "Color"
    }
  ],
  "presets": [{ "name": "3D product viewer" }]
}
{% endschema %}`;

const SHOPIFY_METAFIELD = `{
  "variants": [
    { "name": "Cloud", "swatch": "#f1ede6", "materials": { "Glaze": { "color": "#f1ede6" } } },
    { "name": "Ink", "swatch": "#1f2a44", "materials": { "Glaze": { "color": "#1f2a44" } } }
  ],
  "hotspots": [
    { "id": "handle", "position": [0.07, 0.06, 0], "normal": [1, 0, 0], "label": "Comfort-grip handle" }
  ]
}`;

const WORDPRESS_PLUGIN = `<?php
/**
 * Plugin Name: Turntable 3D Product Viewer
 * Description: Adds a [product_viewer] shortcode and allows .glb/.usdz uploads.
 * Version:     1.0.0
 * Requires at least: 6.5
 */

defined( 'ABSPATH' ) || exit;

add_action( 'init', function () {
	wp_register_script_module( 'turntable-viewer', '${SITE.cdnScript}', array(), '1.0.0' );
} );

// Allow 3D files in the media library.
add_filter( 'upload_mimes', function ( $mimes ) {
	$mimes['glb']  = 'model/gltf-binary';
	$mimes['usdz'] = 'model/vnd.usdz+zip';
	return $mimes;
} );

add_filter( 'wp_check_filetype_and_ext', function ( $data, $file, $filename ) {
	$ext = strtolower( pathinfo( $filename, PATHINFO_EXTENSION ) );
	if ( in_array( $ext, array( 'glb', 'usdz' ), true ) ) {
		$data['ext']  = $ext;
		$data['type'] = 'glb' === $ext ? 'model/gltf-binary' : 'model/vnd.usdz+zip';
	}
	return $data;
}, 10, 3 );

/**
 * [product_viewer src="…" poster="…" alt="…" variant="…" environment="studio"
 *                 auto_rotate="true" ar="true" fullscreen="true"]
 *   Optional JSON config: {"variants": [...], "hotspots": [...]}
 * [/product_viewer]
 */
add_shortcode( 'product_viewer', function ( $atts, $content = '' ) {
	$atts = shortcode_atts(
		array(
			'src'         => '',
			'ios_src'     => '',
			'poster'      => '',
			'alt'         => '',
			'variant'     => '',
			'environment' => 'studio',
			'swatches'    => 'bottom',
			'auto_rotate' => 'true',
			'ar'          => 'true',
			'fullscreen'  => 'true',
		),
		$atts,
		'product_viewer'
	);

	if ( empty( $atts['src'] ) ) {
		return '';
	}
	wp_enqueue_script_module( 'turntable-viewer' );

	$attributes = array(
		'src'         => esc_url( $atts['src'] ),
		'ios-src'     => esc_url( $atts['ios_src'] ),
		'poster'      => esc_url( $atts['poster'] ),
		'alt'         => esc_attr( $atts['alt'] ),
		'variant'     => esc_attr( $atts['variant'] ),
		'environment' => esc_attr( $atts['environment'] ),
		'swatches'    => esc_attr( $atts['swatches'] ),
	);
	$html = '<product-viewer';
	foreach ( $attributes as $name => $value ) {
		if ( '' !== $value ) {
			$html .= sprintf( ' %s="%s"', $name, $value );
		}
	}
	foreach ( array( 'auto_rotate' => 'auto-rotate', 'ar' => 'ar', 'fullscreen' => 'fullscreen' ) as $key => $name ) {
		if ( filter_var( $atts[ $key ], FILTER_VALIDATE_BOOLEAN ) ) {
			$html .= ' ' . $name;
		}
	}
	$html .= '>';

	// Re-encode the JSON so only valid, escaped JSON reaches the page.
	$config = json_decode( html_entity_decode( wp_strip_all_tags( $content ) ), true );
	if ( is_array( $config ) ) {
		$html .= '<script type="application/json">' . wp_json_encode( $config, JSON_HEX_TAG | JSON_HEX_AMP ) . '</script>';
	}

	return $html . '</product-viewer>';
} );`;

const WORDPRESS_SHORTCODE = `[product_viewer src="/wp-content/uploads/2026/11/mug.glb" poster="/wp-content/uploads/2026/11/mug.webp" alt="Fold stoneware mug" environment="warm"]
{"variants": [
  {"name": "Cloud", "swatch": "#f1ede6", "materials": {"Glaze": {"color": "#f1ede6"}}},
  {"name": "Ink", "swatch": "#1f2a44", "materials": {"Glaze": {"color": "#1f2a44"}}}
]}
[/product_viewer]`;

export const INTEGRATIONS: Integration[] = [
  {
    slug: 'html',
    title: 'Plain HTML',
    summary: 'One script tag and one element. Works on any site, static host or CMS that lets you add HTML.',
    steps: [
      {
        title: 'Add the script',
        body: 'Load the web component as a module. It is about 20 KB gzipped; three.js and the model only download when a viewer is about to be seen.',
        code: { lang: 'html', source: `<script type="module" src="${SITE.cdnScript}"></script>` },
      },
      {
        title: 'Place the viewer',
        body: 'Size it with CSS like any block element. By default it is full width with a 4:3 aspect ratio.',
        code: {
          lang: 'html',
          filename: 'index.html',
          source: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Hollis Lounge Chair</title>
    <script type="module" src="${SITE.cdnScript}"></script>
    <style>
      product-viewer {
        max-width: 640px;
        --pv-accent: #0f766e;
        --pv-background: #f5f5f4;
      }
    </style>
  </head>
  <body>
    <product-viewer
      src="/models/armchair.glb"
      poster="/posters/armchair.webp"
      alt="Hollis lounge chair"
      auto-rotate
      fullscreen
      ar
    ></product-viewer>
  </body>
</html>`,
        },
      },
      {
        title: 'Self-host instead of a CDN',
        body: 'Copy node_modules/@turntable/viewer/dist/cdn/ to your site (keep the chunks/ folder next to product-viewer.js) and point the script tag at it.',
        code: { lang: 'bash', source: 'npm install @turntable/viewer three\ncp -r node_modules/@turntable/viewer/dist/cdn public/turntable' },
      },
    ],
  },
  {
    slug: 'react',
    title: 'React & Next.js',
    summary:
      'A typed component with camelCase props, event callbacks and a ref to the element for the camera API. Server-rendering safe; the element registers itself on the client.',
    steps: [
      {
        title: 'Install',
        body: 'three is a peer dependency so your app controls its version.',
        code: { lang: 'bash', source: 'npm install @turntable/react three' },
      },
      {
        title: 'Render it',
        body: 'Works in client and server components alike (the package is marked "use client"). In the Next.js App Router you can import it straight into a page.',
        code: {
          lang: 'tsx',
          filename: 'app/products/[slug]/page.tsx',
          source: `import { ProductViewer } from '@turntable/react';

export default function ProductPage() {
  return (
    <ProductViewer
      src="/models/armchair.glb"
      poster="/posters/armchair.webp"
      alt="Hollis lounge chair"
      autoRotate
      fullscreen
      ar
      style={{ maxWidth: 640 }}
    />
  );
}`,
        },
      },
      {
        title: 'Use the imperative API',
        body: 'The ref is the <product-viewer> element, so every method from the API reference is available.',
        code: {
          lang: 'tsx',
          source: `'use client';
import { useRef } from 'react';
import { ProductViewer, type ProductViewerElement } from '@turntable/react';

export function ChairWithThumbnail({ onThumbnail }: { onThumbnail: (url: string) => void }) {
  const viewer = useRef<ProductViewerElement>(null);
  return (
    <>
      <ProductViewer ref={viewer} src="/models/armchair.glb" alt="Hollis lounge chair" />
      <button onClick={() => viewer.current?.showView('back')}>Show the back</button>
      <button onClick={() => onThumbnail(viewer.current?.toDataURL('image/webp') ?? '')}>Save view</button>
    </>
  );
}`,
        },
      },
    ],
  },
  {
    slug: 'shopify',
    title: 'Shopify (Liquid)',
    summary:
      'A theme section that renders the product’s 3D media, wires up AR with Shopify’s auto-generated USDZ, and follows the theme’s variant picker.',
    steps: [
      {
        title: 'Add the section',
        body: 'In your theme editor, create sections/product-3d-viewer.liquid with the code below, then add the “3D product viewer” section to your product template.',
        code: { lang: 'liquid', filename: 'sections/product-3d-viewer.liquid', source: SHOPIFY_SECTION },
      },
      {
        title: 'Optional: variants and hotspots per product',
        body: 'Create a product metafield custom.viewer_config of type JSON. Name variants after your option values (e.g. Color = “Ink”) and the section will switch the model when shoppers change the option.',
        code: { lang: 'json', filename: 'custom.viewer_config', source: SHOPIFY_METAFIELD },
      },
    ],
  },
  {
    slug: 'wordpress',
    title: 'WordPress',
    summary:
      'A tiny plugin that registers a [product_viewer] shortcode, loads the script only on pages that use it, and allows .glb and .usdz uploads.',
    steps: [
      {
        title: 'Install the plugin',
        body: 'Save this as wp-content/plugins/turntable-viewer/turntable-viewer.php and activate “Turntable 3D Product Viewer” under Plugins. Requires WordPress 6.5+ for script modules.',
        code: { lang: 'php', filename: 'turntable-viewer.php', source: WORDPRESS_PLUGIN },
      },
      {
        title: 'Use the shortcode',
        body: 'Upload your .glb to the media library and paste its URL. Put optional JSON config between the opening and closing tags (in a Shortcode block).',
        code: { lang: 'html', source: WORDPRESS_SHORTCODE },
      },
      {
        title: 'Or use a Custom HTML block',
        body: 'No plugin needed if you only have a few products: paste the script tag and element into a Custom HTML block.',
        code: {
          lang: 'html',
          source: `<script type="module" src="${SITE.cdnScript}"></script>
<product-viewer src="/wp-content/uploads/2026/11/mug.glb" alt="Fold stoneware mug" auto-rotate ar></product-viewer>`,
        },
      },
    ],
  },
];

export function getIntegration(slug: string): Integration | undefined {
  return INTEGRATIONS.find((integration) => integration.slug === slug);
}
