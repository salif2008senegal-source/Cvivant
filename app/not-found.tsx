import Link from "next/link";

// Page 404 de tout le site, aussi utilisée quand une adresse /prenom-nom n'existe pas.
export default function NotFound() {
  return (
    <main className="halo grid min-h-screen place-items-center px-5 py-16">
      <div className="mx-auto max-w-xl text-center">
        <p aria-hidden="true" className="font-display text-8xl font-semibold text-brand sm:text-9xl">
          404
        </p>
        <h1 className="mt-4 text-4xl sm:text-5xl">
          Cette page n&apos;existe <span className="highlight">pas</span> (ou plus)
        </h1>
        <p className="mt-5 text-lg text-muted">
          Vérifie l&apos;adresse : une faute de frappe se glisse vite. La personne a peut-être aussi changé de lien.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/creer" className="btn btn-primary">
            Créer ma page
          </Link>
          <Link href="/" className="btn btn-ghost">
            Retour à l&apos;accueil
          </Link>
        </div>
      </div>
    </main>
  );
}