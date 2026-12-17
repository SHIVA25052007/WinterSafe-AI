import { Component, Suspense, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useReducedMotion } from 'motion/react';
import type { LocationInfo } from '../types';
import { SAMPLE_CITIES } from '../lib/samples';

/**
 * Coarse, hand-authored continent outlines in [longitude, latitude] pairs.
 * They are only used to scatter glowing dots on the 3D globe so it reads as
 * Earth at a glance — no map tiles, textures or network requests are needed.
 */
const LAND_POLYGONS: [number, number][][] = [
  // North America
  [[-168, 65], [-160, 71], [-140, 70], [-125, 70], [-100, 73], [-80, 73], [-60, 60], [-55, 50], [-65, 45], [-70, 42], [-80, 26], [-97, 26], [-105, 22], [-115, 30], [-125, 40], [-125, 49], [-135, 58], [-150, 60], [-165, 55]],
  // Greenland
  [[-55, 60], [-45, 60], [-20, 70], [-18, 82], [-45, 84], [-65, 80], [-58, 70]],
  // South America
  [[-80, 10], [-60, 12], [-50, 0], [-35, -6], [-38, -22], [-48, -30], [-55, -40], [-65, -55], [-72, -50], [-73, -35], [-70, -18], [-78, -5], [-80, 3]],
  // Europe
  [[-10, 36], [-9, 43], [-2, 44], [0, 49], [-5, 51], [2, 52], [5, 58], [12, 56], [18, 60], [30, 60], [40, 48], [30, 45], [28, 41], [22, 37], [15, 38], [12, 45], [5, 43], [0, 39], [-5, 36]],
  // Africa
  [[-17, 15], [-10, 28], [0, 34], [10, 37], [22, 33], [32, 31], [35, 22], [43, 12], [51, 11], [42, -2], [40, -15], [35, -25], [25, -34], [18, -34], [12, -18], [8, 4], [-8, 5], [-16, 12]],
  // Asia
  [[30, 45], [40, 48], [60, 55], [75, 72], [100, 77], [130, 73], [160, 70], [178, 66], [170, 60], [160, 55], [140, 52], [135, 42], [128, 35], [122, 30], [118, 22], [108, 18], [106, 8], [100, 4], [98, 12], [92, 21], [88, 22], [80, 10], [77, 8], [72, 20], [66, 25], [58, 25], [50, 30], [42, 38], [35, 36], [28, 41]],
  // Australia
  [[114, -22], [122, -18], [130, -12], [142, -11], [147, -19], [153, -27], [150, -38], [140, -38], [130, -32], [118, -35], [114, -28]],
  // British Isles
  [[-6, 50], [1.5, 51], [0, 58], [-6, 58], [-8, 54]],
  // Japan
  [[130, 32], [140, 36], [145, 44], [141, 45], [135, 35]],
  // Madagascar
  [[44, -13], [50, -15], [47, -25], [43, -22]],
  // New Zealand
  [[166, -46], [174, -41], [178, -37], [173, -35], [168, -44]],
  // Indonesia (rough)
  [[96, 5], [118, 4], [132, -2], [140, -6], [128, -9], [112, -8], [100, -2]],
];

function pointInPolygon(lon: number, lat: number, polygon: [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const [xi, yi] = polygon[i];
    const [xj, yj] = polygon[j];
    const intersects = yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi;
    if (intersects) inside = !inside;
  }
  return inside;
}

function latLonToVector3(lat: number, lon: number, radius = 1): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  );
}

