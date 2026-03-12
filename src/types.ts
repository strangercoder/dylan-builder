export interface ImageAsset {
  name: string;
  data: string; // base64 data URL
  width?: number;
  height?: number;
}

export interface FilterOption {
  name: string;
  key: string;
  tooltip?: string;
}

export interface FilterGroup {
  id: string;
  name: string;
  key: string;
  tooltip: string;
  checked: boolean;
  options: FilterOption[];
}

export interface Item {
  id: string;
  name: string;
  year?: number;
  image?: ImageAsset;
  quote?: string;
  filterKeys: Record<string, string[]>; // filterGroupKey -> selected option keys
}

export interface ThemeColors {
  background: string;
  text: string;
  accent: string;
  cardBorder: string;
}

export interface ProjectConfig {
  title: string;
  description: string;
  logo?: ImageAsset;
  heroLeft?: ImageAsset;
  heroRight?: ImageAsset;
  items: Item[];
  filters: FilterGroup[];
  theme: ThemeColors;
  themePreset: string;
  step: number;
}

export const THEME_PRESETS: Record<string, ThemeColors> = {
  Classic: {
    background: '#ffffff',
    text: '#1a1a1a',
    accent: '#990000',
    cardBorder: '#000000',
  },
  Dark: {
    background: '#1a1a2e',
    text: '#e0e0e0',
    accent: '#e94560',
    cardBorder: '#16213e',
  },
  Warm: {
    background: '#fdf6e3',
    text: '#3c3836',
    accent: '#b57614',
    cardBorder: '#d5c4a1',
  },
  Minimal: {
    background: '#fafafa',
    text: '#333333',
    accent: '#0066cc',
    cardBorder: '#e0e0e0',
  },
};

export const DEFAULT_PROJECT: ProjectConfig = {
  title: '',
  description: '',
  items: [],
  filters: [],
  theme: THEME_PRESETS.Classic,
  themePreset: 'Classic',
  step: 0,
};
