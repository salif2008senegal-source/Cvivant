"use client";

// Champs réutilisables du formulaire (texte, zone de texte, choix à cocher, période).

import { useState, type KeyboardEvent, type ReactNode } from "react";
import type { Period } from "@/lib/schemas";

function describedBy(id: string, hint?: string, error?: string): string | undefined {
  if (error) return `${id}-error`;
  if (hint) return `${id}-hint`;
  return undefined;
}

/* ------------------------------------------------------------------ */
/* Enveloppe : libellé, aide, erreur                                  */
/* ------------------------------------------------------------------ */

type BaseFieldProps = {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  optional?: boolean;
};

export function FieldShell({
  id,
  label,
  hint,
  error,
  optional,
  children,
}: BaseFieldProps & { children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="field-label">
        {label}
        {optional && <span className="ml-2 text-sm font-normal text-muted">facultatif</span>}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="field-error">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="field-hint">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Texte sur une ligne                                                */
/* ------------------------------------------------------------------ */

type TextFieldProps = BaseFieldProps & {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  maxLength?: number;
  type?: "text" | "email" | "tel" | "url" | "month";
  autoComplete?: string;
  inputMode?: "text" | "numeric" | "tel" | "email" | "url";
  disabled?: boolean;
};

export function TextField({
  id,
  label,
  hint,
  error,
  optional,
  value,
  onChange,
  placeholder,
  maxLength,
  type = "text",
  autoComplete,
  inputMode,
  disabled,
}: TextFieldProps) {
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} optional={optional}>
      <input
        id={id}
        type={type}
        className="field disabled:cursor-not-allowed disabled:opacity-50"
        value={value}
        placeholder={placeholder}
        maxLength={maxLength}
        autoComplete={autoComplete}
        inputMode={inputMode}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        onChange={(event) => onChange(event.target.value)}
      />
    </FieldShell>
  );
}

/* ------------------------------------------------------------------ */
/* Texte sur plusieurs lignes                                         */
/* ------------------------------------------------------------------ */

type TextAreaFieldProps = BaseFieldProps & {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  maxLength?: number;
  rows?: number;
};

export function TextAreaField({
  id,
  label,
  hint,
  error,
  optional,
  value,
  onChange,
  placeholder,
  maxLength,
  rows = 4,
}: TextAreaFieldProps) {
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} optional={optional}>
      <textarea
        id={id}
        className="field"
        value={value}
        placeholder={placeholder}
        maxLength={maxLength}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        onChange={(event) => onChange(event.target.value)}
      />
      {maxLength !== undefined && (
        <p className="mt-1 text-right text-xs text-muted" aria-hidden="true">
          {value.length}/{maxLength}
        </p>
      )}
    </FieldShell>
  );
}

/* ------------------------------------------------------------------ */
/* Choix à cocher + ajout libre (compétences, outils, centres d'intérêt...) */
/* ------------------------------------------------------------------ */

type ChipPickerProps = BaseFieldProps & {
  suggestions: string[];
  values: string[];
  onChange: (values: string[]) => void;
  max: number;
  /** Autorise l'ajout d'éléments personnels (vrai par défaut). */
  allowCustom?: boolean;
  customPlaceholder?: string;
};

