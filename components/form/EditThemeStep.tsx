"use client";

// Dernière étape du mode modification : choix du thème. L'adresse est affichée mais ne peut pas changer.

import { THEMES, THEME_LABELS, type Theme } from "@/lib/schemas";

type EditThemeStepProps = {
  theme: Theme;
  onThemeChange: (theme: Theme) => void;
  slug: string;
  host: string;
};

export function EditThemeStep({ theme, onThemeChange, slug, host }: EditThemeStepProps) {
  return (
    <div className="grid gap-8">
      <header>
        <h2 className="text-3xl sm:text-4xl">Le style de ta page</h2>
        <p className="mt-3 max-w-xl text-muted">
          Change l&apos;ambiance de ta page quand tu veux. Ton adresse, elle, ne change pas : les liens déjà partagés
          continuent de fonctionner.
        </p>
      </header>

      <div role="group" aria-labelledby="theme-label">
        <p id="theme-label" className="field-label">
          Thème
        </p>
        <ul className="grid gap-4 sm:grid-cols-2">
          {THEMES.map((option) => {
            const selected = option === theme;
            return (
              <li key={option}>
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onThemeChange(option)}
                  className={`w-full rounded-3xl border-2 p-1 text-left transition ${
                    selected ? "border-brand" : "border-line"
                  }`}
                >
                  <span
                    data-theme={option === "sombre" ? "dark" : "light"}
                    className="block rounded-[1.25rem] p-4"
                  >
                    <span className="block font-display text-xl">{THEME_LABELS[option]}</span>
                    <span className="mt-3 flex flex-wrap gap-2">
                      <span className="chip">Compétence</span>
                      <span className="chip chip-accent">Stage</span>
                    </span>
                    <span className="mt-3 block text-sm font-semibold text-brand">
                      {selected ? "✓ Choisi" : "Choisir ce thème"}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div>
        <label htmlFor="edit-address" className="field-label">
          L&apos;adresse de ta page
        </label>
        <input
          id="edit-address"
          readOnly
          value={`${host}/${slug}`}
          className="field"
          aria-describedby="edit-address-hint"
          onFocus={(event) => event.currentTarget.select()}
        />
        <p id="edit-address-hint" className="field-hint">
          Elle ne peut pas être modifiée.
        </p>
      </div>
    </div>
  );
}