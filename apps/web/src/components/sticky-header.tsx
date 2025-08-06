"use client"

import { useStickyHeader } from '@/hooks/use-sticky-header'
import { cn } from '@/lib/utils'
import { ReactNode } from 'react'

interface StickyHeaderProps {
  children: ReactNode
  className?: string
  showProgress?: boolean
}

export function StickyHeader({ children, className, showProgress = true }: StickyHeaderProps) {
  const { isStuck, scrollProgress, headerRef, sectionRef } = useStickyHeader()

  return (
    <>
      {/* Hidden reference element for scroll detection */}
      <div ref={sectionRef} className="h-0 w-full" />
      
      {/* Actual sticky header */}
      <div
        ref={headerRef}
        className={cn(
          "sticky-section-header",
          isStuck && "stuck",
          className
        )}
      >
        <div className="section-title">
          {children}
        </div>
        {showProgress && (
          <div
            className="section-progress"
            style={{ width: `${scrollProgress}%` }}
          />
        )}
      </div>
    </>
  )
}
