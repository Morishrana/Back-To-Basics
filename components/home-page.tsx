"use client";

import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { StudyRecord } from "@/lib/types";
import { SignOutButton } from "@/components/sign-out-button";

type ContentMode = "notes" | "pyq";

type ViewerUser = {
  email: string;
  name?: string;
  isAdmin?: boolean;
};

type FormState = {
  subject: string;
  examName: string;
  manualText: string;
  file: File | null;
};

type SubjectSummary = {
  name: string;
  total: number;
  notes: number;
  pyq: number;
  latestCreatedAt: string;
  latestExamName: string;
};

const initialForm: FormState = {
  subject: "",
  examName: "",
  manualText: "",
  file: null
};

export function HomePage({
  user,
  authEnabled
}: {
  user: ViewerUser | null;
  authEnabled: boolean;
}) {
  const [mode, setMode] = useState<ContentMode>("notes");
  const [form, setForm] = useState<FormState>(initialForm);
  const [records, setRecords] = useState<StudyRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [libraryFilter, setLibraryFilter] = useState<"all" | "notes" | "pyq">("all");

  useEffect(() => {
    if (!user || !authEnabled) {
      setIsLoading(false);
      return;
    }

    void loadRecords();
  }, [user, authEnabled]);

  async function loadRecords() {
    setIsLoading(true);

    try {
      const response = await apiFetch("/api/records");
      const data = (await response.json()) as { records?: StudyRecord[]; error?: string };

      if (!response.ok) {
        throw new Error(data.error || "Could not load records.");
      }

      const nextRecords = data.records || [];
      setRecords(nextRecords);
      setSelectedId((current) => current || nextRecords[0]?.id || null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load records.");
    } finally {
      setIsLoading(false);
    }
  }

  const selectedRecord = useMemo(
    () => records.find((record) => record.id === selectedId) || null,
    [records, selectedId]
  );

  const filteredRecords = useMemo(() => {
    return records.filter((record) => {
      const matchesType = libraryFilter === "all" ? true : record.type === libraryFilter;
      const term = search.trim().toLowerCase();
      const matchesSearch =
        !term ||
        record.subject.toLowerCase().includes(term) ||
        record.examName.toLowerCase().includes(term) ||
        record.sourceName.toLowerCase().includes(term) ||
        record.summary.toLowerCase().includes(term);

      return matchesType && matchesSearch;
    });
  }, [records, libraryFilter, search]);

  const stats = useMemo(() => {
    const notes = records.filter((record) => record.type === "notes").length;
    const pyq = records.filter((record) => record.type === "pyq").length;
    const subjects = new Set(records.map((record) => record.subject.toLowerCase())).size;

    return { notes, pyq, subjects, total: records.length };
  }, [records]);

  const subjectSummaries = useMemo<SubjectSummary[]>(() => {
    const grouped = new Map<string, SubjectSummary>();

    for (const record of records) {
      const key = record.subject.trim().toLowerCase();
      const existing = grouped.get(key);

      if (!existing) {
        grouped.set(key, {
          name: record.subject,
          total: 1,
          notes: record.type === "notes" ? 1 : 0,
          pyq: record.type === "pyq" ? 1 : 0,
          latestCreatedAt: record.createdAt,
          latestExamName: record.examName
        });
        continue;
      }

      existing.total += 1;
      existing.notes += record.type === "notes" ? 1 : 0;
      existing.pyq += record.type === "pyq" ? 1 : 0;

      if (new Date(record.createdAt).getTime() > new Date(existing.latestCreatedAt).getTime()) {
        existing.latestCreatedAt = record.createdAt;
        existing.latestExamName = record.examName;
      }
    }

    return Array.from(grouped.values()).sort(
      (a, b) =>
        new Date(b.latestCreatedAt).getTime() - new Date(a.latestCreatedAt).getTime()
    );
  }, [records]);

  const recentSubjects = useMemo(() => subjectSummaries.slice(0, 6), [subjectSummaries]);

  function handleSubjectFocus(subjectName: string) {
    setSearch(subjectName);
    setLibraryFilter("all");
  }

  function handleTextChange(
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] || null;
    setForm((current) => ({ ...current, file }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!user) {
      setError("Log in first to generate and save study content.");
      return;
    }

    setIsSubmitting(true);
    setError(null);
    setMessage(null);

    try {
      const payload = new FormData();
      payload.append("type", mode);
      payload.append("subject", form.subject);
      payload.append("examName", form.examName);
      payload.append("manualText", form.manualText);

      if (form.file) {
        payload.append("file", form.file);
      }

      const response = await apiFetch("/api/generate", {
        method: "POST",
        body: payload
      });
      const data = (await response.json()) as {
        record?: StudyRecord;
        error?: string;
      };

      if (!response.ok || !data.record) {
        throw new Error(data.error || "Generation failed.");
      }

      setRecords((current) => [data.record!, ...current]);
      setSelectedId(data.record.id);
      setForm(initialForm);
      setMessage(
        mode === "notes"
          ? "Revision notes generated and saved."
          : "PYQ solutions generated and saved."
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <section className="hero">
        <div className="heroCard">
          <span className="eyebrow">Back To Basics</span>
          <h1>Two days left. Study what actually matters.</h1>
          <p>
            Upload a syllabus or a previous year paper and turn it into crisp,
            bilingual exam-ready material. Every generated note set stays inside the
            site and can be downloaded as a PDF later.
          </p>

          <div className="heroStats">
            <div className="stat">
              <strong>English</strong>
              Quick revision notes with structure and exam focus.
            </div>
            <div className="stat">
              <strong>Hinglish</strong>
              Same concept explained in simple Roman-script Hinglish.
            </div>
            <div className="stat">
              <strong>PYQ</strong>
              Proper step-by-step solutions for previous year questions.
            </div>
          </div>
        </div>

        <aside className="heroCard sidePanel">
          {authEnabled ? (
            <>
              <h2>{user ? "Your account" : "Login required"}</h2>
              <p className="helper">
                {user
                  ? `Signed in as ${user.name || user.email}. Your notes and PYQ solutions are stored in your local account library.`
                  : "Create an account or log in to save generated content in the local Python backend."}
              </p>
              <div className="actions">
                {user ? (
                  <>
                    {user.isAdmin ? (
                      <Link className="ghostBtn" href="/admin">
                        Open Admin Panel
                      </Link>
                    ) : null}
                    <Link className="primaryBtn" href="/login">
                      Manage Login
                    </Link>
                    <SignOutButton />
                  </>
                ) : (
                  <Link className="primaryBtn" href="/login">
                    Login / Signup
                  </Link>
                )}
              </div>
            </>
          ) : (
            <>
              <h2>Local backend ready</h2>
              <p className="helper">
                Run the Python backend locally to enable login, storage, generation,
                and PDF export.
              </p>
            </>
          )}
          <div className="chips">
            <span className="chip">PDF upload</span>
            <span className="chip">DOCX upload</span>
            <span className="chip">Local SQLite</span>
            <span className="chip">Exam-oriented notes</span>
          </div>
        </aside>
      </section>

      <section className="stack">
        {user ? (
          <div className="grid3 dashboardStats">
            <div className="panel stat">
              <strong>{stats.total}</strong>
              Saved study packs
              <div className="helper">Everything generated in your account library.</div>
            </div>
            <div className="panel stat">
              <strong>{stats.notes}</strong>
              Notes packs
              <div className="helper">Syllabus-based revision material.</div>
            </div>
            <div className="panel stat">
              <strong>{stats.pyq}</strong>
              PYQ solution packs
              <div className="helper">Worked question paper solutions.</div>
            </div>
          </div>
        ) : null}

        {user ? (
          <div className="panel">
            <div className="sectionHead">
              <div>
                <h2>Subjects Dashboard</h2>
                <p>
                  See which subjects already have revision notes and PYQ support, then
                  jump straight into that library slice.
                </p>
              </div>
            </div>

            {recentSubjects.length === 0 ? (
              <div className="empty">
                <p>Your subject dashboard will appear after you generate study packs.</p>
              </div>
            ) : (
              <div className="subjectGrid">
                {recentSubjects.map((subject) => (
                  <article className="subjectCard" key={subject.name}>
                    <div className="subjectHeader">
                      <div>
                        <h3>{subject.name}</h3>
                        <div className="meta">Latest exam: {subject.latestExamName}</div>
                      </div>
                      <span className="chip">{subject.total} packs</span>
                    </div>

                    <div className="subjectMeta">
                      <span className="subjectBadge">{subject.notes} notes</span>
                      <span className="subjectBadge">{subject.pyq} PYQ sets</span>
                      <span className="subjectBadge">
                        {new Date(subject.latestCreatedAt).toLocaleDateString()}
                      </span>
                    </div>

                    <div className="actions">
                      <button
                        className="ghostBtn"
                        type="button"
                        onClick={() => handleSubjectFocus(subject.name)}
                      >
                        View subject packs
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        ) : null}

        <div className="grid2">
          <div className="panel" id="generate">
            <div className="sectionHead">
              <div>
                <h2>Generate Content</h2>
                <p>
                  Turn your syllabus or previous year paper into stored study
                  material.
                </p>
              </div>
            </div>

            {!authEnabled ? (
              <div className="alert">Connecting to the local Python backend...</div>
            ) : null}

            {authEnabled && !user ? (
              <div className="alert">
                You need to <Link href="/login">log in</Link> before generating and
                saving content.
              </div>
            ) : null}

            <div className="filterBar">
              <button
                className={`tag ${mode === "notes" ? "active" : ""}`}
                onClick={() => setMode("notes")}
                type="button"
              >
                Syllabus to Notes
              </button>
              <button
                className={`tag ${mode === "pyq" ? "active" : ""}`}
                onClick={() => setMode("pyq")}
                type="button"
              >
                PYQ to Solutions
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="field">
                <label htmlFor="subject">Subject</label>
                <input
                  id="subject"
                  name="subject"
                  placeholder="Example: Engineering Mathematics"
                  value={form.subject}
                  onChange={handleTextChange}
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="examName">Exam / Semester</label>
                <input
                  id="examName"
                  name="examName"
                  placeholder="Example: B.Tech Semester 2 Finals"
                  value={form.examName}
                  onChange={handleTextChange}
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="file">
                  Upload {mode === "notes" ? "syllabus" : "PYQ"} file
                </label>
                <input
                  id="file"
                  type="file"
                  accept=".txt,.md,.pdf,.docx,.png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                  onChange={handleFileChange}
                />
                <span className="hint">
                  Supported: .txt, .md, .pdf, .docx, screenshots/images
                </span>
              </div>

              <div className="field">
                <label htmlFor="manualText">
                  Or paste {mode === "notes" ? "syllabus" : "question paper"} text
                </label>
                <textarea
                  id="manualText"
                  name="manualText"
                  placeholder={
                    mode === "notes"
                      ? "Paste the full syllabus or chapter list here..."
                      : "Paste the previous year questions here..."
                  }
                  value={form.manualText}
                  onChange={handleTextChange}
                />
              </div>

              <div className="actions">
                <button className="primaryBtn" disabled={isSubmitting} type="submit">
                  {isSubmitting
                    ? "Generating..."
                    : mode === "notes"
                      ? "Generate Notes"
                      : "Generate PYQ Solutions"}
                </button>
              </div>
            </form>

            {message ? <div className="alert success">{message}</div> : null}
            {error ? <div className="alert">{error}</div> : null}
          </div>

          <div className="panel" id="library">
            <div className="sectionHead">
              <div>
                <h2>Saved Library</h2>
                <p>Everything generated on the site stays available here.</p>
              </div>
            </div>

            <div className="toolbar" style={{ marginBottom: 16 }}>
              <input
                className="searchInput"
                placeholder="Search by subject, exam, file name, or summary..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              <div className="filterBar">
                <button
                  className={`tag ${libraryFilter === "all" ? "active" : ""}`}
                  onClick={() => setLibraryFilter("all")}
                  type="button"
                >
                  All
                </button>
                <button
                  className={`tag ${libraryFilter === "notes" ? "active" : ""}`}
                  onClick={() => setLibraryFilter("notes")}
                  type="button"
                >
                  Notes
                </button>
                <button
                  className={`tag ${libraryFilter === "pyq" ? "active" : ""}`}
                  onClick={() => setLibraryFilter("pyq")}
                  type="button"
                >
                  PYQ
                </button>
              </div>
            </div>

            {search ? (
              <div className="helper" style={{ marginBottom: 14 }}>
                Focused on: <strong>{search}</strong>
              </div>
            ) : null}

            {isLoading ? (
              <div className="empty">
                <p>Loading saved content...</p>
              </div>
            ) : !authEnabled ? (
              <div className="empty">
                <p>Waiting for the local backend connection.</p>
              </div>
            ) : !user ? (
              <div className="empty">
                <p>Log in to view your personal saved library.</p>
              </div>
            ) : filteredRecords.length === 0 ? (
              <div className="empty">
                <p>No results match this filter yet.</p>
              </div>
            ) : (
              <div className="records">
                {filteredRecords.map((record) => (
                  <article className="recordCard" key={record.id}>
                    <div className="recordTop">
                      <div>
                        <h3>{record.subject}</h3>
                        <div className="meta">{record.examName} | {record.sourceName}</div>
                      </div>
                      <span className="chip">
                        {record.type === "notes" ? "Notes" : "PYQ"}
                      </span>
                    </div>
                    <p className="helper">{record.summary}</p>
                    <div className="recordActions">
                      <button
                        className="ghostBtn"
                        type="button"
                        onClick={() => setSelectedId(record.id)}
                      >
                        View
                      </button>
                      <a
                        className="ghostBtn"
                        href={`/api/records/${record.id}/pdf`}
                        target="_blank"
                      >
                        Download PDF
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="panel viewer">
          <div className="viewerHeader">
            <div>
              <h2>Study Viewer</h2>
              <p className="helper">
                Open any saved item to read English and Hinglish versions side by side
                in one place.
              </p>
            </div>
            {selectedRecord ? (
              <a
                className="primaryBtn"
                href={`/api/records/${selectedRecord.id}/pdf`}
                target="_blank"
              >
                Export Current PDF
              </a>
            ) : null}
          </div>

          {!selectedRecord ? (
            <div className="empty">
              <p>Select a saved study pack to read it here.</p>
            </div>
          ) : (
            <>
              <div className="contentBlock">
                <h3>
                  {selectedRecord.subject} |{" "}
                  {selectedRecord.type === "notes" ? "Revision Notes" : "PYQ Solutions"}
                </h3>
                <div className="meta">
                  {selectedRecord.examName} | Generated on{" "}
                  {new Date(selectedRecord.createdAt).toLocaleString()}
                </div>
                <p className="helper">{selectedRecord.summary}</p>
              </div>

              <div className="grid2">
                <div className="contentBlock">
                  <h3>English</h3>
                  <div className="contentText">{selectedRecord.english}</div>
                </div>
                <div className="contentBlock">
                  <h3>Hinglish</h3>
                  <div className="contentText">{selectedRecord.hinglish}</div>
                </div>
              </div>
            </>
          )}
        </div>
      </section>
    </>
  );
}
