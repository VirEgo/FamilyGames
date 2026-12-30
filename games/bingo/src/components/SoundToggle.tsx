import { useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { isSoundEnabled, setSoundEnabled } from '../lib/sound';

export function SoundToggle({ className }: { className?: string }) {
  const [enabled, setEnabled] = useState(isSoundEnabled);

  const toggle = () => {
    const next = !enabled;
    setSoundEnabled(next);
    setEnabled(next);
  };

  return (
    <button
      type="button"
      className={['icon-button', className ?? ''].filter(Boolean).join(' ')}
      onClick={toggle}
      aria-pressed={enabled}
      aria-label={enabled ? 'Выключить звуки' : 'Включить звуки'}
      title={enabled ? 'Звуки включены' : 'Звуки выключены'}
    >
      {enabled ? <Volume2 size={20} /> : <VolumeX size={20} />}
    </button>
  );
}
