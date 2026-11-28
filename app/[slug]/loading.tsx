// Squelette affiché pendant le chargement d'une page publique.
export default function Loading() {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">Chargement de la page…</span>
      <div className="container-page grid gap-10 py-16 sm:py-24" aria-hidden="true">
        <div className="flex flex-wrap items-center gap-8">
          <div className="skeleton h-40 w-40 shrink-0 rounded-full sm:h-52 sm:w-52" />
          <div className="grid min-w-[12rem] flex-1 gap-4">
            <div className="skeleton h-14 w-3/4" />
            <div className="skeleton h-6 w-1/2" />
            <div className="skeleton h-6 w-2/3" />
          </div>
        </div>
        <div className="skeleton h-32 w-full" />
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="skeleton h-40 w-full" />
          <div className="skeleton h-40 w-full" />
        </div>
      </div>
    </div>
  );
}