export type ThemeChoice = 'system' | 'light' | 'dark';

export const THEME_STORAGE_KEY = 'turntable-theme';

/**
 * Runs before first paint (inlined in <head>) so a stored theme never flashes
 * the wrong colours. Kept dependency-free and tiny on purpose.
 */
export const THEME_INIT_SCRIPT = `try{var t=localStorage.getItem('${THEME_STORAGE_KEY}');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}`;
