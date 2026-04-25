import Link from "next/link";
import { StudyRecord } from "@/lib/types";
import { ADMIN_EMAIL, ADMIN_NAME } from "@/lib/admin";

export function AdminPanel({
  records,
  email
}: {
  records: StudyRecord[];
  email: string;
}) {
  const notesCount = records.filter((record) => record.type === "notes").length;
  const pyqCount = records.filter((record) => record.type === "pyq").length;
  const subjectsCount = new Set(records.map((record) => record.subject.toLowerCase())).size;
  const latest = records.slice(0, 6);

  return (
    <>
      <section className="hero">
        <div className="heroCard">
          <span className="eyebrow">Admin Panel</span>
          <h1>Control center for Back To Basics.</h1>
          <p>
            This panel is restricted to the admin account. Use it to monitor your
            generated content library and move quickly between account, dashboard, and
            study material views.
          </p>

          <div className="heroStats">
            <div className="stat">
              <strong>{records.length}</strong>
              Total generated packs
            </div>
            <div className="stat">
              <strong>{notesCount}</strong>
              Notes packs
            </div>
            <div className="stat">
              <strong>{pyqCount}</strong>
              PYQ solution packs
            </div>
          </div>
        </div>

        <aside className="heroCard sidePanel">
          <h2>Admin Identity</h2>
          <p className="helper">
            <strong>{ADMIN_NAME}</strong>
            <br />
            {ADMIN_EMAIL}
          </p>
          <p className="helper">
            Signed in as: {email}
            <br />
            Subjects tracked: {subjectsCount}
          </p>
          <div className="actions">
            <Link className="primaryBtn" href="/">
              Open Main Dashboard
            </Link>
            <Link className="ghostBtn" href="/login">
              Account Page
            </Link>
          </div>
        </aside>
      </section>

      <section className="stack">
        <div className="grid3 dashboardStats">
          <div className="panel stat">
            <strong>{subjectsCount}</strong>
            Active subjects
            <div className="helper">Distinct subjects currently stored in your account.</div>
          </div>
          <div className="panel stat">
            <strong>{latest.length}</strong>
            Recent activity
            <div className="helper">Most recent saved study packs shown below.</div>
          </div>
          <div className="panel stat">
            <strong>Admin</strong>
            Protected route
            <div className="helper">Only the configured admin email can open this page.</div>
          </div>
        </div>

        <div className="panel">
          <div className="sectionHead">
            <div>
              <h2>Recent Admin Library Activity</h2>
              <p>The latest generated content in your account library.</p>
            </div>
          </div>

          {latest.length === 0 ? (
            <div className="empty">
              <p>No study material has been generated in this account yet.</p>
            </div>
          ) : (
            <div className="records">
              {latest.map((record) => (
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
                    <a
                      className="ghostBtn"
                      href={`/api/records/${record.id}/pdf`}
                      target="_blank"
                    >
                      Download PDF
                    </a>
                    <Link className="ghostBtn" href="/">
                      Open Dashboard
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
