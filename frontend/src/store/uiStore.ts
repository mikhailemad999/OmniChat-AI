import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface UIState {
  theme: 'light' | 'dark' | 'system';
  language: string;
  isCommandOpen: boolean;
  isSettingsOpen: boolean;
  isMobileMenuOpen: boolean;
  showTimestamps: boolean;
  fontSize: 'small' | 'medium' | 'large';

  // Actions
  setTheme: (theme: 'light' | 'dark' | 'system') => void;
  setLanguage: (language: string) => void;
  toggleCommandOpen: () => void;
  toggleSettingsOpen: () => void;
  toggleMobileMenu: () => void;
  setShowTimestamps: (show: boolean) => void;
  setFontSize: (size: 'small' | 'medium' | 'large') => void;
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      theme: 'system',
      language: 'en',
      isCommandOpen: false,
      isSettingsOpen: false,
      isMobileMenuOpen: false,
      showTimestamps: true,
      fontSize: 'medium',

      setTheme: (theme) => set({ theme }),
      setLanguage: (language) => set({ language }),
      toggleCommandOpen: () =>
        set((state) => ({ isCommandOpen: !state.isCommandOpen })),
      toggleSettingsOpen: () =>
        set((state) => ({ isSettingsOpen: !state.isSettingsOpen })),
      toggleMobileMenu: () =>
        set((state) => ({ isMobileMenuOpen: !state.isMobileMenuOpen })),
      setShowTimestamps: (showTimestamps) => set({ showTimestamps }),
      setFontSize: (fontSize) => set({ fontSize }),
    }),
    {
      name: 'ui-storage',
      partialize: (state) => ({
        theme: state.theme,
        language: state.language,
        showTimestamps: state.showTimestamps,
        fontSize: state.fontSize,
      }),
    },
  ),
);
