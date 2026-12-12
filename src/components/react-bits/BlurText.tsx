'use client';

// Adapted from DavidHDev/react-bits BlurText using existing motion/react
import React from 'react';
import { motion } from 'motion/react';

export function BlurText({
  text,
  delay = 45,
  initialDelay = 0,
  className = '',
  wordClassName = '',
}: {
  text: string;
  delay?: number;
  initialDelay?: number;
  className?: string;
  wordClassName?: string;
}) {
  const words = text.split(' ');

  return (
    <span className={`inline-flex flex-wrap gap-x-[0.26em] ${className}`}>
      {words.map((word, idx) => (
        <motion.span
          key={`${word}-${idx}`}
          initial={{ opacity: 0, y: 14, filter: 'blur(8px)', scale: 0.96 }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)', scale: 1 }}
          transition={{
            duration: 0.42,
            delay: (initialDelay + idx * delay) / 1000,
            ease: [0.23, 1, 0.32, 1],
          }}
          className={`inline-block will-change-[transform,filter,opacity] ${wordClassName}`}
        >
          {word}
        </motion.span>
      ))}
    </span>
  );
}
