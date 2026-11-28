"use client";

// Compte une vue par page et par session de navigation, sans toucher au cache de la page.
// Ne s'affiche pas : il envoie seulement une petite requête au chargement.

import { useEffect } from "react";

export function ViewCounter({ slug }: { slug: string }) {
  useEffect(() => {
    // Pas de comptage dans l'aperçu intégré (écran « Ta page est prête »).
    if (window.self !== window.top) return;

    const key = `cvivant:viewed:${slug}`;
    try {
      if (window.sessionStorage.getItem(key)) return;
      window.sessionStorage.setItem(key, "1");
    } catch {
      // Stockage bloqué : on compte quand même, le serveur limite les répétitions.
    }

    void fetch("/api/view", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug }),
      keepalive: true,
    }).catch(() => {
      // Une vue non comptée n'est pas grave : on ignore l'erreur.
    });
  }, [slug]);

  return null;
}