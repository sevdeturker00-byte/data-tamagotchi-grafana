import React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { FieldType, LoadingState, MutableDataFrame } from '@grafana/data';
import { TamagotchiPanel } from '../components/TamagotchiPanel';
import { TamagotchiPanelOptions } from '../types';

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

function createMockPanelProps(values: number[], optionsOverride: Partial<TamagotchiPanelOptions> = {}): any {
  const now = Date.now();
  const frame = new MutableDataFrame({
    name: 'cpu_load_pct',
    fields: [
      { name: 'Time', type: FieldType.time, values: values.map((_, i) => now - (values.length - i) * 1000) },
      { name: 'cpu_load_pct', type: FieldType.number, values },
    ],
  });

  return {
    id: 101,
    width: 620,
    height: 360,
    data: {
      state: LoadingState.Done,
      series: [frame],
    },
    options: {
      petName: 'Bosphorus Bot',
      characterMode: 'cyber-pet',
      themeAccent: 'ocean',
      stressThreshold: 70,
      crisisThreshold: 90,
      stagnationWindow: 8,
      unit: '%',
      enableAi: true,
      aiSensitivity: 1.0,
      showSparkline: true,
      showThoughtBubble: true,
      showXaiControls: true,
      ...optionsOverride,
    },
  };
}

describe('TamagotchiPanel Component', () => {
  let container: HTMLDivElement;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    window.localStorage.clear();
  });

  afterEach(() => {
    container.remove();
  });

  test('renders mandatory student attribution and calm mood on normal data', () => {
    const props = createMockPanelProps([40, 42, 41, 43, 42, 44, 43, 41, 42, 43]);
    const root = createRoot(container);
    act(() => {
      root.render(<TamagotchiPanel {...props} />);
    });

    expect(container.textContent).toContain('Developed by Fatıma Sevde Türker (2024502066)');
    expect(container.textContent).toContain('HOMEOSTASIS');
    expect(container.textContent).toContain('Bosphorus Bot');

    act(() => root.unmount());
  });

  test('transitions to CRISIS badge when crisis threshold is exceeded', () => {
    const props = createMockPanelProps([45, 55, 68, 79, 92, 96]);
    const root = createRoot(container);
    act(() => {
      root.render(<TamagotchiPanel {...props} />);
    });

    expect(container.textContent).toContain('CRISIS');
    act(() => root.unmount());
  });

  test('opens Explainable AI Brain drawer when AI Brain button is clicked', () => {
    const props = createMockPanelProps([40, 41, 42, 40, 41, 42, 40, 41, 42, 41]);
    const root = createRoot(container);
    act(() => {
      root.render(<TamagotchiPanel {...props} />);
    });

    const aiBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('AI Brain')
    );
    expect(aiBtn).toBeDefined();

    act(() => {
      aiBtn?.click();
    });

    expect(container.textContent).toContain('Explainable AI Brain (100% Client-Side)');
    expect(container.textContent).toContain('Calibrated Affective State Probabilities');
    act(() => root.unmount());
  });
});