function createDotTexture(): THREE.Texture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const gradient = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.45, 'rgba(186,230,253,0.95)');
  gradient.addColorStop(1, 'rgba(56,189,248,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

function LandDots({ texture }: { texture: THREE.Texture | null }) {
  const geometry = useMemo(() => {
    const positions: number[] = [];
    const radius = 1.004;
    for (let lat = -76; lat <= 80; lat += 2.6) {
      const step = 2.6 / Math.max(0.35, Math.cos((lat * Math.PI) / 180));
      for (let lon = -180; lon <= 180; lon += step) {
        let onLand = false;
        for (const polygon of LAND_POLYGONS) {
          if (pointInPolygon(lon, lat, polygon)) {
            onLand = true;
            break;
          }
        }
        if (!onLand) continue;
        const v = latLonToVector3(lat, lon, radius);
        positions.push(v.x, v.y, v.z);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    return geo;
  }, []);

  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <points geometry={geometry}>
      <pointsMaterial
        map={texture ?? undefined}
        color="#8bdcff"
        size={0.036}
        sizeAttenuation
        transparent
        opacity={0.95}
        depthWrite={false}
        alphaTest={0.02}
      />
    </points>
  );
}

function Graticule() {
  const lines = useMemo(() => {
    const result: THREE.BufferGeometry[] = [];
    const r = 0.996;
    const segments = 96;
    for (let lat = -60; lat <= 60; lat += 30) {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= segments; i += 1) {
        const lon = (i / segments) * 360 - 180;
        pts.push(latLonToVector3(lat, lon, r));
      }
      result.push(new THREE.BufferGeometry().setFromPoints(pts));
    }
    for (let lon = -180; lon < 180; lon += 30) {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= segments; i += 1) {
        const lat = (i / segments) * 180 - 90;
        pts.push(latLonToVector3(lat, lon, r));
      }
      result.push(new THREE.BufferGeometry().setFromPoints(pts));
    }
    return result;
  }, []);

  useEffect(() => () => lines.forEach((g) => g.dispose()), [lines]);

  return (
    <group>
      {lines.map((geometry, index) => (
        <lineLoop key={index} geometry={geometry}>
          <lineBasicMaterial color="#38bdf8" transparent opacity={0.16} depthWrite={false} />
        </lineLoop>
      ))}
    </group>
  );
}

function Atmosphere() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        uniforms: {
          uColor: { value: new THREE.Color('#38bdf8') },
          uIntensity: { value: 0.56 },
        },
        vertexShader: `
          varying vec3 vNormal;
          varying vec3 vView;
          void main() {
            vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
            vNormal = normalize(normalMatrix * normal);
            vView = normalize(-mvPosition.xyz);
            gl_Position = projectionMatrix * mvPosition;
          }
        `,
        fragmentShader: `
          uniform vec3 uColor;
          uniform float uIntensity;
          varying vec3 vNormal;
          varying vec3 vView;
          void main() {
            float glow = pow(clamp(0.65 - dot(vNormal, vView), 0.0, 2.0), 3.0);
            gl_FragColor = vec4(uColor, clamp(glow * uIntensity, 0.0, 1.0));
          }
        `,
      }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);
  return (
    <mesh scale={1.22}>
      <sphereGeometry args={[1, 48, 48]} />
      <primitive object={material} attach="material" />
    </mesh>
  );
}

