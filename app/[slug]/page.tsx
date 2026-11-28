import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { getPublicProfile } from "@/lib/profiles";
import { ProfileView } from "@/components/public/ProfileView";
import { ViewCounter } from "@/components/public/ViewCounter";

// Page mise en cache 1 heure ; revalidatePath() la rafraîchit tout de suite après une modification.
export const revalidate = 3600;
export const dynamicParams = true;

type PageProps = {
  params: Promise<{ slug: string }>;
};

// Aucune page générée au build : chacune est créée à la première visite puis mise en cache.
export async function generateStaticParams(): Promise<{ slug: string }[]> {
  return [];
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const profile = await getPublicProfile(slug);

  if (!profile) {
    return { title: "Page introuvable", robots: { index: false, follow: false } };
  }

  const { person } = profile.data;
  const fullName = `${person.firstName} ${person.lastName}`.trim();
  const description =
    person.tagline || person.about.slice(0, 160) || `Découvre le parcours de ${fullName}.`;
  const shareTitle = `${fullName} · ${person.headline}`;

  return {
    title: fullName,
    description,
    alternates: { canonical: `/${profile.slug}` },
    // Pas indexée par défaut : seul le propriétaire décide de la rendre visible sur Google.
    robots: { index: profile.indexable, follow: profile.indexable },
    openGraph: {
      type: "profile",
      title: shareTitle,
      description,
      url: `/${profile.slug}`,
      siteName: "CVivant",
      locale: "fr_FR",
      firstName: person.firstName,
      lastName: person.lastName,
    },
    twitter: {
      card: "summary_large_image",
      title: shareTitle,
      description,
    },
  };
}

// Couleur de la barre du navigateur sur mobile, selon le thème choisi.
export async function generateViewport({ params }: PageProps): Promise<Viewport> {
  const { slug } = await params;
  const profile = await getPublicProfile(slug);
  return { themeColor: profile?.theme === "sombre" ? "#0d1411" : "#fbf7f0" };
}

export default async function PublicProfilePage({ params }: PageProps) {
  const { slug } = await params;
  const profile = await getPublicProfile(slug);

  if (!profile) {
    notFound();
  }

  return (
    <>
      <ProfileView profile={profile} />
      <ViewCounter slug={profile.slug} />
    </>
  );
}