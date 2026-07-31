import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "STUDENT") {
    return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  }

  const grades = await prisma.grade.findMany({
    where: { studentId: session.sub, isPublished: true },
    include: { subject: true },
    orderBy: { subject: { code: "asc" } },
  });

  await prisma.accessLog.create({
    data: { userId: session.sub, action: "VIEW_GRADES" },
  });

  return NextResponse.json({
    grades: grades.map((g) => ({
      subject: g.subject.code,
      grade: g.grade,
      publishedAt: g.publishedAt,
    })),
  });
}
