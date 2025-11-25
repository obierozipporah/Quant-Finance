"use client"

import React from 'react'

interface ProgressiveBlurProps {
  direction?: 'left' | 'right' | 'top' | 'bottom'
  blurIntensity?: number
  className?: string
}

export function ProgressiveBlur({
  direction = 'left',
  blurIntensity = 1,
  className = '',
}: ProgressiveBlurProps) {
  const getGradient = () => {
    const blur = `blur(${blurIntensity * 4}px)`
    switch (direction) {
      case 'left':
        return `linear-gradient(to right, hsl(var(--background)) 0%, transparent 100%)`
      case 'right':
        return `linear-gradient(to left, hsl(var(--background)) 0%, transparent 100%)`
      case 'top':
        return `linear-gradient(to bottom, hsl(var(--background)) 0%, transparent 100%)`
      case 'bottom':
        return `linear-gradient(to top, hsl(var(--background)) 0%, transparent 100%)`
      default:
        return `linear-gradient(to right, hsl(var(--background)) 0%, transparent 100%)`
    }
  }

  return (
    <div
      className={className}
      style={{
        background: getGradient(),
      }}
    />
  )
}