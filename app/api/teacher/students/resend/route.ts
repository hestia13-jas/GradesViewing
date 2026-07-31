import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { generateTempPassword, hashPassword } from "@/lib/password";
import { sendPasswordResetEmail } from "@/lib/email";

const Schema = z.object({ studentId: z.string().min(1) });

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || (session.role !== "TEACHER" && session.role !== "ADMIN")) {
    return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  }

  const parsed = Schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "studentId is required." }, { status: 400 });

  const student = await prisma.user.findUnique({ where: { studentId: parsed.data.studentId } });
  if (!student || student.role !== "STUDENT") {
    return NextResponse.json({ error: "Student not found." }, { status: 404 });
  }

  const tempPassword = generateTempPassword();
  const passwordHash = await hashPassword(tempPassword);

  await prisma.user.update({
    where: { id: student.id },
    data: { passwordHash, mustChangePassword: true },
  });

  await sendPasswordResetEmail({
    to: student.email,
    fullName: student.fullName,
    studentId: student.studentId!,
    tempPassword,
  });

  await prisma.accessLog.create({
    data: { userId: session.sub, action: "CREDENTIALS_RESENT", detail: student.studentId! },
  });

  return NextResponse.json({ ok: true });
}
