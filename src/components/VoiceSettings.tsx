import React from 'react';
import { Settings } from 'lucide-react';

export interface VoiceConfig {
  language: string;
  voiceName: string;
  speed: number;
  pitch: number;
}

interface Props {
  config: VoiceConfig;
  onChange: (config: VoiceConfig) => void;
}

export function VoiceSettings({ config, onChange }: Props) {
  const update = (key: keyof VoiceConfig, value: any) => {
    onChange({ ...config, [key]: value });
  };

  return (
    <div className="glass-panel p-6 rounded-2xl flex flex-col gap-6">
      <div className="flex items-center gap-2 border-b border-[var(--color-glass-border)] pb-4">
        <Settings className="w-5 h-5 text-[#C0C0C0]" />
        <h2 className="text-lg font-semibold silver-text tracking-wide">Stimmeinstellungen</h2>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-xs text-[var(--text-muted)] uppercase tracking-wider mb-2">Sprache</label>
          <select
            value={config.language}
            onChange={(e) => update('language', e.target.value)}
            className="w-full bg-black/40 border border-[var(--color-glass-border)] rounded-lg p-2.5 text-sm focus:outline-none focus:border-[#FFD700] transition-colors appearance-none text-[var(--text-main)]"
          >
            <option value="de-DE">Deutsch</option>
            <option value="en-US">English (US)</option>
            <option value="en-GB">English (UK)</option>
            <option value="es-ES">Español</option>
            <option value="fr-FR">Français</option>
          </select>
        </div>

        <div>
          <label className="block text-xs text-[var(--text-muted)] uppercase tracking-wider mb-2">Stimme</label>
          <select
            value={config.voiceName}
            onChange={(e) => update('voiceName', e.target.value)}
            className="w-full bg-black/40 border border-[var(--color-glass-border)] rounded-lg p-2.5 text-sm focus:outline-none focus:border-[#FFD700] transition-colors appearance-none text-[var(--text-main)]"
          >
            <option value="Kore">Kore (Weiblich, Klar)</option>
            <option value="Zephyr">Zephyr (Weiblich, Warm)</option>
            <option value="Puck">Puck (Neutral)</option>
            <option value="Charon">Charon (Männlich, Tief)</option>
            <option value="Fenrir">Fenrir (Männlich, Kräftig)</option>
          </select>
        </div>

        <div>
          <div className="flex justify-between mb-2">
            <label className="text-xs text-[var(--text-muted)] uppercase tracking-wider">Geschwindigkeit</label>
            <span className="text-xs font-mono text-[#FFD700]">{config.speed.toFixed(1)}x</span>
          </div>
          <input
            type="range"
            min="0.5"
            max="2.0"
            step="0.1"
            value={config.speed}
            onChange={(e) => update('speed', parseFloat(e.target.value))}
            className="w-full accent-[#FFD700]"
          />
        </div>

        <div className="opacity-50 cursor-not-allowed" title="Tonhöhe wird von diesem Modell aktuell nicht direkt unterstützt">
          <div className="flex justify-between mb-2">
            <label className="text-xs text-[var(--text-muted)] uppercase tracking-wider">Tonhöhe (Pitch)</label>
            <span className="text-xs font-mono text-[#C0C0C0]">{config.pitch.toFixed(1)}</span>
          </div>
          <input
            type="range"
            min="-10"
            max="10"
            step="1"
            value={config.pitch}
            disabled
            className="w-full accent-[#C0C0C0]"
          />
        </div>
      </div>
    </div>
  );
}
