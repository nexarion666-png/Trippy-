import { NextResponse } from "next/server";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function POST() {
  return NextResponse.json({ error: "Self-confirmation is disabled. Submit task proof instead." }, { status: 410 });
}
