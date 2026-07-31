import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import { createSession } from "@/lib/auth";

const LoginSchema = z.object({
  identifier: z.string().min(1), // Student ID for students, email for teacher/admin
  password: z.string().min(1),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = LoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Student ID/Email and password are required." }, { status: 400 });
  }

  const { identifier, password } = parsed.data;

  const user = await prisma.user.findFirst({
    where: {
      OR: [{ studentId: identifier }, { email: identifier.toLowerCase() }],
    },
  });

  if (!user || !user.isActive) {
    return NextResponse.json({ error: "Invalid credentials." }, { status: 401 });
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    return NextResponse.json({ error: "Invalid credentials." }, { status: 401 });
  }

  await createSession({
    sub: user.id,
    role: user.role,
    email: user.email,
    fullName: user.fullName,
    mustChangePassword: user.mustChangePassword,
  });

  await prisma.accessLog.create({
    data: { userId: user.id, action: "LOGIN" },
  });

  return NextResponse.json({
    role: user.role,
    mustChangePassword: user.mustChangePassword,
  });
}
