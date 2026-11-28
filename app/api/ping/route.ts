import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { getClientIp, isRateLimited } from "@/lib/security";

// Garde la base active : le plan gratuit de Supabase met en pause un projet resté inactif.
// GET /api/ping fait une toute petite lecture et répond { "ok": true }.
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

export async function GET(request: Request) {
  if (isRateLimited(`ping:${getClientIp(request)}`, 20, 60_000)) {
    return NextResponse.json({ ok: false }, { status: 429, headers: NO_STORE });
  }

  try {
    const { error } = await getSupabaseAdmin().from("profiles").select("id").limit(1);
    if (error) throw new Error(error.message);
    return NextResponse.json({ ok: true }, { headers: NO_STORE });
  } catch (error) {
    console.error("[api/ping]", error);
    return NextResponse.json({ ok: false }, { status: 500, headers: NO_STORE });
  }
}