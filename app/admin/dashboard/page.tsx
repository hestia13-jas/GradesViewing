import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import TopBar from "@/components/TopBar";
import AdminPanel from "@/components/AdminPanel";

export default async function AdminDashboard() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") redirect("/login");

  return (
    <main className="min-h-screen">
      <TopBar title="Admin Dashboard" roleLabel="Grade Viewing System" name={session.fullName} />
      <div className="max-w-6xl mx-auto px-6 py-8">
        <AdminPanel />
      </div>
    </main>
  );
}
