import { OrbitControls } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { motion, useInView, useReducedMotion } from 'motion/react'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import ThreeGlobe from 'three-globe'
import { PageContainer } from '../common/PageContainer'
import countries from '../../data/globe.json'

const globeRadius = 100
const nairobi = { lat: -1.286389, lng: 36.817223 }

const destinations = [
  { lat: 25.2048, lng: 55.2708, altitude: 0.19 },
  { lat: 48.8566, lng: 2.3522, altitude: 0.25 },
  { lat: 19.076, lng: 72.8777, altitude: 0.18 },
  { lat: -33.9249, lng: 18.4241, altitude: 0.17 },
  { lat: 51.5072, lng: -0.1276, altitude: 0.26 },
  { lat: 1.3521, lng: 103.8198, altitude: 0.2 },
  { lat: 40.7128, lng: -74.006, altitude: 0.32 },
  { lat: 35.6762, lng: 139.6503, altitude: 0.29 },
]

function pointOnGlobe(
  latitude: number,
  longitude: number,
  radius: number,
) {
  const phi = THREE.MathUtils.degToRad(90 - latitude)
  const theta = THREE.MathUtils.degToRad(90 - longitude)

  return new THREE.Vector3(
    radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  )
}

const nairobiPoint = pointOnGlobe(nairobi.lat, nairobi.lng, globeRadius)
const nairobiRotation = -Math.atan2(nairobiPoint.x, nairobiPoint.z)

interface ConnectionArc {
  order: number
  startLat: number
  startLng: number
  endLat: number
  endLng: number
  arcAlt: number
  color: string
  isInbound: boolean
}

interface GlobePoint {
  lat: number
  lng: number
  color: string
}

const connectionColors = ['#806750', '#A88C6F', '#9A8065']
const connectionArcs: ConnectionArc[] = [
  {
    order: 0,
    startLat: 31.2304,
    startLng: 121.4737,
    endLat: nairobi.lat,
    endLng: nairobi.lng,
    arcAlt: 0.28,
    color: '#49372B',
    isInbound: true,
  },
  ...destinations.map((destination, index) => ({
    order: index + 1,
    startLat: nairobi.lat,
    startLng: nairobi.lng,
    endLat: destination.lat,
    endLng: destination.lng,
    arcAlt: destination.altitude,
    color: connectionColors[index % connectionColors.length],
    isInbound: false,
  })),
]

const globePoints: GlobePoint[] = [
  { lat: nairobi.lat, lng: nairobi.lng, color: '#49372B' },
  ...destinations.map(({ lat, lng }, index) => ({
    lat,
    lng,
    color: connectionColors[index % connectionColors.length],
  })),
]

function GlobeScene({ animated }: { animated: boolean }) {
  const globe = useMemo(() => new ThreeGlobe(), [])

  useEffect(() => {
    globe
      .showGlobe(true)
      .showGraticules(false)
      .showAtmosphere(true)
      .atmosphereColor('#C6AD91')
      .atmosphereAltitude(0.1)
      .hexPolygonsData(countries.features)
      .hexPolygonResolution(3)
      .hexPolygonMargin(0.72)
      .hexPolygonColor(() => '#806750')
      .arcsData(connectionArcs)
      .arcStartLat((arc: object) => (arc as ConnectionArc).startLat)
      .arcStartLng((arc: object) => (arc as ConnectionArc).startLng)
      .arcEndLat((arc: object) => (arc as ConnectionArc).endLat)
      .arcEndLng((arc: object) => (arc as ConnectionArc).endLng)
      .arcColor((arc: object) => (arc as ConnectionArc).color)
      .arcAltitude((arc: object) => (arc as ConnectionArc).arcAlt)
      .arcStroke((arc: object) =>
        (arc as ConnectionArc).isInbound ? 0.5 : 0.32,
      )
      .arcDashLength(0.58)
      .arcDashGap(1.35)
      .arcDashInitialGap((arc: object) => (arc as ConnectionArc).order * 0.2)
      .arcDashAnimateTime(() => 9000)
      .pointsData(globePoints)
      .pointLat((point) => (point as GlobePoint).lat)
      .pointLng((point) => (point as GlobePoint).lng)
      .pointColor((point) => (point as GlobePoint).color)
      .pointAltitude(0.012)
      .pointRadius(0.8)
      .pointsMerge(true)

    globe.globeMaterial(
      new THREE.MeshPhongMaterial({
        color: '#E9DDCC',
        emissive: '#C6AD91',
        emissiveIntensity: 0.08,
        shininess: 8,
      }),
    )

    return () => {
      globe.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.geometry.dispose()
          const materials = Array.isArray(child.material)
            ? child.material
            : [child.material]
          materials.forEach((material) => material.dispose())
        }
      })
    }
  }, [globe])

  return (
    <group rotation={[0, nairobiRotation, 0]}>
      <ambientLight intensity={0.9} color="#F7F2E9" />
      <directionalLight
        position={[-3, 4, 5]}
        intensity={1.4}
        color="#FFF8EC"
      />
      <primitive object={globe} />
      <OrbitControls
        enablePan={false}
        enableZoom={false}
        autoRotate={animated}
        autoRotateSpeed={0.22}
        minDistance={310}
        maxDistance={310}
        minPolarAngle={Math.PI / 2.5}
        maxPolarAngle={Math.PI / 1.5}
      />
    </group>
  )
}

