"use client";

import { useEffect, useState, useCallback } from "react";

type GradeRow = {
  id: string;
  grade: string;
  isPublished: boolean;
  student: { studentId: string; fullName: string; email: string };
  subject: { code: string };
};

type UploadSummary = {
  accountsCreated: number;
  gradesCreated: number;
  gradesUpdated: number;
  emailsSent: number;
  emailFailures: string[];
  rowErrors: { row: number; message: string }[];
};

export default function TeacherPanel() {
  const [grades, setGrades] = useState<GradeRow[]>([]);
  const [loadingGrades, setLoadingGrades] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [summary, setSummary] = useState<UploadSummary | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Record<string, string>>({});
  const [resendId, setResendId] = useState("");
  const [resendMsg, setResendMsg] = useState<string | null>(null);

  const loadGrades = useCallback(async () => {
    setLoadingGrades(true);
    const res = await fetch("/api/teacher/grades");
    const data = await res.json();
    setGrades(data.grades ?? []);
    setLoadingGrades(false);
  }, []);

  useEffect(() => {
    loadGrades();
  }, [loadGrades]);

  const subjects = Array.from(new Set(grades.map((g) => g.subject.code)));

  async function handleUpload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setUploadError(null);
    setSummary(null);
    const form = e.currentTarget;
    const fileInput = form.elements.namedItem("file") as HTMLInputElement;
    if (!fileInput.files || fileInput.files.length === 0) {
      setUploadError("Choose an Excel file first.");
      return;
    }
    const formData = new FormData();
    formData.append("file", fileInput.files[0]);

    setUploading(true);
    try {
      const res = await fetch("/api/teacher/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) {
        setUploadError(data.error || "Upload failed.");
        return;
      }
      setSummary(data);
      form.reset();
      loadGrades();
    } finally {
      setUploading(false);
    }
  }

  async function saveEdit(gradeId: string) {
    const value = editing[gradeId];
    if (value === undefined) return;
    await fetch("/api/teacher/grades", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ gradeId, grade: value }),
    });
    setEditing((prev) => {
      const next = { ...prev };
      delete next[gradeId];
      return next;
    });
    loadGrades();
  }

  async function togglePublish(subjectCode: string, publish: boolean) {
    await fetch("/api/teacher/grades", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subjectCode, publish }),
    });
    loadGrades();
  }

  async function handleResend(e: React.FormEvent) {
    e.preventDefault();
    setResendMsg(null);
    const res = await fetch("/api/teacher/students/resend", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ studentId: resendId }),
    });
    const data = await res.json();
    setResendMsg(res.ok ? "Credentials resent." : data.error || "Could not resend credentials.");
  }

  return (
    <div className="space-y-8">
      {/* Upload */}
      <section className="card p-6">
        <h2 className="font-display text-2xl mb-1">Upload Grades</h2>
        <p className="text-sm text-ink/60 mb-4">
          Excel columns: <code>Student ID</code>, <code>Student Name</code>, <code>Email</code>,{" "}
          <code>Subject</code>, <code>Grade</code>. New students get an account and an emailed temporary
          password automatically.
        </p>
        <form onSubmit={handleUpload} className="flex items-center gap-3">
          <input type="file" name="file" accept=".xlsx,.xls,.csv" className="input" />
          <button type="submit" className="btn-primary whitespace-nowrap" disabled={uploading}>
            {uploading ? "Processing…" : "Upload"}
          </button>
        </form>
        {uploadError && <p className="text-sm status-failed mt-3">{uploadError}</p>}
        {summary && (
          <div className="mt-4 text-sm bg-forest/5 border border-forest/20 rounded p-4 space-y-1">
            <p>✓ {summary.accountsCreated} new account(s) created</p>
            <p>
              ✓ {summary.gradesCreated} grade(s) added, {summary.gradesUpdated} updated
            </p>
            <p>✓ {summary.emailsSent} welcome email(s) sent</p>
            {summary.emailFailures.length > 0 && (
              <p className="status-failed">⚠ {summary.emailFailures.length} email(s) failed to send</p>
            )}
            {summary.rowErrors.length > 0 && (
              <details className="mt-2">
                <summary className="cursor-pointer status-failed">
                  {summary.rowErrors.length} row(s) skipped — details
                </summary>
                <ul className="list-disc pl-5 mt-1 text-ink/70">
                  {summary.rowErrors.map((e, i) => (
                    <li key={i}>
                      Row {e.row}: {e.message}
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </div>
        )}
      </section>

      {/* Publish controls */}
      {subjects.length > 0 && (
        <section className="card p-6">
          <h2 className="font-display text-2xl mb-4">Publish Grades</h2>
          <div className="flex flex-wrap gap-3">
            {subjects.map((code) => {
              const subjectGrades = grades.filter((g) => g.subject.code === code);
              const allPublished = subjectGrades.every((g) => g.isPublished);
              return (
                <div key={code} className="border border-ink/10 rounded p-3 flex items-center gap-3">
                  <span className="font-medium">{code}</span>
                  <span className="text-xs text-ink/50">{subjectGrades.length} student(s)</span>
                  <button
                    className="btn-ghost text-xs"
                    onClick={() => togglePublish(code, !allPublished)}
                  >
                    {allPublished ? "Unpublish" : "Publish"}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Grades table */}
      <section className="card p-6">
        <h2 className="font-display text-2xl mb-4">All Grades</h2>
        {loadingGrades && <p className="text-sm text-ink/50">Loading…</p>}
        {!loadingGrades && grades.length === 0 && (
          <p className="text-sm text-ink/50">No grades uploaded yet.</p>
        )}
        {grades.length > 0 && (
          <table className="ledger">
            <thead>
              <tr>
                <th>Student ID</th>
                <th>Name</th>
                <th>Subject</th>
                <th>Grade</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {grades.map((g) => (
                <tr key={g.id}>
                  <td>{g.student.studentId}</td>
                  <td>{g.student.fullName}</td>
                  <td>{g.subject.code}</td>
                  <td>
                    <input
                      className="input py-1 px-2 text-sm w-24"
                      value={editing[g.id] ?? g.grade}
                      onChange={(e) => setEditing((prev) => ({ ...prev, [g.id]: e.target.value }))}
                    />
                  </td>
                  <td className="text-xs text-ink/50">{g.isPublished ? "Published" : "Draft"}</td>
                  <td>
                    {editing[g.id] !== undefined && editing[g.id] !== g.grade && (
                      <button className="btn-ghost text-xs" onClick={() => saveEdit(g.id)}>
                        Save
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {/* Resend credentials */}
      <section className="card p-6">
        <h2 className="font-display text-2xl mb-4">Resend Login Credentials</h2>
        <form onSubmit={handleResend} className="flex items-center gap-3 max-w-sm">
          <input
            className="input"
            placeholder="Student ID"
            value={resendId}
            onChange={(e) => setResendId(e.target.value)}
            required
          />
          <button type="submit" className="btn-primary whitespace-nowrap">
            Resend
          </button>
        </form>
        {resendMsg && <p className="text-sm mt-2">{resendMsg}</p>}
      </section>
    </div>
  );
}
