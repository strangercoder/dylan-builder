import { create } from 'zustand';
import { get, set } from 'idb-keyval';
import type { ProjectConfig, Item, FilterGroup, ThemeColors, ImageAsset } from '../types';
import { DEFAULT_PROJECT } from '../types';

const IDB_KEY = 'sorter-builder-project';
const DEBOUNCE_MS = 300;

let debounceTimer: ReturnType<typeof setTimeout> | null = null;

function persistToIDB(state: ProjectConfig) {
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    set(IDB_KEY, state);
  }, DEBOUNCE_MS);
}

interface ProjectStore extends ProjectConfig {
  loaded: boolean;

  // Basics
  setBasics: (title: string, description: string, logo?: ImageAsset) => void;

  // Items
  addItem: (item: Item) => void;
  updateItem: (id: string, updates: Partial<Item>) => void;
  removeItem: (id: string) => void;
  reorderItems: (items: Item[]) => void;

  // Filters
  addFilter: (filter: FilterGroup) => void;
  updateFilter: (id: string, updates: Partial<FilterGroup>) => void;
  removeFilter: (id: string) => void;

  // Theme
  setTheme: (colors: ThemeColors, preset: string) => void;
  setHeroImages: (heroLeft?: ImageAsset, heroRight?: ImageAsset) => void;

  // Navigation
  setStep: (step: number) => void;

  // Persistence
  loadProject: () => Promise<void>;
  resetProject: () => void;

  // Import/Export
  exportJSON: () => string;
  importJSON: (json: string) => void;
}

function getProjectConfig(state: ProjectStore): ProjectConfig {
  return {
    title: state.title,
    description: state.description,
    logo: state.logo,
    heroLeft: state.heroLeft,
    heroRight: state.heroRight,
    items: state.items,
    filters: state.filters,
    theme: state.theme,
    themePreset: state.themePreset,
    step: state.step,
  };
}

export const useProjectStore = create<ProjectStore>()((setState, getState) => ({
  ...DEFAULT_PROJECT,
  loaded: false,

  setBasics: (title, description, logo) => {
    setState({ title, description, logo });
    persistToIDB(getProjectConfig(getState()));
  },

  addItem: (item) => {
    setState(s => ({ items: [...s.items, item] }));
    persistToIDB(getProjectConfig(getState()));
  },

  updateItem: (id, updates) => {
    setState(s => ({
      items: s.items.map(item => item.id === id ? { ...item, ...updates } : item),
    }));
    persistToIDB(getProjectConfig(getState()));
  },

  removeItem: (id) => {
    setState(s => ({ items: s.items.filter(item => item.id !== id) }));
    persistToIDB(getProjectConfig(getState()));
  },

  reorderItems: (items) => {
    setState({ items });
    persistToIDB(getProjectConfig(getState()));
  },

  addFilter: (filter) => {
    setState(s => ({ filters: [...s.filters, filter] }));
    persistToIDB(getProjectConfig(getState()));
  },

  updateFilter: (id, updates) => {
    setState(s => ({
      filters: s.filters.map(f => f.id === id ? { ...f, ...updates } : f),
    }));
    persistToIDB(getProjectConfig(getState()));
  },

  removeFilter: (id) => {
    setState(s => ({
      filters: s.filters.filter(f => f.id !== id),
      items: s.items.map(item => {
        const filterKeys = { ...item.filterKeys };
        // Find the filter to get its key
        const filter = s.filters.find(f => f.id === id);
        if (filter) delete filterKeys[filter.key];
        return { ...item, filterKeys };
      }),
    }));
    persistToIDB(getProjectConfig(getState()));
  },

  setTheme: (colors, preset) => {
    setState({ theme: colors, themePreset: preset });
    persistToIDB(getProjectConfig(getState()));
  },

  setHeroImages: (heroLeft, heroRight) => {
    setState({ heroLeft, heroRight });
    persistToIDB(getProjectConfig(getState()));
  },

  setStep: (step) => {
    setState({ step });
    persistToIDB(getProjectConfig(getState()));
  },

  loadProject: async () => {
    const saved = await get<ProjectConfig>(IDB_KEY);
    if (saved) {
      setState({ ...saved, loaded: true });
    } else {
      setState({ loaded: true });
    }
  },

  resetProject: () => {
    setState({ ...DEFAULT_PROJECT, loaded: true });
    set(IDB_KEY, DEFAULT_PROJECT);
  },

  exportJSON: () => {
    return JSON.stringify(getProjectConfig(getState()), null, 2);
  },

  importJSON: (json) => {
    const parsed = JSON.parse(json) as ProjectConfig;
    setState({ ...parsed, loaded: true });
    persistToIDB(parsed);
  },
}));
