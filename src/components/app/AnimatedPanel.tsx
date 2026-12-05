import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";

export function AnimatedPanel({ children, panelKey }: { children: ReactNode; panelKey: string }) {
  const reduced = useReducedMotion();
  const content = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | "auto">("auto");
  useEffect(() => {
    const node = content.current;
    if (!node) return;
    const observer = new ResizeObserver(() => setHeight(node.getBoundingClientRect().height));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return (
    <motion.div
      className="min-w-0 overflow-hidden"
      animate={{ height }}
      transition={{ duration: reduced ? 0 : 0.22 }}
    >
      <div ref={content}>
        <motion.div
          key={panelKey}
          initial={{ opacity: reduced ? 1 : 0, y: reduced ? 0 : 5 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduced ? 0 : 0.18 }}
        >
          {children}
        </motion.div>
      </div>
    </motion.div>
  );
}
