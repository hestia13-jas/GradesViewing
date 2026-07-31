import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { sendGradePublishedEmail } from "@/lib/email";

async function requireTeacher() {
  const session = await getSession();
  if (!session || (session.role !== "TEACHER" && session.role !== "ADMIN")) return null;
  return session;
}

// GET /api/teacher/grades?subject=ITEC116 — list grades, optionally filtered
export async function GET(req: NextRequest) {
  const session = await requireTeacher();
  if (!session) return NextResponse.json({ error: "Not authorized." }, { status: 403 });

  const subjectCode = req.nextUrl.searchParams.get("subject") || undefined;

  const grades = await prisma.grade.findMany({
    where: subjectCode ? { subject: { code: subjectCode } } : undefined,
    include: { student: { select: { studentId: true, fullName: true, email: true } }, subject: true },
    orderBy: [{ subject: { code: "asc" } }, { student: { fullName: "asc" } }],
  });

  return NextResponse.json({ grades });
}

const EditSchema = z.object({
  gradeId: z.string(),
  grade: z.string().min(1),
});

// PATCH — edit a single grade value
export async function PATCH(req: NextRequest) {
  const session = await requireTeacher();
  if (!session) return NextResponse.json({ error: "Not authorized." }, { status: 403 });

  const parsed = EditSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input." }, { status: 400 });

  const updated = await prisma.grade.update({
    where: { id: parsed.data.gradeId },
    data: { grade: parsed.data.grade },
  });

  return NextResponse.json({ grade: updated });
}

const PublishSchema = z.object({
  subjectCode: z.string().min(1),
  publish: z.boolean(),
});

// POST — publish or unpublish all grades for a subject, emailing students on publish
export async function POST(req: NextRequest) {
  const session = await requireTeacher();
  if (!session) return NextResponse.json({ error: "Not authorized." }, { status: 403 });

  const parsed = PublishSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input." }, { status: 400 });

  const { subjectCode, publish } = parsed.data;
  const subject = await prisma.subject.findUnique({ where: { code: subjectCode } });
  if (!subject) return NextResponse.json({ error: "Subject not found." }, { status: 404 });

  const grades = await prisma.grade.findMany({
    where: { subjectId: subject.id },
    include: { student: true },
  });

  await prisma.grade.updateMany({
    where: { subjectId: subject.id },
    data: { isPublished: publish, publishedAt: publish ? new Date() : null },
  });

  let emailsSent = 0;
  const emailFailures: string[] = [];

  if (publish) {
    for (const g of grades) {
      try {
        await sendGradePublishedEmail({
          to: g.student.email,
          fullName: g.student.fullName,
          subjectCode: subject.code,
        });
        await prisma.notification.create({
          data: {
            userId: g.studentId,
            type: "GRADE_PUBLISHED",
            message: `Your grade for ${subject.code} has been published.`,
          },
        });
        emailsSent++;
      } catch (err) {
        emailFailures.push(`${g.student.studentId}: ${(err as Error).message}`);
      }
    }
  }

  await prisma.accessLog.create({
    data: {
      userId: session.sub,
      action: publish ? "GRADES_PUBLISHED" : "GRADES_UNPUBLISHED",
      detail: subjectCode,
    },
  });

  return NextResponse.json({ ok: true, affected: grades.length, emailsSent, emailFailures });
}
