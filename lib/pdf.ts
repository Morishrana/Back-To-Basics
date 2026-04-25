import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { StudyRecord } from "@/lib/types";

function wrapText(text: string, lineLength = 88) {
  const lines: string[] = [];
  const paragraphs = text.split(/\n/);

  for (const paragraph of paragraphs) {
    if (paragraph.trim().length === 0) {
      lines.push("");
      continue;
    }

    const words = paragraph.split(/\s+/);
    let currentLine = "";

    for (const word of words) {
      const testLine = currentLine ? `${currentLine} ${word}` : word;
      if (testLine.length > lineLength) {
        lines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = testLine;
      }
    }
    if (currentLine) {
      lines.push(currentLine);
    }
  }

  return lines;
}

export async function createRecordPdf(record: StudyRecord) {
  const pdf = await PDFDocument.create();
  const titleFont = await pdf.embedFont(StandardFonts.HelveticaBold);
  const bodyFont = await pdf.embedFont(StandardFonts.Helvetica);

  const margin = 44;
  let currentPage = pdf.addPage([595, 842]);
  const pageHeight = currentPage.getHeight();
  let y = pageHeight - margin;

  const ensurePage = (neededSpace = 20) => {
    if (y >= margin + neededSpace) {
      return;
    }

    currentPage = pdf.addPage([595, 842]);
    y = currentPage.getHeight() - margin;
  };

  const drawWrapped = (text: string, size = 11, gap = 16) => {
    const lines = wrapText(text, 88);
    for (const line of lines) {
      ensurePage(gap);
      if (line.trim().length > 0) {
        currentPage.drawText(line, {
          x: margin,
          y,
          size,
          font: bodyFont,
          color: rgb(0.12, 0.14, 0.18)
        });
      }
      y -= gap;
    }
  };

  // Title Section
  currentPage.drawText(record.subject, {
    x: margin,
    y,
    size: 22,
    font: titleFont,
    color: rgb(0.1, 0.15, 0.18)
  });
  y -= 28;

  currentPage.drawText(`${record.type.toUpperCase()} | ${record.examName}`, {
    x: margin,
    y,
    size: 11,
    font: bodyFont,
    color: rgb(0.38, 0.42, 0.46)
  });
  y -= 34;

  // Sections
  const sections = [
    { title: "SUMMARY", content: record.summary },
    { title: "ENGLISH DETAILED EXPLANATION", content: record.english },
    { title: "HINGLISH DETAILED EXPLANATION", content: record.hinglish }
  ];

  for (const section of sections) {
    ensurePage(60);
    y -= 10;
    currentPage.drawText(section.title, {
      x: margin,
      y,
      size: 16,
      font: titleFont,
      color: rgb(0.1, 0.2, 0.4) // Deep blue color for headers
    });
    y -= 25;
    
    // Draw a thin line under the header
    currentPage.drawLine({
      start: { x: margin, y: y + 5 },
      end: { x: 550, y: y + 5 },
      thickness: 1,
      color: rgb(0.8, 0.8, 0.8)
    });
    
    drawWrapped(section.content);
    y -= 20;
  }

  return Buffer.from(await pdf.save());
}
