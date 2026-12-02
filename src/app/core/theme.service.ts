import { Injectable, signal } from '@angular/core';

export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'theme';
const DARK_QUERY = '(prefers-color-scheme: dark)';

/**
 * Light / dark switch.
 *
 * The inline script in index.html sets `data-theme` on <html> before the first paint. This service
 * starts from that value. Until the user flips the switch it follows the OS setting; after that it
 * keeps the saved choice in localStorage under `theme` (the same key the inline script reads).
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly root = document.documentElement;
  readonly theme = signal<Theme>(this.root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');

  constructor() {
    window.matchMedia?.(DARK_QUERY).addEventListener('change', event => {
      if (!this.savedChoice()) {
        this.apply(event.matches ? 'dark' : 'light');
      }
    });
  }

  toggle(): void {
    const next: Theme = this.theme() === 'dark' ? 'light' : 'dark';
    this.apply(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Storage can be blocked (private mode); the switch still works for this visit.
    }
  }

  private apply(theme: Theme): void {
    this.root.setAttribute('data-theme', theme);
    this.theme.set(theme);
  }

  private savedChoice(): Theme | null {
    try {
      const value = localStorage.getItem(STORAGE_KEY);
      return value === 'light' || value === 'dark' ? value : null;
    } catch {
      return null;
    }
  }
}
