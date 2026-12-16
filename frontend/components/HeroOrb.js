'use client';
import { Canvas, useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { Float, MeshDistortMaterial, Sphere, Torus } from '@react-three/drei';
import { MessageCircle } from 'lucide-react';

function Scene() {
  const orb = useRef();
  useFrame(({ pointer, clock }) => { if (orb.current) { orb.current.rotation.y = pointer.x * .22 + clock.getElapsedTime() * .08; orb.current.rotation.x = -pointer.y * .15; } });
  return <group ref={orb}><Float speed={1.15} rotationIntensity={.2} floatIntensity={.45}><Sphere args={[1.25, 64, 64]}><MeshDistortMaterial color="#8265fb" roughness={.18} metalness={.38} distort={.24} speed={1.4}/></Sphere></Float><Torus args={[1.63, .013, 10, 120]} rotation={[.7, .2, .3]}><meshBasicMaterial color="#7cbaff" transparent opacity={.36}/></Torus><Torus args={[1.86, .008, 8, 120]} rotation={[1.6, .8, -.25]}><meshBasicMaterial color="#cc9eff" transparent opacity={.34}/></Torus><mesh position={[-1.42,.9,.2]}><sphereGeometry args={[.07,20,20]}/><meshBasicMaterial color="#c8b5ff"/></mesh><mesh position={[1.4,-.9,.25]}><sphereGeometry args={[.045,20,20]}/><meshBasicMaterial color="#69e2e5"/></mesh><pointLight position={[2,2,3]} intensity={4} color="#9676ff"/><pointLight position={[-3,-2,2]} intensity={2} color="#28bfed"/></group>;
}
export default function HeroOrb({ reduced }) { return <div className="orb-canvas">{!reduced && <Canvas camera={{ position: [0, 0, 4.8], fov: 42 }} dpr={[1,1.5]}><ambientLight intensity={.65}/><Scene/></Canvas>}<div className="orb-inner"><MessageCircle size={51} strokeWidth={1.1}/><span>CHIT<br/>CHAT</span></div></div>; }
