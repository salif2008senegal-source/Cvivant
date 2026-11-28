"use client";

// Écran « Ta page est prête » : aperçu réel, lien à partager, QR code, lien secret de modification.

import Link from "next/link";
import { useEffect, useState } from "react";
import { toDataURL } from "qrcode";

export type CreateResult = {
  slug: string;
  editToken: string;
  publicUrl: string;
  editUrl: string;
};

function CopyButton({ text, label, primary = false }: { text: string; label: string; primary?: boolean }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
    } catch {
      setState("failed");
    }
    window.setTimeout(() => setState("idle"), 2500);
  }

  return (
    <span className="inline-flex flex-col">
      <button type="button" className={primary ? "btn btn-primary" : "btn btn-ghost"} onClick={copy}>
        {state === "copied" ? "Copié ✓" : label}
      </button>
      <span role="status" className="sr-only">
        {state === "copied" ? "Lien copié" : state === "failed" ? "Copie impossible" : ""}
      </span>
      {state === "failed" && (
        <span className="mt-1 text-xs text-danger">Copie impossible : sélectionne le lien et copie-le.</span>
      )}
    </span>
  );
}

/** QR code généré dans le navigateur, téléchargeable en PNG. */
function QrBlock({ url, slug }: { url: string; slug: string }) {
  const [image, setImage] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    toDataURL(url, {
      width: 640,
      margin: 2,
      errorCorrectionLevel: "M",
      color: { dark: "#16241e", light: "#ffffff" },
    })
      .then((value) => {
        if (!cancelled) setImage(value);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [url]);

  return (
    <section className="card grid gap-5 sm:grid-cols-[auto_1fr] sm:items-center">
      <div className="mx-auto h-44 w-44 overflow-hidden rounded-2xl border border-line bg-white">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt={`QR code vers ta page : ${url}`} width={176} height={176} className="h-full w-full" />
        ) : failed ? (
          <p className="grid h-full place-items-center p-4 text-center text-sm text-muted">
            Le QR code n&apos;a pas pu être créé.
          </p>
        ) : (
          <div className="skeleton h-full w-full rounded-none" aria-hidden="true" />
        )}
      </div>
      <div>
        <h2 className="font-display text-2xl">Ton QR code</h2>
        <p className="mt-2 text-muted">
          Ajoute-le à ton CV PDF, sur une affiche ou une carte de visite : un recruteur le scanne et arrive sur ta
          page.
        </p>
        {image && (
          <a href={image} download={`cvivant-${slug}.png`} className="btn btn-primary mt-4">
            Télécharger le QR code
          </a>
        )}
      </div>
    </section>
  );
}

export function SuccessScreen({
  result,
  onCreateAnother,
}: {
  result: CreateResult;
  onCreateAnother: () => void;
}) {
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(`Découvre ma page : ${result.publicUrl}`)}`;

  return (
    <div className="mx-auto grid max-w-3xl gap-10 py-6">
      <header className="text-center">
        <p className="eyebrow">Bravo</p>
        <h1 className="mt-3 text-4xl sm:text-6xl">
          Ta page est <span className="highlight">prête</span>
        </h1>
        <p className="mt-4 text-muted">
          Elle est déjà en ligne. Partage le lien sur WhatsApp ou LinkedIn, ou ajoute-le à ton CV PDF.
        </p>
      </header>

      <section aria-label="Aperçu de ta page">
        <div className="mx-auto h-[32rem] w-full max-w-sm overflow-hidden rounded-[2rem] border border-line bg-surface shadow-soft">
          <iframe src={`/${result.slug}`} title="Aperçu de ta page" loading="lazy" className="h-full w-full" />
        </div>
      </section>

      <section className="card grid gap-4">
        <h2 className="font-display text-2xl">Le lien à partager</h2>
        <input
          readOnly
          value={result.publicUrl}
          aria-label="Lien de ta page"
          className="field"
          onFocus={(event) => event.currentTarget.select()}
        />
        <div className="flex flex-wrap gap-3">
          <CopyButton text={result.publicUrl} label="Copier le lien" primary />
          <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
            Partager sur WhatsApp
          </a>
          <a href={`/${result.slug}`} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
            Voir ma page
          </a>
        </div>
      </section>

      <QrBlock url={result.publicUrl} slug={result.slug} />

      <section className="card grid gap-4 border-2 border-accent">
        <h2 className="font-display text-2xl">Ton lien secret de modification</h2>
        <p>
          Ce lien te permet de modifier ta page quand tu veux, sans compte ni mot de passe.{" "}
          <strong>Il n&apos;apparaît qu&apos;ici</strong> : copie-le maintenant et garde-le au chaud (dans tes notes, ou
          envoie-le-toi par email).
        </p>
        <ul className="grid gap-1 text-[0.95rem] text-muted">
          <li>Si tu le perds, personne ne pourra le retrouver pour toi.</li>
          <li>Ne le partage pas : celui qui l&apos;a peut modifier ta page.</li>
        </ul>
        <input
          readOnly
          value={result.editUrl}
          aria-label="Lien secret de modification"
          className="field"
          onFocus={(event) => event.currentTarget.select()}
        />
        <div className="flex flex-wrap gap-3">
          <CopyButton text={result.editUrl} label="Copier le lien secret" />
          <Link href={`/modifier/${result.editToken}`} className="btn btn-ghost">
            Modifier ma page maintenant
          </Link>
        </div>
      </section>

      <p className="text-center">
        <button type="button" className="btn btn-ghost" onClick={onCreateAnother}>
          Créer une autre page
        </button>
      </p>
    </div>
  );
}