import { useMemo } from 'react';
import { motion, useReducedMotion } from 'motion/react';

const COLORS = ['#B9A7E0', '#F4BBA2', '#F2D58C', '#EFAEC3', '#A9D6C3', '#9FC6E3', '#FFF9EF'];

interface Piece {
  left: number;
  delay: number;
  duration: number;
  drift: number;
  rotate: number;
  width: number;
  height: number;
  color: string;
  round: boolean;
}

export function ConfettiBurst({ count = 34 }: { count?: number }) {
  const reduce = useReducedMotion();
  const pieces = useMemo<Piece[]>(
    () =>
      Array.from({ length: count }, (_, index) => {
        const seed = (index * 9301 + 49297) % 233280;
        const first = seed / 233280;
        const second = ((index * 4177 + 12345) % 10007) / 10007;
        const round = index % 3 === 0;
        const width = 7 + Math.round(first * 7);

        return {
          left: 4 + ((index * 37) % 93),
          delay: first * 0.45,
          duration: 2.3 + second * 1.3,
          drift: (first - 0.5) * 180,
          rotate: (second - 0.5) * 720,
          width,
          height: round ? width : Math.round(width * 1.7),
          color: COLORS[index % COLORS.length],
          round,
        };
      }),
    [count],
  );

  if (reduce) return null;

  return (
    <div className="confetti" aria-hidden="true">
      {pieces.map((piece, index) => (
        <motion.span
          key={index}
          className={['confetti__piece', piece.round ? 'confetti__piece--round' : '']
            .filter(Boolean)
            .join(' ')}
          style={{
            left: `${piece.left}%`,
            width: piece.width,
            height: piece.height,
            backgroundColor: piece.color,
          }}
          initial={{ y: '-12vh', x: 0, opacity: 0, rotate: 0 }}
          animate={{
            y: '108vh',
            x: piece.drift,
            opacity: [0, 1, 1, 0.15],
            rotate: piece.rotate,
          }}
          transition={{
            duration: piece.duration,
            delay: piece.delay,
            ease: [0.2, 0.5, 0.5, 1],
          }}
        />
      ))}
    </div>
  );
}
