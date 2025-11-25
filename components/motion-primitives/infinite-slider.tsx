"use client"

import React, { ReactNode, useRef } from 'react'

interface InfiniteSliderProps {
  children: ReactNode
  speed?: number
  speedOnHover?: number
  direction?: 'left' | 'right'
  gap?: number
  className?: string
}

export function InfiniteSlider({
  children,
  speed = 40,
  speedOnHover,
  direction = 'left',
  gap = 16,
  className = '',
}: InfiniteSliderProps) {
  const sliderRef = useRef<HTMLDivElement>(null)
  const scrollerRef = useRef<HTMLUListElement>(null)
  const clonedScrollerRef = useRef<HTMLUListElement>(null)

  return (
    <div
      ref={sliderRef}
      className={`overflow-hidden ${className}`}
    >
      <div
        className="flex w-max animate-scroll hover:[animation-play-state:paused]"
        style={{
          ['--animation-speed' as string]: `${speed}s`,
          ['--animation-speed-hover' as string]: speedOnHover ? `${speedOnHover}s` : `${speed}s`,
          ['--gap' as string]: `${gap}px`,
          ['--direction' as string]: direction === 'left' ? 'forwards' : 'reverse',
        }}
      >
        <ul ref={scrollerRef} className="flex w-max items-center gap-[var(--gap)]">
          {children}
        </ul>
        <ul ref={clonedScrollerRef} className="flex w-max items-center gap-[var(--gap)]">
          {children}
        </ul>
      </div>

      <style jsx>{`
        @keyframes scroll {
          to {
            transform: translateX(calc(-50% - calc(var(--gap) / 2)));
          }
        }

        .animate-scroll {
          animation: scroll var(--animation-speed) linear infinite;
          display: flex;
          width: max-content;
        }

        .animate-scroll:hover {
          animation-duration: var(--animation-speed-hover);
        }
      `}</style>
    </div>
  )
}