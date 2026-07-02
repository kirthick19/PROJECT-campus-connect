import React, { createContext, useContext, useState, useEffect } from 'react';

export interface ThemeConfig {
  id: string;
  name: string;
  primary: string;         // e.g. 'bg-slate-900'
  primaryHover: string;    // e.g. 'hover:bg-slate-800'
  primaryText: string;     // e.g. 'text-slate-900'
  primaryBorder: string;   // e.g. 'border-slate-900'
  accentBg: string;        // e.g. 'bg-slate-50'
  accentBorder: string;    // e.g. 'border-slate-200'
  accentText: string;      // e.g. 'text-slate-700'
  badgeBg: string;         // e.g. 'bg-slate-100'
  badgeText: string;       // e.g. 'text-slate-800'
  bgGradient: string;      // from-slate-900 to-slate-800
  accentGradient: string;  // from-slate-900 via-slate-800 to-slate-700
  ring: string;            // focus:ring-slate-500
  colorCode: string;       // HEX color
}

export const THEMES: ThemeConfig[] = [
  {
    id: 'slate',
    name: 'Cosmic Slate',
    primary: 'bg-slate-900',
    primaryHover: 'hover:bg-slate-800',
    primaryText: 'text-slate-900',
    primaryBorder: 'border-slate-900',
    accentBg: 'bg-slate-50',
    accentBorder: 'border-slate-200',
    accentText: 'text-slate-700',
    badgeBg: 'bg-slate-100',
    badgeText: 'text-slate-800',
    bgGradient: 'from-slate-900 to-slate-800',
    accentGradient: 'from-slate-900 via-slate-800 to-slate-700',
    ring: 'focus:ring-slate-500',
    colorCode: '#0f172a'
  },
  {
    id: 'emerald',
    name: 'Emerald Forest',
    primary: 'bg-emerald-800',
    primaryHover: 'hover:bg-emerald-700',
    primaryText: 'text-emerald-800',
    primaryBorder: 'border-emerald-800',
    accentBg: 'bg-emerald-50',
    accentBorder: 'border-emerald-200',
    accentText: 'text-emerald-800',
    badgeBg: 'bg-emerald-100',
    badgeText: 'text-emerald-900',
    bgGradient: 'from-emerald-900 to-emerald-800',
    accentGradient: 'from-emerald-800 via-emerald-700 to-teal-700',
    ring: 'focus:ring-emerald-500',
    colorCode: '#065f46'
  },
  {
    id: 'crimson',
    name: 'Royal Crimson',
    primary: 'bg-rose-800',
    primaryHover: 'hover:bg-rose-700',
    primaryText: 'text-rose-800',
    primaryBorder: 'border-rose-800',
    accentBg: 'bg-rose-50',
    accentBorder: 'border-rose-200',
    accentText: 'text-rose-850',
    badgeBg: 'bg-rose-100',
    badgeText: 'text-rose-950',
    bgGradient: 'from-rose-900 to-rose-800',
    accentGradient: 'from-rose-800 via-rose-700 to-pink-700',
    ring: 'focus:ring-rose-500',
    colorCode: '#9f1239'
  },
  {
    id: 'ocean',
    name: 'Ocean Breeze',
    primary: 'bg-sky-850',
    primaryHover: 'hover:bg-sky-700',
    primaryText: 'text-sky-850',
    primaryBorder: 'border-sky-850',
    accentBg: 'bg-sky-50',
    accentBorder: 'border-sky-200',
    accentText: 'text-sky-800',
    badgeBg: 'bg-sky-100',
    badgeText: 'text-sky-950',
    bgGradient: 'from-sky-900 to-blue-800',
    accentGradient: 'from-sky-800 via-blue-700 to-indigo-700',
    ring: 'focus:ring-sky-500',
    colorCode: '#075985'
  },
  {
    id: 'amber',
    name: 'Amber Harvest',
    primary: 'bg-amber-800',
    primaryHover: 'hover:bg-amber-700',
    primaryText: 'text-amber-800',
    primaryBorder: 'border-amber-800',
    accentBg: 'bg-amber-50',
    accentBorder: 'border-amber-200',
    accentText: 'text-amber-850',
    badgeBg: 'bg-amber-100',
    badgeText: 'text-amber-950',
    bgGradient: 'from-amber-900 to-amber-800',
    accentGradient: 'from-amber-800 via-amber-700 to-orange-700',
    ring: 'focus:ring-amber-500',
    colorCode: '#92400e'
  },
  {
    id: 'swiss',
    name: 'Classic Swiss',
    primary: 'bg-black',
    primaryHover: 'hover:bg-neutral-800',
    primaryText: 'text-black',
    primaryBorder: 'border-black',
    accentBg: 'bg-neutral-50',
    accentBorder: 'border-neutral-300',
    accentText: 'text-neutral-900',
    badgeBg: 'bg-neutral-250',
    badgeText: 'text-black',
    bgGradient: 'from-neutral-950 to-neutral-900',
    accentGradient: 'from-neutral-900 via-neutral-850 to-neutral-800',
    ring: 'focus:ring-black',
    colorCode: '#000000'
  }
];

interface ThemeContextType {
  theme: ThemeConfig;
  setThemeById: (id: string) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [themeId, setThemeId] = useState<string>(() => {
    return localStorage.getItem('cc-theme-id') || 'slate';
  });

  const theme = THEMES.find((t) => t.id === themeId) || THEMES[0];

  const setThemeById = (id: string) => {
    if (THEMES.some((t) => t.id === id)) {
      setThemeId(id);
      localStorage.setItem('cc-theme-id', id);
    }
  };

  return (
    <ThemeContext.Provider value={{ theme, setThemeById }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
