"use client";

// Choix, recadrage et compression de la photo dans le navigateur.
// Résultat : image carrée de 800 px maximum, en WebP (JPEG si le navigateur ne sait pas faire du WebP),
// envoyée ensuite au serveur. Contient aussi la fonction d'envoi réutilisée pour le CV PDF.

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { MAX_PHOTO_BYTES, isOwnStorageUrl } from "@/lib/schemas";

const VIEW = 256; // taille de la zone de recadrage (px)
const MAX_SOURCE_BYTES = 15 * 1024 * 1024; // photo d'origine : 15 Mo maximum
const MAX_ZOOM = 3;
const OUTPUT_ATTEMPTS = [
  { size: 800, quality: 0.82 },
  { size: 640, quality: 0.72 },
  { size: 480, quality: 0.62 },
];
const AVATAR_GRADIENT =
  "linear-gradient(135deg, var(--brand), color-mix(in srgb, var(--brand) 55%, var(--accent)))";

/* ------------------------------------------------------------------ */
/* Envoi d'un fichier au serveur                                      */
/* ------------------------------------------------------------------ */

export async function uploadFile(kind: "photo" | "pdf", file: File): Promise<string> {
  const form = new FormData();
  form.append("kind", kind);
  form.append("file", file);

  let response: Response;
  try {
    response = await fetch("/api/upload", { method: "POST", body: form });
  } catch {
    throw new Error("Pas de connexion : vérifie ton réseau et réessaie.");
  }

  const body = (await response.json().catch(() => null)) as { url?: string; error?: string } | null;
  if (!response.ok || !body?.url) {
    throw new Error(body?.error ?? "L'envoi a échoué. Réessaie dans un instant.");
  }
  return body.url;
}

/* ------------------------------------------------------------------ */
/* Calculs de recadrage                                               */
/* ------------------------------------------------------------------ */

type Loaded = { url: string; image: HTMLImageElement; width: number; height: number };
type Crop = { zoom: number; x: number; y: number };

/** Échelle pour que le plus petit côté de l'image remplisse exactement la zone. */
function baseScale(width: number, height: number): number {
  return VIEW / Math.min(width, height);
}

/** L'image doit toujours couvrir la zone : décalage entre (VIEW - taille affichée) et 0. */
function clampOffset(value: number, displayed: number): number {
  return Math.min(0, Math.max(VIEW - displayed, value));
}

function centeredCrop(width: number, height: number): Crop {
  const scale = baseScale(width, height);
  return { zoom: 1, x: (VIEW - width * scale) / 2, y: (VIEW - height * scale) / 2 };
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/** Découpe la zone choisie et la compresse ; réessaie en plus petit si c'est encore trop lourd. */
async function exportCrop(loaded: Loaded, crop: Crop): Promise<Blob> {
  const scale = baseScale(loaded.width, loaded.height) * crop.zoom;
  const sourceSide = VIEW / scale;
  const sx = Math.max(0, Math.min(loaded.width - sourceSide, -crop.x / scale));
  const sy = Math.max(0, Math.min(loaded.height - sourceSide, -crop.y / scale));

  for (const attempt of OUTPUT_ATTEMPTS) {
    // On ne dépasse jamais la définition de la photo d'origine (pas d'agrandissement inutile).
    const size = Math.max(64, Math.min(attempt.size, Math.round(sourceSide)));
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;

    const context = canvas.getContext("2d");
    if (!context) throw new Error("Ton navigateur ne permet pas de préparer la photo.");

    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, size, size);
    context.drawImage(loaded.image, sx, sy, sourceSide, sourceSide, 0, 0, size, size);

    let blob = await canvasToBlob(canvas, "image/webp", attempt.quality);
    if (!blob || blob.type !== "image/webp") {
      blob = await canvasToBlob(canvas, "image/jpeg", attempt.quality);
    }
    if (blob && blob.size <= MAX_PHOTO_BYTES) return blob;
  }
  throw new Error("La photo reste trop lourde. Essaie avec une autre image.");
}

/* ------------------------------------------------------------------ */
/* Composant                                                          */
/* ------------------------------------------------------------------ */

type PhotoCropperProps = {
  value: string | null;
  onChange: (url: string | null) => void;
  initials: string;
  error?: string;
};

