"use client";

import { useEffect, useState, useCallback } from "react";

type UserRow = {
  id: string;
  role: "ADMIN" | "TEACHER" | "STUDENT";
  fullName: string;
  email: string;
  studentId: string | null;
  isActive: boolean;
  createdAt: string;
};

type Stats = {
  studentCount: number;
  subjectCount: number;
  gradeCount: number;
  publishedCount: number;
  unpublishedCount: number;
  bySubject: { subject: string; total: number; published: number }[];
};

type LogRow = {
  id: string;
  action: string;
  detail: string | null;
  createdAt: string;
  user: { fullName: string; role: string; studentId: string | null; email: string };
};

export default function AdminPanel() {
  const [tab, setTab] = useState<"users" | "reports" | "logs">("reports");
  const [users, setUsers] = useState<UserRow[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [newRole, setNewRole] = useState<"TEACHER" | "ADMIN">("TEACHER");
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [createMsg, setCreateMsg] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    const res = await fetch("/api/admin/users");
    const data = await res.json();
    setUsers(data.users ?? []);
  }, []);

  const loadStats = useCallback(async () => {
    const res = await fetch("/api/admin/reports?type=summary");
    const data = await res.json();
    setStats(data);
  }, []);

  const loadLogs = useCallback(async () => {
    const res = await fetch("/api/admin/reports?type=access-logs");
    const data = await res.json();
    setLogs(data.logs ?? []);
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  useEffect(() => {
    if (tab === "users") loadUsers();
    if (tab === "logs") loadLogs();
  }, [tab, loadUsers, loadLogs]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreateMsg(null);
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: newRole, fullName: newName, email: newEmail }),
    });
    const data = await res.json();
    if (!res.ok) {
      setCreateMsg(data.error || "Could not create account.");
      return;
    }
    setCreateMsg("Account created and credentials emailed.");
    setNewName("");
    setNewEmail("");
    loadUsers();
  }

  async function toggleActive(u: UserRow) {
    await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: u.id, isActive: !u.isActive }),
    });
    loadUsers();
  }

  return (
    <div className="space-y-6">
      <div className="flex gap-2 border-b border-ink/10">
        {(["reports", "users", "logs"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm capitalize border-b-2 -mb-px ${
              tab === t ? "border-forest text-forest font-medium" : "border-transparent text-ink/50"
            }`}
          >
            {t === "reports" ? "Grade Statistics" : t === "users" ? "Manage Users" : "Access Logs"}
          </button>
        ))}
      </div>

      {tab === "reports" && stats && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              ["Students", stats.studentCount],
              ["Subjects", stats.subjectCount],
              ["Total Grades", stats.gradeCount],
              ["Published", stats.publishedCount],
            ].map(([label, value]) => (
              <div key={label as string} className="card p-4 text-center">
                <p className="text-3xl font-display">{value}</p>
                <p className="text-xs uppercase tracking-wide text-ink/50 mt-1">{label}</p>
              </div>
            ))}
          </div>
          <div className="card p-6">
            <h3 className="font-display text-xl mb-3">By Subject</h3>
            <table className="ledger">
              <thead>
                <tr>
                  <th>Subject</th>
                  <th>Total Grades</th>
                  <th>Published</th>
                </tr>
              </thead>
              <tbody>
                {stats.bySubject.map((s) => (
                  <tr key={s.subject}>
                    <td>{s.subject}</td>
                    <td>{s.total}</td>
                    <td>{s.published}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "users" && (
        <div className="space-y-6">
          <div className="card p-6">
            <h3 className="font-display text-xl mb-3">Create Teacher / Admin Account</h3>
            <form onSubmit={handleCreate} className="flex flex-wrap items-end gap-3">
              <div>
                <label className="block text-xs mb-1 text-ink/60">Role</label>
                <select
                  className="input"
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as "TEACHER" | "ADMIN")}
                >
                  <option value="TEACHER">Teacher</option>
                  <option value="ADMIN">Admin</option>
                </select>
              </div>
              <div>
                <label className="block text-xs mb-1 text-ink/60">Full Name</label>
                <input className="input" value={newName} onChange={(e) => setNewName(e.target.value)} required />
              </div>
              <div>
                <label className="block text-xs mb-1 text-ink/60">Email</label>
                <input
                  type="email"
                  className="input"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  required
                />
              </div>
              <button type="submit" className="btn-primary">
                Create
              </button>
            </form>
            {createMsg && <p className="text-sm mt-2">{createMsg}</p>}
          </div>

          <div className="card p-6">
            <h3 className="font-display text-xl mb-3">All Users</h3>
            <table className="ledger">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Role</th>
                  <th>Email / Student ID</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>{u.fullName}</td>
                    <td>{u.role}</td>
                    <td>{u.studentId ?? u.email}</td>
                    <td className={u.isActive ? "status-passed" : "status-failed"}>
                      {u.isActive ? "Active" : "Deactivated"}
                    </td>
                    <td>
                      <button className="btn-ghost text-xs" onClick={() => toggleActive(u)}>
                        {u.isActive ? "Deactivate" : "Reactivate"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "logs" && (
        <div className="card p-6">
          <h3 className="font-display text-xl mb-3">Recent Activity</h3>
          <table className="ledger">
            <thead>
              <tr>
                <th>When</th>
                <th>User</th>
                <th>Action</th>
                <th>Detail</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="text-ink/50">{new Date(l.createdAt).toLocaleString()}</td>
                  <td>{l.user.fullName}</td>
                  <td>{l.action}</td>
                  <td className="text-ink/50">{l.detail ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
