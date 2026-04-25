import { NextResponse } from "next/server";
import { getRecord } from "@/lib/records";
import { createRecordPdf } from "@/lib/pdf";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const record = await getRecord(id);

    if (!record) {
      return NextResponse.json({ error: "Record not found." }, { status: 404 });
    }

    const pdf = await createRecordPdf(record);

    return new NextResponse(pdf, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${record.subject
          .replace(/\s+/g, "-")
          .toLowerCase()}-${record.type}.pdf"`
      }
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not export PDF.";
    return NextResponse.json({ error: message }, { status: 401 });
  }
}
