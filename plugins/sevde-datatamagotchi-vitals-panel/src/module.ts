import { PanelPlugin } from '@grafana/data';
import { VitalsPanel } from './components/VitalsPanel';
import { VitalsPanelOptions } from './types';

export const plugin = new PanelPlugin<VitalsPanelOptions>(VitalsPanel).setPanelOptions((builder) => {
  return builder
    .addTextInput({
      path: 'titleLabel',
      name: 'Vitals Header Label',
      defaultValue: 'Affective Vitals & AI Anomaly Timeline',
    })
    .addNumberInput({
      path: 'stressThreshold',
      name: 'Stress Threshold',
      defaultValue: 70,
    })
    .addNumberInput({
      path: 'crisisThreshold',
      name: 'Crisis Threshold',
      defaultValue: 90,
    })
    .addNumberInput({
      path: 'stagnationWindow',
      name: 'Sleep Stagnation Window',
      defaultValue: 8,
    })
    .addSliderInput({
      path: 'aiSensitivity',
      name: 'AI Sensitivity',
      defaultValue: 1.0,
      settings: { min: 0.5, max: 2.0, step: 0.1 },
    })
    .addTextInput({
      path: 'unit',
      name: 'Unit',
      defaultValue: '%',
    });
});
