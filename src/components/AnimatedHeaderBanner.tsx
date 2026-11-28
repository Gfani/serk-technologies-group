'use client';

import React, { useState, useEffect } from 'react';

interface Props {
  title: string;
}

export default function AnimatedHeaderBanner({ title }: Props) {
  const [displayedText, setDisplayedText] = useState(title);
  const [isDeleting, setIsDeleting] = useState(false);
  const [prefersReduced, setPrefersReduced] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      setPrefersReduced(mq.matches);
      if (mq.matches) {
        setDisplayedText(title);
        return;
      }
    }
    setDisplayedText('');
  }, [title]);

  useEffect(() => {
    if (prefersReduced) return;
    let timeout: NodeJS.Timeout;
    const typingSpeed = 85;
    const pauseFull = 2400;
    const pauseEmpty = 550;

    if (!isDeleting) {
      if (displayedText.length < title.length) {
        timeout = setTimeout(() => {
          setDisplayedText(title.substring(0, displayedText.length + 1));
        }, typingSpeed);
      } else {
        timeout = setTimeout(() => {
          setIsDeleting(true);
        }, pauseFull);
      }
    } else {
      if (displayedText.length > 0) {
        timeout = setTimeout(() => {
          setDisplayedText(title.substring(0, displayedText.length - 1));
        }, 45);
      } else {
        timeout = setTimeout(() => {
          setIsDeleting(false);
        }, pauseEmpty);
      }
    }

    return () => clearTimeout(timeout);
  }, [displayedText, isDeleting, title, prefersReduced]);

  return (
    <div className="w-full bg-white border-b border-[#DEE6E0] py-9 px-4 text-center">
      <div className="max-w-6xl mx-auto">
        <h1
          aria-label={title}
          className="text-3xl md:text-5xl font-bold font-serif text-[#E3AB72] tracking-tight inline-flex items-center justify-center"
        >
          <span>{displayedText}</span>
          {!prefersReduced && (
            <span className="text-[#E3AB72] font-light ml-1 animate-pulse" aria-hidden="true">|</span>
          )}
        </h1>
      </div>
    </div>
  );
}
