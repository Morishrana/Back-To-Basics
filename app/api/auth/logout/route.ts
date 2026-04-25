import { NextResponse } from "next/server";
import { logoutUser } from "@/lib/records";

export async function POST() {
  await logoutUser();
  return NextResponse.json({ ok: true });
}
