"use client"

import { useEffect, useRef, useState } from 'react'

export function useStickyHeader() {
  const [isStuck, setIsStuck] = useState(false)
  const [scrollProgress, setScrollProgress] = useState(0)
  const headerRef = useRef<HTMLDivElement>(null)
  const sectionRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleScroll = () => {
      if (!headerRef.current || !sectionRef.current) return

      const headerRect = headerRef.current.getBoundingClientRect()
      const sectionRect = sectionRef.current.getBoundingClientRect()
      
      // Check if header is stuck (at the top position)
      const stuck = headerRect.top <= 64 // 64px is the main header height
      setIsStuck(stuck)

      // Calculate scroll progress through the section
      if (sectionRect.height > 0) {
        const visibleHeight = Math.min(sectionRect.bottom, window.innerHeight) - Math.max(sectionRect.top, 64)
        const progress = Math.max(0, Math.min(100, (visibleHeight / sectionRect.height) * 100))
        setScrollProgress(progress)
      }
    }

    // Use requestAnimationFrame for smoother updates
    let ticking = false
    const optimizedHandleScroll = () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          handleScroll()
          ticking = false
        })
        ticking = true
      }
    }

    window.addEventListener('scroll', optimizedHandleScroll, { passive: true })
    handleScroll() // Initial check

    return () => window.removeEventListener('scroll', optimizedHandleScroll)
  }, [])

  return {
    isStuck,
    scrollProgress,
    headerRef,
    sectionRef
  }
}
