import { NextResponse } from "next/server";
import { listRecords } from "@/lib/records";

export const runtime = "nodejs";

export async function GET() {
  try {
    const records = await listRecords();
    return NextResponse.json({ records });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not load records.";
    return NextResponse.json({ error: message }, { status: 401 });
  }
}
