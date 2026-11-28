import type { Metadata } from "next";
import Link from "next/link";
import { EditForm } from "@/components/form/CreateForm";

// Cette page ne doit jamais être indexée, et ne doit pas transmettre son adresse (qui contient le
// lien secret) aux sites que tu ouvres depuis elle.
export const metadata: Metadata = {
  title: "Modifier ma page",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

// Une page par lien secret : on évite de mettre en cache chaque adresse visitée.
export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ token: string }>;
};

export default async function EditPage({ params }: PageProps) {
  const { token } = await params;

  return (
    <>
      <header className="container-page flex items-center justify-between py-5">
        <Link href="/" className="font-display text-xl font-semibold">
          CVivant
        </Link>
        <p className="text-sm text-muted">Modifier ma page</p>
      </header>
      <main>
        <EditForm token={token} />
      </main>
    </>
  );
}