"use client";

// Page affichée quand une erreur inattendue survient (base de données injoignable, par exemple).

import Link from "next/link";
import { useEffect } from "react";

type ErrorPageProps = {
  error: Error & { digest?: string };
  // Selon la version de Next, la fonction pour réessayer porte l'un de ces deux noms.
  reset?: () => void;
  unstable_retry?: () => void;
};

export default function ErrorPage({ error, reset, unstable_retry }: ErrorPageProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const retry = unstable_retry ?? reset;

  return (
    <main className="halo grid min-h-screen place-items-center px-5 py-16">
      <div className="mx-auto max-w-xl text-center">
        <p className="eyebrow">Oups</p>
        <h1 className="mt-3 text-4xl sm:text-5xl">
          Quelque chose s&apos;est <span className="highlight">mal passé</span>
        </h1>
        <p className="mt-5 text-lg text-muted">
          Ce n&apos;est pas de ta faute. Réessaie dans un instant : si le problème continue, reviens un peu plus
          tard.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {retry && (
            <button type="button" className="btn btn-primary" onClick={() => retry()}>
              Réessayer
            </button>
          )}
          <Link href="/" className="btn btn-ghost">
            Retour à l&apos;accueil
          </Link>
        </div>
      </div>
    </main>
  );
}