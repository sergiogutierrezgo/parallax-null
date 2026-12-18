// Lightformer-only environment (no HDR download): key, cool rim ring and a faint accent floor strip (§5).
import { Environment as DreiEnvironment, Lightformer } from "@react-three/drei";

export function Environment() {
  return (
    <DreiEnvironment resolution={256} frames={1}>
      <Lightformer form="rect" intensity={4} color="#ffffff" position={[-5, 4, 3]} rotation={[0, Math.PI / 4, 0]} scale={[6, 4, 1]} />
      <Lightformer form="ring" intensity={2} color="#7FA8FF" position={[0, 0, -6]} scale={7} />
      <Lightformer form="rect" intensity={0.6} color="#D4FF3A" position={[0, -4, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[10, 1.5, 1]} />
      <Lightformer form="rect" intensity={0.9} color="#9FB4E8" position={[0, 0, 8]} rotation={[0, Math.PI, 0]} scale={[16, 12, 1]} />
      {/* edge strips: give the glass visible rims and highlights where nothing bright is behind it */}
      <Lightformer form="rect" intensity={3} color="#ffffff" position={[0, 5, 4]} rotation={[Math.PI / 2, 0, 0]} scale={[10, 1.2, 1]} />
      <Lightformer form="rect" intensity={2.5} color="#BFD2FF" position={[5, 0, 3]} rotation={[0, -Math.PI / 2, 0]} scale={[8, 1.2, 1]} />
      <Lightformer form="rect" intensity={2} color="#ffffff" position={[-5, -2, 2]} rotation={[0, Math.PI / 2, 0]} scale={[8, 1, 1]} />
    </DreiEnvironment>
  );
}
