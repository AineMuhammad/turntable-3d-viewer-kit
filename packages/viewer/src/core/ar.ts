export type ArMode = 'quick-look' | 'scene-viewer';

export interface ArEnvironment {
  userAgent: string;
  /** Result of `document.createElement('a').relList.supports('ar')`. */
  quickLookSupported: boolean;
}

/**
 * iOS/iPadOS Safari opens USDZ in AR Quick Look; Android Chrome hands a glTF
 * URL to Google's Scene Viewer. Everything else gets no AR button.
 */
export function detectArMode({ userAgent, quickLookSupported }: ArEnvironment): ArMode | null {
  if (quickLookSupported) return 'quick-look';
  const isAndroid = /android/i.test(userAgent);
  const isFirefox = /firefox|fxios/i.test(userAgent);
  const isOculus = /OculusBrowser/i.test(userAgent);
  if (isAndroid && !isFirefox && !isOculus) return 'scene-viewer';
  return null;
}

export interface SceneViewerOptions {
  /** Absolute https URL of the .glb/.gltf file. */
  modelUrl: string;
  title: string;
  /** Page to return to if the ARCore app is not installed. */
  fallbackUrl: string;
}

/** Builds the Android intent URL documented for Scene Viewer 1.0. */
export function buildSceneViewerIntent({ modelUrl, title, fallbackUrl }: SceneViewerOptions): string {
  const params = new URLSearchParams({ file: modelUrl, mode: 'ar_preferred', title });
  const fallback = encodeURIComponent(fallbackUrl);
  return (
    `intent://arvr.google.com/scene-viewer/1.0?${params.toString()}` +
    `#Intent;scheme=https;package=com.google.android.googlequicksearchbox;` +
    `action=android.intent.action.VIEW;S.browser_fallback_url=${fallback};end;`
  );
}

export function toAbsoluteUrl(url: string, base: string): string {
  return new URL(url, base).href;
}
