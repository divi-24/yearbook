import { Canvas, useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import { useEffect, useRef, useState } from "react";
import type { Group } from "three";
type Card = {
  x: number;
  y: number;
  w: number;
  h: number;
  angle: number;
  color: string;
  z: number;
};
function Composition({
  cards,
  width,
  height,
}: {
  cards: Card[];
  width: number;
  height: number;
}) {
  const star = useRef<Group>(null);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  useFrame(({ clock, pointer }) => {
    if (star.current && !reduced) {
      star.current.rotation.y =
        pointer.x * 0.22 + Math.sin(clock.elapsedTime * 0.6) * 0.16;
      star.current.rotation.x = 0.14 + pointer.y * 0.13;
      star.current.position.y =
        height / 2 -
        (cards[2]?.y || 0) -
        (cards[2]?.h || 0) * 0.73 +
        Math.sin(clock.elapsedTime) * 2;
    }
  });
  const blue = cards[2];
  return (
    <>
      {cards.map((c, i) => (
        <RoundedBox
          key={i}
          args={[c.w, c.h, 15]}
          radius={25}
          smoothness={5}
          position={[
            c.x + c.w / 2 - width / 2,
            height / 2 - c.y - c.h / 2,
            c.z,
          ]}
          rotation={[0, 0, -c.angle]}
        >
          <meshStandardMaterial
            color={c.color}
            metalness={i === 3 ? 0.12 : 0.28}
            roughness={0.28}
          />
        </RoundedBox>
      ))}
      {blue && (
        <group
          ref={star}
          position={[
            blue.x + blue.w * 0.66 - width / 2,
            height / 2 - blue.y - blue.h * 0.73,
            75,
          ]}
          rotation={[0.14, -0.2, 0.15]}
        >
          {[0, Math.PI / 3, (Math.PI * 2) / 3].map((a) => (
            <RoundedBox
              key={a}
              args={[30, 150, 21]}
              radius={8}
              smoothness={4}
              rotation={[0, 0, a]}
            >
              <meshStandardMaterial
                color="#d8d8df"
                metalness={0.92}
                roughness={0.18}
              />
            </RoundedBox>
          ))}
        </group>
      )}
    </>
  );
}
export default function Scene() {
  const host = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState<{
    cards: Card[];
    width: number;
    height: number;
  } | null>(null);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  useEffect(() => {
    const art = host.current?.closest(".hero-art") as HTMLElement;
    if (!art) return;
    const update = () => {
      const elements = Array.from(
        art.querySelectorAll<HTMLElement>(".recap-card"),
      );
      const colors = ["#d9ff43", "#252525", "#1237ff", "#f7ecd6"];
      const depths = [10, 0, 30, 90];
      setLayout({
        width: art.clientWidth,
        height: art.clientHeight,
        cards: elements.map((el, i) => {
          const matrix = new DOMMatrix(getComputedStyle(el).transform);
          return {
            x: el.offsetLeft,
            y: el.offsetTop,
            w: el.offsetWidth,
            h: el.offsetHeight,
            angle: Math.atan2(matrix.b, matrix.a),
            color: colors[i],
            z: depths[i],
          };
        }),
      });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(art);
    return () => {
      observer.disconnect();
      art.classList.remove("webgl-ready");
    };
  }, []);
  return (
    <div ref={host} style={{ width: "100%", height: "100%" }}>
      {layout && (
        <Canvas
          orthographic
          dpr={[1, 1.5]}
          frameloop={reduced ? "demand" : "always"}
          camera={{ position: [0, 0, 1000], zoom: 1, near: 0.1, far: 2000 }}
          gl={{ alpha: true, antialias: true }}
          onCreated={() =>
            host.current?.closest(".hero-art")?.classList.add("webgl-ready")
          }
        >
          <ambientLight intensity={2} />
          <directionalLight position={[-300, 400, 700]} intensity={3.5} />
          <directionalLight position={[400, -200, 300]} intensity={1} />
          <Composition {...layout} />
        </Canvas>
      )}
    </div>
  );
}
