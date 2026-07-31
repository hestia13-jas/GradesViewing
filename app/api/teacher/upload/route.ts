import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { parseGradeExcel } from "@/lib/excel";
import { generateTempPassword, hashPassword, buildStudentEmail } from "@/lib/password";
import { sendAccountCreatedEmail } from "@/lib/email";

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || (session.role !== "TEACHER" && session.role !== "ADMIN")) {
    return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  }

  const form = await req.formData();
  const file = form.get("file");
  if (!file || !(file instanceof File)) {
    return NextResponse.json({ error: "No file uploaded." }, { status: 400 });
  }

  const buffer = await file.arrayBuffer();
  const { rows, errors } = parseGradeExcel(buffer);

  if (rows.length === 0) {
    return NextResponse.json({ error: "No valid rows found in the file.", details: errors }, { status: 400 });
  }

  const summary = {
    accountsCreated: 0,
    gradesCreated: 0,
    gradesUpdated: 0,
    emailsSent: 0,
    emailFailures: [] as string[],
    rowErrors: errors,
  };

  for (const row of rows) {
    // 1. Ensure the subject exists
    const subject = await prisma.subject.upsert({
      where: { code: row.subjectCode },
      update: {},
      create: { code: row.subjectCode },
    });

    // 2. Find or create the student account
    let student = await prisma.user.findUnique({ where: { studentId: row.studentId } });
    let tempPassword: string | null = null;

    if (!student) {
      const email = row.email && row.email.length > 0 ? row.email : buildStudentEmail(row.studentName);
      tempPassword = generateTempPassword();
      const passwordHash = await hashPassword(tempPassword);

      student = await prisma.user.create({
        data: {
          role: "STUDENT",
          studentId: row.studentId,
          fullName: row.studentName,
          email,
          passwordHash,
          mustChangePassword: true,
        },
      });
      summary.accountsCreated++;
    }

    // 3. Upsert the grade record (kept unpublished until the teacher publishes it)
    const existingGrade = await prisma.grade.findUnique({
      where: { studentId_subjectId: { studentId: student.id, subjectId: subject.id } },
    });

    await prisma.grade.upsert({
      where: { studentId_subjectId: { studentId: student.id, subjectId: subject.id } },
      update: { grade: row.grade, uploadedById: session.sub },
      create: {
        studentId: student.id,
        subjectId: subject.id,
        grade: row.grade,
        uploadedById: session.sub,
      },
    });
    existingGrade ? summary.gradesUpdated++ : summary.gradesCreated++;

    // 4. Email login credentials for newly-created accounts
    if (tempPassword) {
      try {
        await sendAccountCreatedEmail({
          to: student.email,
          fullName: student.fullName,
          studentId: student.studentId!,
          tempPassword,
        });
        await prisma.notification.create({
          data: { userId: student.id, type: "ACCOUNT_CREATED", message: "Your account was created." },
        });
        summary.emailsSent++;
      } catch (err) {
        summary.emailFailures.push(`${student.studentId} (${student.email}): ${(err as Error).message}`);
      }
    }
  }

  await prisma.accessLog.create({
    data: { userId: session.sub, action: "GRADE_UPLOAD", detail: `${rows.length} row(s) processed` },
  });

  return NextResponse.json(summary);
}