function GlobeFallback() {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-[12%] rounded-full border border-mocha/20 bg-[radial-gradient(circle_at_36%_30%,#f7f2e9_0%,#c6ad91_58%,#806750_100%)] shadow-[inset_-1.5rem_-1rem_2rem_rgba(73,55,43,0.18),0_1rem_3rem_rgba(73,55,43,0.14)]"
    />
  )
}

export function GlobalReachSection() {
  const sectionRef = useRef<HTMLElement>(null)
  const isInView = useInView(sectionRef, { margin: '120px 0px' })
  const prefersReducedMotion = useReducedMotion() ?? false
  const globeIsAnimated = isInView && !prefersReducedMotion

  return (
    <motion.section
      ref={sectionRef}
      aria-labelledby="global-reach-heading"
      className="overflow-hidden bg-beige/55 py-14 sm:py-20"
      initial={false}
      animate={
        prefersReducedMotion || isInView
          ? { opacity: 1, y: 0 }
          : { opacity: 0, y: 18 }
      }
      transition={
        prefersReducedMotion
          ? { duration: 0 }
          : { duration: 0.8, ease: [0.2, 0.7, 0.2, 1] }
      }
    >
      <PageContainer className="grid items-center gap-3 md:grid-cols-[0.8fr_1.2fr] md:gap-8 lg:gap-12">
        <div className="relative z-10 mx-auto max-w-lg text-center md:mx-0 md:text-left">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.25em] text-mocha">
            Slayed By Sharline · Nairobi
          </p>
          <h2
            id="global-reach-heading"
            className="font-display text-4xl leading-tight tracking-tight text-brown sm:text-5xl"
          >
            Beyond Nairobi,
            <br className="hidden sm:block" /> with style.
          </h2>
          <p className="mt-4 text-base leading-7 text-brown/80 sm:text-lg">
            Rooted in Nairobi. Inspired by the world.
          </p>
        </div>

        <div
          role="img"
          aria-label="A warm-toned three-dimensional globe centered on Nairobi, with subtle animated arcs and connection points."
          className="relative mx-auto aspect-square w-full max-w-[42rem] bg-[radial-gradient(ellipse_at_center,rgba(247,242,233,0.9)_0%,rgba(233,221,204,0)_68%)]"
        >
          <Canvas
            aria-hidden="true"
            dpr={[1, 1.5]}
            frameloop={globeIsAnimated ? 'always' : 'demand'}
            camera={{ position: [0, 0, 310], fov: 40 }}
            gl={{ alpha: true, antialias: true }}
            fallback={<GlobeFallback />}
          >
            <GlobeScene animated={globeIsAnimated} />
          </Canvas>
        </div>
      </PageContainer>
    </motion.section>
  )
}
