import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session || (session.role !== "ADMIN" && session.role !== "TEACHER")) {
    return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  }

  const type = req.nextUrl.searchParams.get("type") || "summary";

  if (type === "access-logs") {
    const logs = await prisma.accessLog.findMany({
      take: 200,
      orderBy: { createdAt: "desc" },
      include: { user: { select: { fullName: true, role: true, studentId: true, email: true } } },
    });
    return NextResponse.json({ logs });
  }

  // Default: grade statistics summary
  const [studentCount, subjectCount, gradeCount, publishedCount] = await Promise.all([
    prisma.user.count({ where: { role: "STUDENT" } }),
    prisma.subject.count(),
    prisma.grade.count(),
    prisma.grade.count({ where: { isPublished: true } }),
  ]);

  const bySubject = await prisma.subject.findMany({
    select: {
      code: true,
      _count: { select: { grades: true } },
      grades: { select: { isPublished: true } },
    },
  });

  return NextResponse.json({
    studentCount,
    subjectCount,
    gradeCount,
    publishedCount,
    unpublishedCount: gradeCount - publishedCount,
    bySubject: bySubject.map((s) => ({
      subject: s.code,
      total: s._count.grades,
      published: s.grades.filter((g) => g.isPublished).length,
    })),
  });
}
