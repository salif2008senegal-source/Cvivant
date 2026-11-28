import type { Metadata } from "next";
import Link from "next/link";
import { CreateForm } from "@/components/form/CreateForm";

export const metadata: Metadata = {
  title: "Créer ma page",
  description: "Remplis un court formulaire et obtiens ta page web personnelle en quelques minutes.",
};

export default function CreatePage() {
  return (
    <>
      <header className="container-page flex items-center justify-between py-5">
        <Link href="/" className="font-display text-xl font-semibold">
          CVivant
        </Link>
        <p className="text-sm text-muted">Environ 5 minutes</p>
      </header>
      <main>
        <CreateForm />
      </main>
    </>
  );
}