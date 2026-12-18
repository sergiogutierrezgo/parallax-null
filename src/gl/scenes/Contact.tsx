// Contact scene: statement with a one-shot word reveal, accent email CTA with hover underline (hit proxy = mailto link), note and watermark.
import { useFrame } from "@react-three/fiber";
import { useRef, useState } from "react";
import type { Group, Mesh } from "three";
import { content } from "../../content";
import { state } from "../../core/store";
import { clamp01, easeHover } from "../ease";
import { GLText, type GLTextLayout, type Reveal } from "../GLText";
import { ANCHORS } from "../stops";
import { accentHdr, useTypeScale } from "../typeScale";
import { useHitProxy } from "../useHitProxy";

const STATEMENT: Reveal = { delay: 0, stagger: 85, rise: 0.3, duration: 0.9 };
const ENTER = 0.3;
const NOTE = [content.contact.emailNote];
const EMAIL = [content.contact.email];
const WATERMARK = [content.contact.watermark];
const same = (p: GLTextLayout | null, l: GLTextLayout): GLTextLayout => (p && p.width === l.width && p.height === l.height && p.fontSize === l.fontSize ? p : l);
const HOVER_S = 0.35;

export function Contact() {
  const { s, vw, vh } = useTypeScale();
  const c = content.contact;
  const [at, setAt] = useState<number | null>(null);
  const [email, setEmail] = useState<GLTextLayout | null>(null);
  const [mark, setMark] = useState<GLTextLayout | null>(null);
  const emailRef = useRef<Group>(null);
  const underline = useRef<Mesh>(null);
  const hover = useRef(0);
  useHitProxy("email", emailRef);

  useFrame((_, delta) => {
    // one-shot: never reset once the statement has been revealed
    if (at === null && state.sectionProgress.contact > ENTER) setAt(performance.now());
    const dt = Math.min(delta, 0.1);
    hover.current = clamp01(hover.current + (state.hover.email ? dt : -dt) / HOVER_S);
    const u = underline.current;
    if (u && email) {
      const e = Math.max(1e-4, easeHover(hover.current));
      u.scale.x = e;
      u.position.x = -email.width / 2 + (email.width * e) / 2;
    }
  });

  const yEmail = -0.2 * vh;
  return (
    <group position={ANCHORS.contact}>
      <group position={[0, 0.12 * vh, 0]}>
        <GLText step="display" lines={c.lines} align="center" maxWidth={0.86 * vw} reveal={STATEMENT} start={at} />
      </group>
      <group position={[0, yEmail, 0]}>
        <GLText groupRef={emailRef} step="title" lines={EMAIL} color="accent" align="center" onLayout={(l) => setEmail((p) => same(p, l))} />
        {email && (
          <mesh ref={underline} position={[0, -email.fontSize * 0.6, 0]}>
            <planeGeometry args={[email.width, 0.002 * vh]} />
            <meshBasicMaterial color={accentHdr} fog={false} depthWrite={false} toneMapped={false} />
          </mesh>
        )}
      </group>
      <group position={[0, yEmail - 0.9 * s - 0.25 * s, 0]}>
        <GLText step="meta" lines={NOTE} align="center" anchorY="top" />
      </group>
      <group position={[0, -vh / 2 + (mark ? mark.height * 0.15 : 0), 0]}>
        <GLText step="wordmark" lines={WATERMARK} fitWidth={vw} align="center" opacity={0.06} onLayout={(l) => setMark((p) => same(p, l))} />
      </group>
    </group>
  );
}
