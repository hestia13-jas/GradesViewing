"use client";

import { useEffect, useState } from "react";

type GradeRow = { subject: string; grade: string; publishedAt: string | null };

function statusClass(grade: string) {
  const g = grade.toUpperCase();
  if (g === "FAILED" || g === "5.00") return "status-failed";
  if (g === "PASSED" || (!isNaN(Number(g)) && Number(g) <= 3.0)) return "status-passed";
  return "";
}

export default function StudentGrades() {
  const [grades, setGrades] = useState<GradeRow[] | null>(null);

  useEffect(() => {
    fetch("/api/student/grades")
      .then((r) => r.json())
      .then((d) => setGrades(d.grades ?? []));
  }, []);

  return (
    <div className="card p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-display text-2xl">Your Grades</h2>
        {grades && <span className="text-sm text-ink/50">{grades.length} published subject(s)</span>}
      </div>

      {grades === null && <p className="text-sm text-ink/50">Loading…</p>}

      {grades && grades.length === 0 && (
        <div className="border border-dashed border-ink/20 rounded p-8 text-center text-ink/50">
          No grades have been published yet. Check back once your instructor releases them.
        </div>
      )}

      {grades && grades.length > 0 && (
        <table className="ledger">
          <thead>
            <tr>
              <th>Subject</th>
              <th>Grade</th>
              <th>Released</th>
            </tr>
          </thead>
          <tbody>
            {grades.map((g) => (
              <tr key={g.subject}>
                <td>{g.subject}</td>
                <td className={statusClass(g.grade)}>{g.grade}</td>
                <td className="text-ink/50">
                  {g.publishedAt ? new Date(g.publishedAt).toLocaleDateString() : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
