import { ImageResponse } from "next/og";
import { getPublicProfile } from "@/lib/profiles";
import type { PublicProfile, Theme } from "@/lib/schemas";

// Image de partage (WhatsApp, LinkedIn...) : nom, titre, ce que la personne cherche, photo.
export const alt = "Page personnelle CVivant";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
// Regénérée au plus une fois par heure (économise les crédits Netlify).
export const revalidate = 3600;

type ImageProps = {
  params: Promise<{ slug: string }>;
};

type Palette = {
  paper: string;
  surface: string;
  ink: string;
  muted: string;
  brand: string;
  onBrand: string;
  brandSoft: string;
  accentInk: string;
  accentSoft: string;
  mark: string;
};

// Mêmes couleurs que le site (les variables CSS ne sont pas disponibles dans ce moteur d'image).
const PALETTES: Record<Theme, Palette> = {
  clair: {
    paper: "#fbf7f0",
    surface: "#ffffff",
    ink: "#16241e",
    muted: "#55655d",
    brand: "#0c6e55",
    onBrand: "#ffffff",
    brandSoft: "#dcefe6",
    accentInk: "#a8431a",
    accentSoft: "#fbe3d3",
    mark: "rgba(217, 98, 43, 0.38)",
  },
  sombre: {
    paper: "#0d1411",
    surface: "#17231d",
    ink: "#f1ece2",
    muted: "#a5b4ab",
    brand: "#5fd6a9",
    onBrand: "#06231a",
    brandSoft: "#173a2d",
    accentInk: "#f4b87f",
    accentSoft: "#3a2615",
    mark: "rgba(240, 161, 94, 0.38)",
  },
};

type CardData = {
  theme: Theme;
  firstName: string;
  lastName: string;
  headline: string;
  goals: string[];
  initials: string;
  host: string;
  path: string;
  photoUrl: string | null;
};

const CACHE_HEADERS = {
  "Content-Type": "image/png",
  "Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
};

function clip(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

function siteHost(): string {
  try {
    return new URL(process.env.NEXT_PUBLIC_SITE_URL || "").host || "cvivant";
  } catch {
    return "cvivant";
  }
}

function toCard(profile: PublicProfile | null): CardData {
  const host = siteHost();

  if (!profile) {
    return {
      theme: "clair",
      firstName: "CVivant",
      lastName: "",
      headline: "Ta page web qui complète ton CV",
      goals: [],
      initials: "CV",
      host,
      path: "",
      photoUrl: null,
    };
  }

  const { person, goal } = profile.data;
  const initials =
    `${Array.from(person.firstName.trim())[0] ?? ""}${Array.from(person.lastName.trim())[0] ?? ""}`.toUpperCase();

  return {
    theme: profile.theme,
    firstName: clip(person.firstName, 30),
    lastName: clip(person.lastName, 30),
    headline: clip(person.headline, 90),
    goals: goal.types.slice(0, 3),
    initials: initials || "CV",
    host,
    path: profile.slug,
    photoUrl: person.photoUrl,
  };
}

/** Télécharge la photo (taille et durée limitées) et la transforme en adresse « data: ». */
async function loadPhoto(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(4000) });
    if (!response.ok) return null;
    const type = response.headers.get("content-type") ?? "";
    if (!type.startsWith("image/")) return null;
    const bytes = await response.arrayBuffer();
    if (bytes.byteLength > 2 * 1024 * 1024) return null;
    return `data:${type};base64,${Buffer.from(bytes).toString("base64")}`;
  } catch {
    return null;
  }
}

function renderCard(card: CardData, photo: string | null): ImageResponse {
  const p = PALETTES[card.theme];
  const fullLength = card.firstName.length + card.lastName.length;
  const nameSize = fullLength > 26 ? 64 : fullLength > 18 ? 76 : 88;
  const footer = card.path !== "" ? `${card.host}/${card.path}` : card.host;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          background: p.paper,
          color: p.ink,
        }}
      >
        {/* Décor */}
        <div
          style={{
            position: "absolute",
            top: -170,
            right: -130,
            width: 520,
            height: 520,
            borderRadius: 9999,
            background: p.brandSoft,
            display: "flex",
          }}
        />
        <div
          style={{
            position: "absolute",
            bottom: -210,
            left: -150,
            width: 460,
            height: 460,
            borderRadius: 9999,
            background: p.accentSoft,
            display: "flex",
          }}
        />

        {/* Texte */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            flex: 1,
            padding: "64px 40px 64px 72px",
            position: "relative",
          }}
        >
          <div style={{ display: "flex", alignItems: "center" }}>
            <div
              style={{ display: "flex", width: 20, height: 20, borderRadius: 9999, background: p.brand }}
            />
            <div style={{ display: "flex", marginLeft: 14, fontSize: 32, fontWeight: 700 }}>CVivant</div>
          </div>

          <div style={{ display: "flex", flexDirection: "column" }}>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                fontSize: nameSize,
                lineHeight: 1.05,
                fontWeight: 700,
              }}
            >
              <div
                style={{
                  display: "flex",
                  paddingLeft: 6,
                  paddingRight: 6,
                  backgroundImage: `linear-gradient(transparent 62%, ${p.mark} 62%)`,
                }}
              >
                {card.firstName}
              </div>
              {card.lastName !== "" && (
                <div style={{ display: "flex", marginLeft: 20 }}>{card.lastName}</div>
              )}
            </div>

            <div style={{ display: "flex", marginTop: 22, fontSize: 36, color: p.accentInk }}>
              {card.headline}
            </div>

            {card.goals.length > 0 && (
              <div style={{ display: "flex", marginTop: 30 }}>
                {card.goals.map((goal) => (
                  <div
                    key={goal}
                    style={{
                      display: "flex",
                      marginRight: 12,
                      padding: "8px 22px",
                      borderRadius: 9999,
                      background: p.accentSoft,
                      color: p.accentInk,
                      fontSize: 26,
                    }}
                  >
                    {goal}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div style={{ display: "flex", fontSize: 28, color: p.muted }}>{footer}</div>
        </div>

        {/* Photo ou initiales */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 420,
            paddingRight: 72,
            position: "relative",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 300,
              height: 300,
              borderRadius: 9999,
              overflow: "hidden",
              border: `10px solid ${p.surface}`,
              background: p.brand,
            }}
          >
            {photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={photo}
                alt=""
                width={280}
                height={280}
                style={{ width: 280, height: 280, objectFit: "cover" }}
              />
            ) : (
              <div style={{ display: "flex", fontSize: 110, fontWeight: 700, color: p.onBrand }}>
                {card.initials}
              </div>
            )}
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}

export default async function OpengraphImage({ params }: ImageProps) {
  const { slug } = await params;

  let profile: PublicProfile | null = null;
  try {
    profile = await getPublicProfile(slug);
  } catch (error) {
    console.error("[opengraph-image] lecture du profil impossible", error);
  }

  const card = toCard(profile);
  const photo = card.photoUrl ? await loadPhoto(card.photoUrl) : null;

  // Avec la photo d'abord. Si elle ne peut pas être dessinée, on regénère avec les initiales.
  if (photo) {
    try {
      const withPhoto = renderCard(card, photo);
      return new Response(await withPhoto.arrayBuffer(), { headers: CACHE_HEADERS });
    } catch (error) {
      console.error("[opengraph-image] photo ignorée", error);
    }
  }

  const withoutPhoto = renderCard(card, null);
  return new Response(await withoutPhoto.arrayBuffer(), { headers: CACHE_HEADERS });
}