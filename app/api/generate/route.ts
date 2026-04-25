import { NextRequest, NextResponse } from "next/server";
import { generateStudyContent } from "@/lib/ai";
import {
  encodeImageUpload,
  extractTextFromUpload,
  isImageUpload
} from "@/lib/file-parser";
import { saveRecord } from "@/lib/records";
import { RecordType } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const type = formData.get("type") as RecordType | null;
    const subject = String(formData.get("subject") || "").trim();
    const examName = String(formData.get("examName") || "").trim();
    const manualText = String(formData.get("manualText") || "").trim();
    const file = formData.get("file");

    if (!type || (type !== "notes" && type !== "pyq")) {
      return NextResponse.json({ error: "Invalid content type." }, { status: 400 });
    }

    if (!subject || !examName) {
      return NextResponse.json(
        { error: "Subject and exam name are required." },
        { status: 400 }
      );
    }

    let sourceText = manualText;
    let sourceName = "Pasted text";
    let sourceImage:
      | {
          mimeType: string;
          dataBase64: string;
        }
      | undefined;

    if (file instanceof File && file.size > 0) {
      sourceName = file.name;
      if (isImageUpload(file)) {
        sourceImage = await encodeImageUpload(file);
      } else {
        sourceText = await extractTextFromUpload(file);
      }
    }

    if (!sourceText && !sourceImage) {
      return NextResponse.json(
        { error: "Upload a file or paste content to continue." },
        { status: 400 }
      );
    }

    const generated = await generateStudyContent({
      type,
      subject,
      examName,
      sourceText,
      sourceImage
    });

    const record = await saveRecord({
      type,
      subject,
      examName,
      sourceName,
      sourceText: sourceText || `[Image upload: ${sourceName}]`,
      english: generated.english,
      hinglish: generated.hinglish,
      summary: generated.summary
    });

    return NextResponse.json({ record });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to generate study material.";

    return NextResponse.json({ error: message }, { status: 500 });
  }
}
