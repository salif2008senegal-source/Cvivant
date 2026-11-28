// Tâche planifiée Netlify : appelle /api/ping une fois par jour pour que la base Supabase reste active.
// Elle ne tourne que sur le site en ligne (pas en local).

export default async function keepAlive(): Promise<Response> {
  const base = process.env.URL ?? process.env.NEXT_PUBLIC_SITE_URL;
  if (!base) {
    return new Response("Adresse du site inconnue", { status: 500 });
  }

  const response = await fetch(`${base.replace(/\/+$/, "")}/api/ping`);
  return new Response(`ping : ${response.status}`);
}

export const config = { schedule: "@daily" };