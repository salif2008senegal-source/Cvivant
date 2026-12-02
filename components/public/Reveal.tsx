"use client";

// Apparition douce au scroll. Seul composant client de la page publique.
// Le style (.reveal) est dans globals.css et respecte prefers-reduced-motion.

import {
  useCallback,
  useEffect,
  useRef,
  type CSSProperties,
  type ElementType,
  type ReactNode,
} from "react";

type RevealProps = {
  children: ReactNode;
  className?: string;
  /** Délai en millisecondes avant l'apparition (effet d'escalier). */
  delay?: number;
  /** Balise HTML à utiliser (li dans une liste, par exemple). */
  as?: "div" | "li" | "section" | "p";
};

export function Reveal({ children, className = "", delay = 0, as = "div" }: RevealProps) {
  const nodeRef = useRef<HTMLElement | null>(null);

  // Référence par fonction : elle convient à toutes les balises possibles (div, li, section, p).
  const setNode = useCallback((node: HTMLElement | null) => {
    nodeRef.current = node;
  }, []);

  useEffect(() => {
    const node = nodeRef.current;
    if (!node) return undefined;

    // Navigateur très ancien : on affiche directement.
    if (typeof IntersectionObserver === "undefined") {
      node.dataset.visible = "true";
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          node.dataset.visible = "true";
          observer.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const Tag: ElementType = as;
  const style = { "--reveal-delay": `${delay}ms` } as CSSProperties;

  return (
    <Tag ref={setNode} className={`reveal ${className}`.trim()} style={style}>
      {children}
    </Tag>
  );
}