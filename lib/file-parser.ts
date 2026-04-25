import mammoth from "mammoth";
import pdfParse from "pdf-parse";

const supportedTextTypes = new Set([
  "text/plain",
  "text/markdown",
  "application/json"
]);

const supportedImageTypes = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp"
]);

export function isImageUpload(file: File) {
  return supportedImageTypes.has(file.type) || /\.(png|jpe?g|webp)$/i.test(file.name);
}

export async function encodeImageUpload(file: File) {
  const buffer = Buffer.from(await file.arrayBuffer());
  return {
    mimeType: file.type || "image/png",
    dataBase64: buffer.toString("base64")
  };
}

export async function extractTextFromUpload(file: File) {
  if (supportedTextTypes.has(file.type) || /\.(txt|md|json)$/i.test(file.name)) {
    return (await file.text()).trim();
  }

  if (
    file.type ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    /\.docx$/i.test(file.name)
  ) {
    const buffer = Buffer.from(await file.arrayBuffer());
    const result = await mammoth.extractRawText({ buffer });
    return result.value.trim();
  }

  if (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) {
    const buffer = Buffer.from(await file.arrayBuffer());
    const result = await pdfParse(buffer);
    return result.text.trim();
  }

  throw new Error(
    "Unsupported file type. Upload .txt, .md, .pdf, .docx, .png, .jpg, .jpeg, or .webp files."
  );
}