export function PhotoCropper({ value, onChange, initials, error }: PhotoCropperProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);

  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [crop, setCrop] = useState<Crop>({ zoom: 1, x: 0, y: 0 });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const displayScale = loaded ? baseScale(loaded.width, loaded.height) * crop.zoom : 1;
  const currentPhoto = value && isOwnStorageUrl(value) ? value : null;

  // La fenêtre de recadrage s'ouvre quand une image est chargée, et se ferme quand elle est retirée.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (loaded && !dialog.open) dialog.showModal();
    if (!loaded && dialog.open) dialog.close();
  }, [loaded]);

  function closeCropper() {
    if (loaded) URL.revokeObjectURL(loaded.url);
    setLoaded(null);
  }

  function handleDialogClose() {
    // Touche Échap : la fenêtre s'est fermée toute seule.
    if (loaded) closeCropper();
  }

  function handleChoose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setMessage(null);
    if (!file.type.startsWith("image/")) {
      setMessage("Choisis une image (JPEG, PNG ou WebP).");
      return;
    }
    if (file.size > MAX_SOURCE_BYTES) {
      setMessage("Cette photo est trop lourde (15 Mo maximum).");
      return;
    }

    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      setCrop(centeredCrop(image.naturalWidth, image.naturalHeight));
      setLoaded({ url, image, width: image.naturalWidth, height: image.naturalHeight });
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      setMessage("Impossible de lire cette image. Essaie un autre fichier (JPEG, PNG ou WebP).");
    };
    image.src = url;
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (!loaded) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: crop.x,
      originY: crop.y,
    };
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || !loaded || drag.pointerId !== event.pointerId) return;
    const nextX = drag.originX + event.clientX - drag.startX;
    const nextY = drag.originY + event.clientY - drag.startY;
    setCrop((current) => ({
      ...current,
      x: clampOffset(nextX, loaded.width * displayScale),
      y: clampOffset(nextY, loaded.height * displayScale),
    }));
  }

  function handlePointerEnd(event: PointerEvent<HTMLDivElement>) {
    if (dragRef.current?.pointerId === event.pointerId) dragRef.current = null;
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!loaded) return;
    const step = 12;
    let dx = 0;
    let dy = 0;
    if (event.key === "ArrowLeft") dx = -step;
    if (event.key === "ArrowRight") dx = step;
    if (event.key === "ArrowUp") dy = -step;
    if (event.key === "ArrowDown") dy = step;
    if (dx === 0 && dy === 0) return;
    event.preventDefault();
    setCrop((current) => ({
      ...current,
      x: clampOffset(current.x + dx, loaded.width * displayScale),
      y: clampOffset(current.y + dy, loaded.height * displayScale),
    }));
  }

  function handleZoom(nextZoom: number) {
    if (!loaded) return;
    const base = baseScale(loaded.width, loaded.height);
    setCrop((current) => {
      const oldScale = base * current.zoom;
      const newScale = base * nextZoom;
      // On garde le même point de l'image au centre de la zone.
      const centerX = (VIEW / 2 - current.x) / oldScale;
      const centerY = (VIEW / 2 - current.y) / oldScale;
      return {
        zoom: nextZoom,
        x: clampOffset(VIEW / 2 - centerX * newScale, loaded.width * newScale),
        y: clampOffset(VIEW / 2 - centerY * newScale, loaded.height * newScale),
      };
    });
  }

  async function handleConfirm() {
    if (!loaded || busy) return;
    setBusy(true);
    setMessage(null);
    try {
      const blob = await exportCrop(loaded, crop);
      const extension = blob.type === "image/jpeg" ? "jpg" : "webp";
      const file = new File([blob], `photo.${extension}`, { type: blob.type });
      const url = await uploadFile("photo", file);
      onChange(url);
      closeCropper();
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : "L'envoi de la photo a échoué.");
    } finally {
      setBusy(false);
    }
  }

  const shownMessage = error ?? message;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-5">
        <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-full border-4 border-surface shadow-soft">
          {currentPhoto ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={currentPhoto} alt="Ta photo actuelle" className="h-full w-full object-cover" />
          ) : (
            <div
              role="img"
              aria-label="Tes initiales, affichées tant que tu n'as pas de photo"
              className="grid h-full w-full place-items-center font-display text-3xl font-semibold text-on-brand"
              style={{ backgroundImage: AVATAR_GRADIENT }}
            >
              {initials}
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className="field-label">
            Ta photo
            <span className="ml-2 text-sm font-normal text-muted">facultatif</span>
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-ghost" onClick={() => inputRef.current?.click()}>
              {currentPhoto ? "Changer de photo" : "Ajouter une photo"}
            </button>
            {currentPhoto && (
              <button type="button" className="btn btn-ghost" onClick={() => onChange(null)}>
                Retirer
              </button>
            )}
          </div>
          <p className="field-hint">
            Une photo de face, bien éclairée, inspire confiance. Sans photo, tes initiales s&apos;affichent.
          </p>
          {shownMessage && (
            <p role="alert" className="field-error">
              {shownMessage}
            </p>
          )}
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        tabIndex={-1}
        aria-label="Choisir une photo"
        onChange={handleChoose}
      />

      <dialog
        ref={dialogRef}
        onClose={handleDialogClose}
        aria-labelledby="crop-title"
        className="m-auto w-[calc(100%-1.5rem)] max-w-sm rounded-[2rem] bg-surface p-6 text-ink shadow-soft backdrop:bg-black/60"
      >
        <h3 id="crop-title" className="font-display text-2xl">
          Recadre ta photo
        </h3>
        <p className="mt-1 text-sm text-muted">Glisse l&apos;image pour la placer, puis ajuste le zoom.</p>

        <div className="mt-5 grid justify-center">
          <div
            role="group"
            tabIndex={0}
            aria-label="Zone de recadrage. Utilise les flèches du clavier pour déplacer l'image."
            className="relative cursor-grab touch-none overflow-hidden rounded-full bg-paper-2 active:cursor-grabbing"
            style={{ width: VIEW, height: VIEW }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            onKeyDown={handleKeyDown}
          >
            {loaded && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={loaded.url}
                alt=""
                draggable={false}
                className="pointer-events-none absolute left-0 top-0 max-w-none select-none"
                style={{
                  width: loaded.width * displayScale,
                  height: loaded.height * displayScale,
                  transform: `translate(${crop.x}px, ${crop.y}px)`,
                }}
              />
            )}
          </div>
        </div>

        <label htmlFor="crop-zoom" className="mt-5 block text-sm font-semibold">
          Zoom
        </label>
        <input
          id="crop-zoom"
          type="range"
          min={1}
          max={MAX_ZOOM}
          step={0.01}
          value={crop.zoom}
          onChange={(event) => handleZoom(Number(event.target.value))}
          className="mt-2 w-full accent-brand"
        />

        {message && (
          <p role="alert" className="field-error">
            {message}
          </p>
        )}

        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button type="button" className="btn btn-ghost" onClick={closeCropper} disabled={busy}>
            Annuler
          </button>
          <button type="button" className="btn btn-primary" onClick={handleConfirm} disabled={busy}>
            {busy ? "Envoi en cours…" : "Utiliser cette photo"}
          </button>
        </div>
      </dialog>
    </div>
  );
}