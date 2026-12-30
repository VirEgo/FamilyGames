import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { sounds } from '../lib/sound';

const STEPS = ['3', '2', '1', 'Поехали!'] as const;
const STEP_MS = 640;
const TOTAL_MS = STEP_MS * STEPS.length + 300;

export function StartCurtain({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState(0);
  const reduce = useReducedMotion();
  const onDoneRef = useRef(onDone);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const room = dialog.closest('.room');
    dialog.showModal();
    return () => {
      dialog.close();
      // The lobby's Ready button is removed when play starts. Give keyboard
      // users a meaningful next stop if native focus restoration had no target.
      if (document.activeElement === document.body && !document.querySelector(':modal')) {
        const next =
          room?.querySelector<HTMLButtonElement>('.game__draw-button:enabled') ??
          room?.querySelector<HTMLButtonElement>('.turn-player--button');
        next?.focus({ preventScroll: true });
      }
    };
  }, []);

  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    const timers: number[] = [];
    sounds.countdown(false);

    for (let index = 1; index < STEPS.length; index += 1) {
      timers.push(
        window.setTimeout(() => {
          setStep(index);
          sounds.countdown(index === STEPS.length - 1);
        }, STEP_MS * index),
      );
    }

    timers.push(window.setTimeout(() => onDoneRef.current(), TOTAL_MS));

    return () => {
      for (const timer of timers) window.clearTimeout(timer);
    };
  }, []);

  const isGo = step === STEPS.length - 1;
  const wordTransition = reduce
    ? { duration: 0.12 }
    : ({ type: 'spring', stiffness: 320, damping: 22 } as const);

  return (
    <motion.dialog
      className="curtain"
      ref={dialogRef}
      style={{ width: '100%', height: '100%', maxWidth: 'none', maxHeight: 'none', margin: 0, border: 0 }}
      onCancel={(event) => event.preventDefault()}
      aria-modal="true"
      aria-label="Отсчёт перед началом раунда"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.03 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
    >
      <span className="curtain__blob curtain__blob--one" aria-hidden="true" />
      <span className="curtain__blob curtain__blob--two" aria-hidden="true" />
      <span className="curtain__blob curtain__blob--three" aria-hidden="true" />

      <div className="curtain__content">
        <p className="curtain__eyebrow">Раунд начинается</p>

        <div className="curtain__stage">
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={step}
              className={['curtain__word', isGo ? 'curtain__word--go' : ''].filter(Boolean).join(' ')}
              initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.5, y: 24 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 1.18, y: -12 }}
              transition={wordTransition}
            >
              {STEPS[step]}
            </motion.span>
          </AnimatePresence>
        </div>

        <p className="curtain__hint">
          {isGo ? 'Сейчас увидите, чей первый ход.' : 'Вдохните. Сейчас всё начнётся.'}
        </p>

        <div className="curtain__dots" aria-hidden="true">
          {STEPS.map((_, index) => (
            <span key={index} className={index <= step ? 'is-on' : ''} />
          ))}
        </div>
      </div>
    </motion.dialog>
  );
}