function sameWord(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

export function ChipPicker({
  id,
  label,
  hint,
  error,
  optional,
  suggestions,
  values,
  onChange,
  max,
  allowCustom = true,
  customPlaceholder = "Ajouter le tien",
}: ChipPickerProps) {
  const [draft, setDraft] = useState("");
  const atMax = values.length >= max;

  const isSelected = (word: string) => values.some((value) => sameWord(value, word));
  const customValues = values.filter(
    (value) => !suggestions.some((suggestion) => sameWord(suggestion, value)),
  );

  function toggle(word: string) {
    if (isSelected(word)) {
      onChange(values.filter((value) => !sameWord(value, word)));
    } else if (!atMax) {
      onChange([...values, word]);
    }
  }

  function commitDraft() {
    const word = draft.trim();
    setDraft("");
    if (word === "" || isSelected(word) || atMax) return;
    onChange([...values, word]);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      commitDraft();
    }
  }

  return (
    <div role="group" aria-labelledby={`${id}-label`}>
      <p id={`${id}-label`} className="field-label">
        {label}
        {optional && <span className="ml-2 text-sm font-normal text-muted">facultatif</span>}
        <span className="ml-2 text-sm font-normal text-muted">
          {values.length}/{max}
        </span>
      </p>

      {suggestions.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {suggestions.map((suggestion) => {
            const selected = isSelected(suggestion);
            return (
              <li key={suggestion}>
                <button
                  type="button"
                  className="chip disabled:cursor-not-allowed disabled:opacity-50"
                  aria-pressed={selected}
                  disabled={!selected && atMax}
                  onClick={() => toggle(suggestion)}
                >
                  {suggestion}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {customValues.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2" aria-label="Tes ajouts">
          {customValues.map((value) => (
            <li key={value}>
              <button
                type="button"
                className="chip"
                aria-pressed="true"
                aria-label={`Retirer ${value}`}
                onClick={() => toggle(value)}
              >
                {value}
                <span aria-hidden="true">×</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {allowCustom && (
        <div className="mt-3 flex gap-2">
          <input
            id={`${id}-input`}
            type="text"
            className="field disabled:cursor-not-allowed disabled:opacity-50"
            value={draft}
            maxLength={50}
            placeholder={customPlaceholder}
            aria-label={`${label} : ajouter`}
            disabled={atMax}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={handleKeyDown}
          />
          <button
            type="button"
            className="btn btn-ghost shrink-0"
            onClick={commitDraft}
            disabled={draft.trim() === "" || atMax}
          >
            Ajouter
          </button>
        </div>
      )}

      {error ? (
        <p role="alert" className="field-error">
          {error}
        </p>
      ) : hint ? (
        <p className="field-hint">{hint}</p>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Période : début, fin, « en cours »                                 */
/* ------------------------------------------------------------------ */

type PeriodFieldProps = {
  id: string;
  value: Period;
  onChange: (value: Period) => void;
  /** « month » pour les expériences (AAAA-MM), « year » pour la formation (AAAA). */
  precision: "month" | "year";
  ongoingLabel: string;
  errors?: { start?: string; end?: string };
};

export function PeriodField({ id, value, onChange, precision, ongoingLabel, errors }: PeriodFieldProps) {
  const isMonth = precision === "month";

  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          id={`${id}-start`}
          label="Début"
          type={isMonth ? "month" : "text"}
          inputMode={isMonth ? undefined : "numeric"}
          maxLength={isMonth ? undefined : 4}
          placeholder={isMonth ? "AAAA-MM" : "2022"}
          value={value.start}
          onChange={(start) => onChange({ ...value, start })}
          error={errors?.start}
        />
        <TextField
          id={`${id}-end`}
          label="Fin"
          type={isMonth ? "month" : "text"}
          inputMode={isMonth ? undefined : "numeric"}
          maxLength={isMonth ? undefined : 4}
          placeholder={isMonth ? "AAAA-MM" : "2025"}
          value={value.ongoing ? "" : value.end}
          disabled={value.ongoing}
          onChange={(end) => onChange({ ...value, end })}
          error={errors?.end}
        />
      </div>
      <label className="mt-3 flex cursor-pointer items-center gap-3 text-[0.95rem]">
        <input
          type="checkbox"
          className="h-5 w-5 accent-brand"
          checked={value.ongoing}
          onChange={(event) =>
            onChange({
              ...value,
              ongoing: event.target.checked,
              end: event.target.checked ? "" : value.end,
            })
          }
        />
        {ongoingLabel}
      </label>
    </div>
  );
}