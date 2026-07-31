import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import TopBar from "@/components/TopBar";
import TeacherPanel from "@/components/TeacherPanel";

export default async function TeacherDashboard() {
  const session = await getSession();
  if (!session || (session.role !== "TEACHER" && session.role !== "ADMIN")) redirect("/login");

  return (
    <main className="min-h-screen">
      <TopBar title="Teacher Dashboard" roleLabel="Grade Viewing System" name={session.fullName} />
      <div className="max-w-6xl mx-auto px-6 py-8">
        <TeacherPanel />
      </div>
    </main>
  );
}
