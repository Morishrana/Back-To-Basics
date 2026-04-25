export type RecordType = "notes" | "pyq";

export type StudyRecord = {
  id: string;
  type: RecordType;
  subject: string;
  examName: string;
  sourceName: string;
  sourceText: string;
  english: string;
  hinglish: string;
  summary: string;
  createdAt: string;
};
