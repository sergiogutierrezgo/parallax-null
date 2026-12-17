// Lightformer-only environment (no HDR download): key, cool rim ring and a faint accent floor strip (§5).
import { Environment as DreiEnvironment, Lightformer } from "@react-three/drei";

export function Environment() {
  return (
    <DreiEnvironment resolution={256} frames={1}>
      <Lightformer form="rect" intensity={4} color="#ffffff" position={[-5, 4, 3]} rotation={[0, Math.PI / 4, 0]} scale={[6, 4, 1]} />
      <Lightformer form="ring" intensity={2} color="#7FA8FF" position={[0, 0, -6]} scale={7} />
      <Lightformer form="rect" intensity={0.6} color="#D4FF3A" position={[0, -4, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[10, 1.5, 1]} />
    </DreiEnvironment>
  );
}