function StarField() {
  const geometry = useMemo(() => {
    const positions: number[] = [];
    let seed = 20261217;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (let i = 0; i < 260; i += 1) {
      const r = 2.2 + rand() * 2.6;
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      positions.push(r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta));
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    return geo;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <points geometry={geometry}>
      <pointsMaterial color="#bae6fd" size={0.022} sizeAttenuation transparent opacity={0.65} depthWrite={false} />
    </points>
  );
}

function CityMarker({
  lat,
  lon,
  color,
  active = false,
  pulse = false,
}: {
  lat: number;
  lon: number;
  color: string;
  active?: boolean;
  pulse?: boolean;
}) {
  const position = useMemo(() => latLonToVector3(lat, lon, 1.012), [lat, lon]);
  const quaternion = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), position.clone().normalize()), [position]);
  const ringRef = useRef<THREE.Mesh>(null);
  const ringMatRef = useRef<THREE.MeshBasicMaterial>(null);

  useFrame(({ clock }) => {
    if (!pulse || !ringRef.current || !ringMatRef.current) return;
    const phase = (clock.getElapsedTime() * 0.9) % 1;
    const scale = 1 + phase * 2.6;
    ringRef.current.scale.set(scale, scale, 1);
    ringMatRef.current.opacity = (1 - phase) * 0.8;
  });

  return (
    <group position={position} quaternion={quaternion}>
      <mesh>
        <circleGeometry args={[active ? 0.022 : 0.014, 20]} />
        <meshBasicMaterial color={color} />
      </mesh>
      <mesh>
        <ringGeometry args={[active ? 0.03 : 0.02, active ? 0.038 : 0.025, 28]} />
        <meshBasicMaterial color={color} transparent opacity={active ? 0.9 : 0.55} side={THREE.DoubleSide} />
      </mesh>
      {pulse && (
        <mesh ref={ringRef}>
          <ringGeometry args={[0.028, 0.036, 32]} />
          <meshBasicMaterial ref={ringMatRef} color={color} transparent opacity={0.8} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
}

function Arc({ from, to, color = '#38bdf8' }: { from: LocationInfo; to: LocationInfo; color?: string }) {
  const geometry = useMemo(() => {
    const start = latLonToVector3(from.latitude, from.longitude, 1.012);
    const end = latLonToVector3(to.latitude, to.longitude, 1.012);
    const distance = start.distanceTo(end);
    const mid = start.clone().add(end).multiplyScalar(0.5).normalize().multiplyScalar(1.04 + distance * 0.28);
    const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
    return new THREE.TubeGeometry(curve, 40, 0.0032, 6, false);
  }, [from, to]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry}>
      <meshBasicMaterial color={color} transparent opacity={0.62} depthWrite={false} />
    </mesh>
  );
}

function GlobeScene({ location, reducedMotion }: { location: LocationInfo; reducedMotion: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const spinRef = useRef(0);
  const dragRef = useRef({ active: false, lastX: 0, lastY: 0, velocity: 0.22 });
  const tiltRef = useRef(0.22);
  const dotTexture = useMemo(() => createDotTexture(), []);
  useEffect(() => () => dotTexture?.dispose(), [dotTexture]);

  // Start with the selected location facing the camera.
  const baseRotation = useMemo(() => {
    const theta = -((location.longitude + 180) * Math.PI) / 180;
    return theta + Math.PI / 2;
  }, [location.longitude]);

  useFrame((_, delta) => {
    const group = groupRef.current;
    if (!group) return;
    if (!reducedMotion) {
      if (!dragRef.current.active) spinRef.current += delta * 0.085;
      group.rotation.y = baseRotation + spinRef.current;
    } else {
      group.rotation.y = baseRotation;
    }
    const targetTilt = 0.24 + (reducedMotion ? 0 : Math.sin(performance.now() / 5200) * 0.035);
    tiltRef.current += (targetTilt - tiltRef.current) * Math.min(1, delta * 2);
    group.rotation.x = tiltRef.current;
  });

  const targets = useMemo(
    () =>
      SAMPLE_CITIES.filter((city) => city.id !== 'delhi')
        .map((city) => ({ ...city, distance: Math.hypot(city.latitude - location.latitude, city.longitude - location.longitude) }))
        .sort((a, b) => a.distance - b.distance)
        .slice(0, 3),
    [location.latitude, location.longitude],
  );

  return (
    <>
      <ambientLight intensity={1.1} />
      <StarField />
      <group
        ref={groupRef}
        onPointerDown={(event) => {
          dragRef.current.active = true;
          dragRef.current.lastX = event.clientX;
          dragRef.current.lastY = event.clientY;
        }}
        onPointerMove={(event) => {
          if (!dragRef.current.active) return;
          const dx = event.clientX - dragRef.current.lastX;
          dragRef.current.lastX = event.clientX;
          spinRef.current += dx * 0.0055;
        }}
        onPointerUp={() => {
          dragRef.current.active = false;
        }}
        onPointerLeave={() => {
          dragRef.current.active = false;
        }}
      >
        <mesh>
          <sphereGeometry args={[0.985, 64, 64]} />
          <meshStandardMaterial color="#08203c" roughness={0.62} metalness={0.28} emissive="#06162c" emissiveIntensity={0.55} />
        </mesh>
        <Graticule />
        <LandDots texture={dotTexture} />
        {targets.map((city) => (
          <Arc key={city.id} from={location} to={city} color={city.id === 'reykjavik' ? '#a5b4fc' : '#38bdf8'} />
        ))}
        {SAMPLE_CITIES.map((city) => (
          <CityMarker key={city.id} lat={city.latitude} lon={city.longitude} color="rgba(125, 211, 252, 0.65)" />
        ))}
        <CityMarker lat={location.latitude} lon={location.longitude} color="#67e8f9" active pulse={!reducedMotion} />
      </group>
      <Atmosphere />
    </>
  );
}

/** Static SVG globe shown when WebGL is not available. */
export function GlobeFallback({ location }: { location: LocationInfo }) {
  const project = (lat: number, lon: number, radius = 92) => {
    const phi = ((lat + 90) * Math.PI) / 180;
    const theta = ((lon + 180) * Math.PI) / 180;
    return { x: 120 - radius * Math.sin(phi) * Math.cos(theta), y: 120 - radius * Math.cos(phi), visible: Math.sin(phi) * Math.sin(theta) >= -0.15 };
  };
  return (
    <svg viewBox="0 0 240 240" className="h-full w-full" role="img" aria-label={`Stylised globe highlighting ${location.name}`}>
      <defs>
        <radialGradient id="globe-fallback-bg" cx="38%" cy="32%" r="75%">
          <stop offset="0%" stopColor="#0e3a63" />
          <stop offset="60%" stopColor="#071c38" />
          <stop offset="100%" stopColor="#030b1a" />
        </radialGradient>
        <radialGradient id="globe-fallback-halo" cx="50%" cy="50%" r="50%">
          <stop offset="70%" stopColor="rgba(56,189,248,0)" />
          <stop offset="92%" stopColor="rgba(56,189,248,0.28)" />
          <stop offset="100%" stopColor="rgba(56,189,248,0)" />
        </radialGradient>
      </defs>
      <circle cx="120" cy="120" r="118" fill="url(#globe-fallback-halo)" />
      <circle cx="120" cy="120" r="94" fill="url(#globe-fallback-bg)" stroke="rgba(125,211,252,0.4)" strokeWidth="1.2" />
      {[-60, -30, 0, 30, 60].map((lat) => {
        const y = 120 - 94 * Math.sin((lat * Math.PI) / 180);
        const rx = 94 * Math.cos((lat * Math.PI) / 180);
        return <ellipse key={lat} cx="120" cy={y} rx={rx} ry={Math.max(2, rx * 0.22)} fill="none" stroke="rgba(125,211,252,0.22)" strokeWidth="0.8" />;
      })}
      {[-60, -30, 0, 30, 60].map((lon) => (
        <ellipse key={lon} cx="120" cy="120" rx={Math.abs(94 * Math.sin((lon * Math.PI) / 180)) + 2} ry="94" fill="none" stroke="rgba(125,211,252,0.18)" strokeWidth="0.8" />
      ))}
      {SAMPLE_CITIES.map((city) => {
        const p = project(city.latitude, city.longitude);
        if (!p.visible) return null;
        return <circle key={city.id} cx={p.x} cy={p.y} r="2.2" fill="rgba(125,211,252,0.75)" />;
      })}
      {(() => {
        const p = project(location.latitude, location.longitude);
        return (
          <g transform={`translate(${p.x} ${p.y})`}>
            <circle r="9" fill="rgba(103,232,249,0.18)" />
            <circle r="4" fill="#67e8f9" />
            <circle r="1.6" fill="#ffffff" />
          </g>
        );
      })()}
    </svg>
  );
}

class GlobeErrorBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    // WebGL can be unavailable in remote desktops or hardened browsers; the SVG fallback takes over.
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

interface GlobeProps {
  location: LocationInfo;
  className?: string;
}

/** Interactive 3D Earth with deterministic "frozen" mode for reduced motion. */
export function Globe({ location, className = '' }: GlobeProps) {
  const reducedMotion = useReducedMotion() ?? false;
  const fallback = <GlobeFallback location={location} />;

  return (
    <div
      className={`globe-shell relative h-full w-full cursor-grab select-none active:cursor-grabbing ${className}`}
      style={{ touchAction: 'pan-y' }}
      role="img"
      aria-label={`Interactive 3D globe centred on ${location.name}. Drag to rotate.`}
    >
      <GlobeErrorBoundary fallback={fallback}>
        <Suspense fallback={fallback}>
          <Canvas
            camera={{ position: [0, 0, 3.08], fov: 42 }}
            dpr={[1, 2]}
            frameloop={reducedMotion ? 'demand' : 'always'}
            gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
            onCreated={({ gl }) => {
              gl.setClearColor(0x000000, 0);
            }}
          >
            <GlobeScene location={location} reducedMotion={reducedMotion} />
          </Canvas>
        </Suspense>
      </GlobeErrorBoundary>
    </div>
  );
}
