import { PanelPlugin } from '@grafana/data';
import { TamagotchiPanel } from './components/TamagotchiPanel';
import { TamagotchiPanelOptions } from './types';

export const plugin = new PanelPlugin<TamagotchiPanelOptions>(TamagotchiPanel).setPanelOptions((builder) => {
  return builder
    .addTextInput({
      path: 'petName',
      name: 'Companion Name',
      description: 'Display name for your Data Tamagotchi companion',
      defaultValue: 'Bosphorus Bot',
      category: ['Character & Theme'],
    })
    .addSelect({
      path: 'characterMode',
      name: 'Character Mode',
      description: 'Choose the visual persona of your Data Tamagotchi',
      defaultValue: 'cyber-pet',
      category: ['Character & Theme'],
      settings: {
        options: [
          { value: 'cyber-pet', label: 'Cyber Pet (Minimalist Droid)' },
          { value: 'pixel-blob', label: 'Pixel Blob (Retro Spirit)' },
          { value: 'circuit-cat', label: 'Circuit Cat (Observatory Feline)' },
        ],
      },
    })
    .addSelect({
      path: 'themeAccent',
      name: 'Theme Accent Color',
      description: 'Primary color palette for UI accents and normal mood glow',
      defaultValue: 'ocean',
      category: ['Character & Theme'],
      settings: {
        options: [
          { value: 'ocean', label: 'Ocean Cyan' },
          { value: 'violet', label: 'Nebula Violet' },
          { value: 'emerald', label: 'Emerald Pulse' },
          { value: 'amber', label: 'Solar Amber' },
          { value: 'rose', label: 'Coral Rose' },
        ],
      },
    })
    .addNumberInput({
      path: 'stressThreshold',
      name: 'Stress Threshold',
      description: 'Value at which the Tamagotchi starts sweating / feeling stressed',
      defaultValue: 70,
      category: ['Thresholds & Stagnation'],
    })
    .addNumberInput({
      path: 'crisisThreshold',
      name: 'Crisis Threshold',
      description: 'Critical value at which the Tamagotchi enters panic/crisis mode',
      defaultValue: 90,
      category: ['Thresholds & Stagnation'],
    })
    .addNumberInput({
      path: 'stagnationWindow',
      name: 'Sleep Stagnation Window (ticks)',
      description: 'Consecutive flat samples before the character falls asleep',
      defaultValue: 8,
      category: ['Thresholds & Stagnation'],
    })
    .addTextInput({
      path: 'unit',
      name: 'Metric Unit Suffix',
      description: 'Displayed next to metric numbers (e.g., %, ms, °C)',
      defaultValue: '%',
      category: ['Thresholds & Stagnation'],
    })
    .addBooleanSwitch({
      path: 'enableAi',
      name: 'Enable Client-Side AI Brain',
      description: 'Run online Welford Z-score, CUSUM drift, Holt forecasting, and Shannon entropy in-browser',
      defaultValue: true,
      category: ['Client-Side AI Engine'],
    })
    .addSliderInput({
      path: 'aiSensitivity',
      name: 'Base AI Sensitivity',
      description: 'Higher values detect subtle anomalies and concept drift earlier',
      defaultValue: 1.0,
      category: ['Client-Side AI Engine'],
      settings: {
        min: 0.5,
        max: 2.0,
        step: 0.1,
      },
    })
    .addBooleanSwitch({
      path: 'showSparkline',
      name: 'Show Interactive Sparkline & Forecast',
      defaultValue: true,
      category: ['Display Options'],
    })
    .addBooleanSwitch({
      path: 'showThoughtBubble',
      name: 'Show XAI Thought Bubble',
      defaultValue: true,
      category: ['Display Options'],
    })
    .addBooleanSwitch({
      path: 'showXaiControls',
      name: 'Show Human-in-the-Loop Teach Bar',
      defaultValue: true,
      category: ['Display Options'],
    });
});
