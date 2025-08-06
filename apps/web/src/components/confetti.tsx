"use client"

import { useEffect, useState } from "react"
import ReactConfetti from "react-confetti"

export default function Confetti() {
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 })
  const [particles, setParticles] = useState(200)

  useEffect(() => {
    // Set dimensions on mount
    setDimensions({
      width: window.innerWidth,
      height: window.innerHeight,
    })

    // Update dimensions on resize
    const handleResize = () => {
      setDimensions({
        width: window.innerWidth,
        height: window.innerHeight,
      })
    }

    // Gradually reduce particles
    const timer = setTimeout(() => {
      const interval = setInterval(() => {
        setParticles((prev) => {
          if (prev <= 0) {
            clearInterval(interval)
            return 0
          }
          return prev - 10
        })
      }, 1000)

      return () => clearInterval(interval)
    }, 3000)

    window.addEventListener("resize", handleResize)
    return () => {
      window.removeEventListener("resize", handleResize)
      clearTimeout(timer)
    }
  }, [])

  return (
    <ReactConfetti
      width={dimensions.width}
      height={dimensions.height}
      numberOfPieces={particles}
      recycle={false}
      colors={["#10b981", "#6366f1", "#f59e0b", "#ef4444", "#8b5cf6"]}
    />
  )
}

