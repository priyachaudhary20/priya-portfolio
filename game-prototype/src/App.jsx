import { Suspense, useEffect, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing'
import * as THREE from 'three'
import { attachControls } from './game/controls'
import { Player } from './game/Player'
import { Palace } from './scene/Palace'
import { Terrace } from './scene/Terrace'
import { BlossomArch } from './scene/BlossomArch'
import { Grade } from './scene/Grade'
import { Journey } from './scene/Journey'
import { Backdrop } from './scene/Backdrop'
import { Petals } from './scene/Petals'
import { Lighting } from './scene/Lighting'
import { DestinationMarker } from './scene/DestinationMarker'
import { StaticBatch } from './scene/StaticBatch'
import { TopLinks } from './ui/TopLinks'
import { ResearchPanel } from './ui/ResearchPanel'
import { Hint } from './ui/Hint'
import { ExplorePrompt, ExplorePromptTracker } from './ui/ExplorePrompt'
import { IntroVideo } from './ui/IntroVideo'
import { devOff } from './game/devFlags'

// Dev convenience: http://localhost:5180/?off=intro jumps straight into the game.
const SKIP_INTRO = devOff('intro')

// Pixel ratio: never render above 1.5x (Retina at 2x = 78% more pixels for
// little visible gain), and step down automatically if frames drop.
const DPR_HIGH = Math.min(1.5, window.devicePixelRatio || 1)
const DPR_LOW = Math.min(1, DPR_HIGH)

export default function App() {
  const [dpr, setDpr] = useState(DPR_HIGH)
  // The opening film plays first; the game loads underneath and only takes
  // input / shows its UI once the film ends or is skipped.
  const [introDone, setIntroDone] = useState(SKIP_INTRO)
  useEffect(() => (introDone ? attachControls() : undefined), [introDone])
  return (
    <>
      <Canvas
        shadows={!devOff('shadow')}
        dpr={dpr}
        camera={{ fov: 46, near: 0.1, far: 1500, position: [0, 2.1, 8.6] }}
        // MSAA happens in the post-processing pass; antialiasing the default
        // framebuffer as well would be wasted work.
        gl={{ antialias: false, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 0.86 }}
        onCreated={({ gl, scene, camera }) => {
          if (import.meta.env.DEV) {
            gl.info.autoReset = false
            Object.assign(window, { __gl: gl, __scene: scene, __camera: camera })
          }
        }}
      >
        {/* steps down only when frames genuinely fall below ~40 fps; ignores one-off stalls */}
        <PerformanceMonitor bounds={() => [40, 55]} ms={500} iterations={6} threshold={0.8} flipflops={4} onDecline={() => setDpr(DPR_LOW)} onIncline={() => setDpr(DPR_HIGH)} />
        {/* pink-lavender haze, matched to the sky's horizon colour */}
        <fog attach="fog" args={['#d8b0da', 110, 560]} />
        <Suspense fallback={null}>
          <Lighting />
          <StaticBatch>
            <Backdrop />
            <Palace />
            <Terrace />
            <BlossomArch />
            <Journey />
          </StaticBatch>
          {!devOff('petals') && <Petals />}
          <Player />
          <DestinationMarker />
          <ExplorePromptTracker />
          {!devOff('post') && (
            <EffectComposer multisampling={4}>
              <Bloom mipmapBlur intensity={0.5} luminanceThreshold={1.0} luminanceSmoothing={0.25} radius={0.75} />
              <Grade />
              <Vignette offset={0.3} darkness={0.42} />
            </EffectComposer>
          )}
        </Suspense>
      </Canvas>
      {introDone ? (
        <>
          <div className="intro-fade" />
          <ExplorePrompt />
          <TopLinks />
          <Hint />
          <ResearchPanel />
        </>
      ) : (
        <IntroVideo onDone={() => setIntroDone(true)} />
      )}
    </>
  )
}
