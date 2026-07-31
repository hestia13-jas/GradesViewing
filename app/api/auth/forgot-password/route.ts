import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { generateTempPassword, hashPassword } from "@/lib/password";
import { sendPasswordResetEmail } from "@/lib/email";

const Schema = z.object({ identifier: z.string().min(1) });

export async function POST(req: NextRequest) {
  const parsed = Schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Student ID or email is required." }, { status: 400 });
  }

  const { identifier } = parsed.data;
  const user = await prisma.user.findFirst({
    where: { OR: [{ studentId: identifier }, { email: identifier.toLowerCase() }] },
  });

  // Always return a generic success message — never reveal whether an account exists.
  const genericResponse = NextResponse.json({
    ok: true,
    message: "If an account matches, a new temporary password has been emailed.",
  });

  if (!user || !user.isActive) return genericResponse;

  const tempPassword = generateTempPassword();
  const passwordHash = await hashPassword(tempPassword);

  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash, mustChangePassword: true },
  });

  await prisma.accessLog.create({ data: { userId: user.id, action: "PASSWORD_RESET_REQUESTED" } });

  await sendPasswordResetEmail({
    to: user.email,
    fullName: user.fullName,
    studentId: user.studentId ?? user.email,
    tempPassword,
  });

  return genericResponse;
}
