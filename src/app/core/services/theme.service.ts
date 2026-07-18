import { Injectable, signal, computed, effect } from '@angular/core';

export type AppTheme = 'light' | 'dark' | 'amoled' | 'sepia';

@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  private currentThemeSignal = signal<AppTheme>('dark');
  currentTheme = computed(() => this.currentThemeSignal());

  constructor() {
    // Load from local storage if exists
    const savedTheme = localStorage.getItem('app-theme') as AppTheme;
    if (savedTheme) {
      this.currentThemeSignal.set(savedTheme);
    }

    // Apply theme on body
    effect(() => {
      const theme = this.currentThemeSignal();
      this.applyTheme(theme);
    });
  }

  setTheme(theme: AppTheme) {
    this.currentThemeSignal.set(theme);
    localStorage.setItem('app-theme', theme);
  }

  private applyTheme(theme: AppTheme) {
    const body = document.body;
    body.classList.remove('theme-light', 'theme-dark', 'theme-amoled', 'theme-sepia');
    body.classList.add(`theme-${theme}`);

    // Set theme-color meta tag for PWA look
    const metaThemeColor = document.querySelector('meta[name="theme-color"]');
    if (metaThemeColor) {
      let color = '#0f172a'; // dark Slate 900
      if (theme === 'light') color = '#f8fafc'; // light Slate 50
      if (theme === 'amoled') color = '#000000'; // AMOLED black
      if (theme === 'sepia') color = '#f4ecd8'; // warm Sepia
      metaThemeColor.setAttribute('content', color);
    }
  }
}
