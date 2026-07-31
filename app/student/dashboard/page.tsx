import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import TopBar from "@/components/TopBar";
import StudentGrades from "@/components/StudentGrades";

export default async function StudentDashboard() {
  const session = await getSession();
  if (!session || session.role !== "STUDENT") redirect("/login");

  return (
    <main className="min-h-screen">
      <TopBar title="Student Dashboard" roleLabel="Grade Viewing System" name={session.fullName} />
      <div className="max-w-6xl mx-auto px-6 py-8">
        <StudentGrades />
      </div>
    </main>
  );
}
