import OpenAI from "openai";
import { RecordType } from "@/lib/types";

type StudyContent = {
  summary: string;
  english: string;
  hinglish: string;
};

function hasConfiguredApiKey(apiKey: string | undefined) {
  return Boolean(apiKey?.trim()) && apiKey !== "your_openai_api_key_here";
}

function getClient() {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    throw new Error("Missing OPENAI_API_KEY in environment variables.");
  }

  return new OpenAI({ apiKey });
}

function promptForType(type: RecordType, subject: string, examName: string) {
  if (type === "notes") {
    return `
You are an expert academic tutor. 

Task: Provide an EXTREMELY DETAILED and COMPREHENSIVE explanation of the provided syllabus. 
Context:
- Subject: ${subject}
- Exam: ${examName}

Instructions for Syllabus Explanation:
1. Identification List: Start by listing every single topic and sub-topic you identified from the syllabus source.
2. Topic-by-Topic Detailed Breakdown: For every topic listed above, provide a dedicated, comprehensive section.
3. Depth of Content: For each topic, provide:
   - A clear and thorough definition.
   - Core concepts and underlying principles.
   - Detailed step-by-step explanations (not just summary).
   - Real-world examples or use cases.
   - Important formulas, dates, or key terms where applicable.
4. Exam Focus: Explain why this topic is important for the exam and how questions are usually framed from it.
5. No Truncation: Do not summarize or skip any part. If the syllabus mentions a topic, provide at least 2-3 paragraphs of explanation for it.
6. Completeness: Ensure the explanation covers 100% of what is shown in the provided source.

Output format:
- summary: A brief (2-3 lines) overview of the detailed material.
- english: The full, in-depth academic explanation in English.
- hinglish: The same level of extreme detail explained in natural Hinglish (Roman script).

Do not mention you are an AI. Use markdown-style headers (e.g., # Topic, ## Sub-topic) for structure.
`.trim();
  }

  return `
You are an expert exam preparation tutor.

Task: Provide a COMPLETE and DETAILED solution and explanation for the provided Previous Year Question (PYQ) paper.
Context:
- Subject: ${subject}
- Exam: ${examName}

Instructions for PYQ:
1. Identify and extract every single question and sub-question from the source.
2. For each question, provide:
   - The original question text.
   - A detailed, step-by-step solution.
   - The underlying concept or theory required to solve it.
   - Marks-oriented answering tips (how to write this in the exam to get full marks).
3. If there are numericals or diagrams mentioned, describe the solution logic and final values clearly.

Output format:
- summary: A brief overview of the solved paper.
- english: The full detailed solutions and explanations in English.
- hinglish: The same detailed solutions explained in natural Hinglish (Roman script).

Do not mention you are an AI. Use clear headers and structured numbering.
`.trim();
}

function buildDemoStudyContent(params: {
  type: RecordType;
  subject: string;
  examName: string;
  sourceText?: string;
  sourceImage?: {
    mimeType: string;
    dataBase64: string;
  };
}): StudyContent {
  const sourcePreview = params.sourceText
    ? params.sourceText.replace(/\s+/g, " ").trim().slice(0, 700)
    : "Image upload received. Add a real OpenAI API key to enable image reading and full AI generation.";
  const contentKind = params.type === "notes" ? "revision notes" : "PYQ solutions";

  return {
    summary: `Demo ${contentKind} generated for ${params.subject} - ${params.examName}. Add OPENAI_API_KEY in .env and restart the app for full AI output.`,
    english: [
      `# ${params.subject} - ${params.examName}`,
      "",
      "## Demo Mode",
      "The project is running without a configured OpenAI API key, so this saved pack proves the upload, generation, storage, viewer, and PDF flow are working locally.",
      "",
      "## Source Snapshot",
      sourcePreview || "No readable source text was available.",
      "",
      "## Quick Revision Structure",
      "- Identify the highest-weight topics from the uploaded material.",
      "- Convert each topic into definitions, formulas, short notes, and likely exam questions.",
      "- Revise one topic at a time, then attempt previous year questions without looking at the notes.",
      "",
      params.type === "notes"
        ? "## Exam Notes Template\n- Key concepts: write the main definitions and formulas here.\n- Common mistakes: note calculation traps and confusing terms.\n- Last-hour revision: focus on headings, formulas, and solved examples."
        : "## PYQ Solution Template\n- Read the question carefully and underline what is asked.\n- Write the known data and required result.\n- Solve step by step, then box the final answer."
    ].join("\n"),
    hinglish: [
      `# ${params.subject} - ${params.examName}`,
      "",
      "## Demo Mode",
      "Project abhi OpenAI API key ke bina chal raha hai. Isliye yeh demo output local upload, save, viewer aur PDF flow check karne ke liye hai.",
      "",
      "## Source Snapshot",
      sourcePreview || "Readable source text available nahi tha.",
      "",
      "## Fast Revision Plan",
      "- Pehle high-weight topics identify karo.",
      "- Har topic ke short notes, formulas aur likely questions banao.",
      "- Notes revise karke PYQ khud attempt karo, phir answer compare karo.",
      "",
      params.type === "notes"
        ? "## Notes Template\n- Main concepts: definitions aur formulas likho.\n- Common mistakes: confusing points mark karo.\n- Last-hour revision: headings, formulas aur examples par focus karo."
        : "## PYQ Template\n- Question dhyan se read karo.\n- Given data aur required answer likho.\n- Step by step solve karo, final answer clearly mark karo."
    ].join("\n")
  };
}

export async function generateStudyContent(params: {
  type: RecordType;
  subject: string;
  examName: string;
  sourceText?: string;
  sourceImage?: {
    mimeType: string;
    dataBase64: string;
  };
}) {
  if (!hasConfiguredApiKey(process.env.OPENAI_API_KEY)) {
    return buildDemoStudyContent(params);
  }

  const client = getClient();
  const content: any[] = [
    {
      type: "text",
      text: promptForType(params.type, params.subject, params.examName)
    }
  ];

  if (params.sourceText) {
    content.push({
      type: "text",
      text: `SOURCE MATERIAL:\n\n${params.sourceText}`
    });
  }

  if (params.sourceImage) {
    content.push({
      type: "image_url",
      image_url: {
        url: `data:${params.sourceImage.mimeType};base64,${params.sourceImage.dataBase64}`,
        detail: "high"
      }
    });
  }

  const response = await client.chat.completions.create({
    model: process.env.OPENAI_MODEL || "gpt-4o-mini",
    messages: [
      {
        role: "user",
        content
      }
    ],
    response_format: { type: "json_object" }
  });

  const output = response.choices[0].message.content;

  if (!output) {
    throw new Error("AI response was empty.");
  }

  return JSON.parse(output) as {
    summary: string;
    english: string;
    hinglish: string;
  };
}
