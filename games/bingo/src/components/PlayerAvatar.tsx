const TONES = ['lilac', 'peach', 'mint', 'butter'] as const;

export interface PlayerAvatarProps {
  name: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

function toneFor(name: string): (typeof TONES)[number] {
  let hash = 0;
  for (const char of name) {
    hash = (hash * 31 + (char.codePointAt(0) ?? 0)) % 9973;
  }
  return TONES[hash % TONES.length];
}

export function PlayerAvatar({ name, size = 'md', className }: PlayerAvatarProps) {
  const initial = Array.from(name.trim())[0]?.toUpperCase() ?? '?';
  const tone = toneFor(name || 'Гость');

  return (
    <span
      className={['avatar', `avatar--${tone}`, `avatar--${size}`, className ?? ''].filter(Boolean).join(' ')}
      aria-hidden="true"
    >
      <span className="avatar__initial">{initial}</span>
    </span>
  );
}
