import { useEffect, useRef } from 'react'

const WAVE_COLORS = ['#8B52F5', '#D340D8', '#F13E6C', '#FA9418', '#FFF07A']

/** Lightweight animated color bands shared by the customer and staff dashboards. */
function DashboardWaveCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let width = 0
    let height = 0
    let frame = 0
    let phase = 0
    let previousTime = 0

    const resize = () => {
      const bounds = canvas.getBoundingClientRect()
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.75)
      width = bounds.width
      height = bounds.height
      canvas.width = Math.round(width * pixelRatio)
      canvas.height = Math.round(height * pixelRatio)
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
    }

    const boundary = (x: number, lane: number) => {
      const progress = x / Math.max(width, 1)
      const diagonal = height * (0.88 - progress * 0.65)
      const wave = Math.sin(progress * 7.4 - phase + lane * 0.14) * height * 0.027
        + Math.sin(progress * 3.1 + phase * 0.62) * height * 0.018
      return diagonal + lane * height * 0.115 + wave
    }

    const draw = (time: number) => {
      if (!context || !width || !height) return
      if (previousTime && !reducedMotion.matches) {
        phase += Math.min(time - previousTime, 48) * 0.00072
      }
      previousTime = time
      context.clearRect(0, 0, width, height)

      const steps = Math.max(48, Math.ceil(width / 12))
      WAVE_COLORS.forEach((color, lane) => {
        context.beginPath()
        for (let step = 0; step <= steps; step += 1) {
          const x = (step / steps) * width
          const y = boundary(x, lane)
          if (step === 0) context.moveTo(x, y)
          else context.lineTo(x, y)
        }
        for (let step = steps; step >= 0; step -= 1) {
          const x = (step / steps) * width
          context.lineTo(x, boundary(x, lane + 1))
        }
        context.closePath()
        context.fillStyle = color
        context.fill()
      })

      if (!reducedMotion.matches && document.visibilityState === 'visible') {
        frame = window.requestAnimationFrame(draw)
      }
    }

    const start = () => {
      window.cancelAnimationFrame(frame)
      previousTime = 0
      frame = window.requestAnimationFrame(draw)
    }
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') start()
      else window.cancelAnimationFrame(frame)
    }

    const resizeObserver = new ResizeObserver(() => {
      resize()
      start()
    })
    resizeObserver.observe(canvas)
    resize()
    start()
    document.addEventListener('visibilitychange', handleVisibility)
    reducedMotion.addEventListener('change', start)

    return () => {
      window.cancelAnimationFrame(frame)
      resizeObserver.disconnect()
      document.removeEventListener('visibilitychange', handleVisibility)
      reducedMotion.removeEventListener('change', start)
    }
  }, [])

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" />
}

export function DashboardWaveBackdrop() {
  return (
    <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
      <DashboardWaveCanvas />
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(255,253,250,0.96)_0%,rgba(255,253,250,0.76)_42%,rgba(255,253,250,0.18)_100%)]" />
    </div>
  )
}
