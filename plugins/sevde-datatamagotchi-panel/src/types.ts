export type CharacterMode = 'cyber-pet' | 'pixel-blob' | 'circuit-cat';

export type ThemeAccent = 'ocean' | 'violet' | 'emerald' | 'amber' | 'rose';

export interface TamagotchiPanelOptions {
  petName: string;
  characterMode: CharacterMode;
  themeAccent: ThemeAccent;
  stressThreshold: number;
  crisisThreshold: number;
  stagnationWindow: number;
  unit: string;
  enableAi: boolean;
  aiSensitivity: number;
  showSparkline: boolean;
  showThoughtBubble: boolean;
  showXaiControls: boolean;
}

export const THEME_PALETTES: Record<
  ThemeAccent,
  { primary: string; soft: string; glow: string; border: string }
> = {
  ocean: {
    primary: '#38BDF8',
    soft: 'rgba(56, 189, 248, 0.14)',
    glow: 'rgba(56, 189, 248, 0.35)',
    border: 'rgba(56, 189, 248, 0.35)',
  },
  violet: {
    primary: '#A78BFA',
    soft: 'rgba(167, 139, 250, 0.14)',
    glow: 'rgba(167, 139, 250, 0.35)',
    border: 'rgba(167, 139, 250, 0.35)',
  },
  emerald: {
    primary: '#34D399',
    soft: 'rgba(52, 211, 153, 0.14)',
    glow: 'rgba(52, 211, 153, 0.35)',
    border: 'rgba(52, 211, 153, 0.35)',
  },
  amber: {
    primary: '#FBBF24',
    soft: 'rgba(251, 191, 36, 0.14)',
    glow: 'rgba(251, 191, 36, 0.35)',
    border: 'rgba(251, 191, 36, 0.35)',
  },
  rose: {
    primary: '#FB7185',
    soft: 'rgba(251, 113, 133, 0.14)',
    glow: 'rgba(251, 113, 133, 0.35)',
    border: 'rgba(251, 113, 133, 0.35)',
  },
};
