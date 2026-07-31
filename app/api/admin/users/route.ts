import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { generateTempPassword, hashPassword } from "@/lib/password";
import { sendAccountCreatedEmail } from "@/lib/email";

async function requireAdmin() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return null;
  return session;
}

export async function GET() {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: "Not authorized." }, { status: 403 });

  const users = await prisma.user.findMany({
    select: {
      id: true,
      role: true,
      fullName: true,
      email: true,
      studentId: true,
      isActive: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ users });
}

const CreateSchema = z.object({
  role: z.enum(["ADMIN", "TEACHER"]),
  fullName: z.string().min(1),
  email: z.string().email(),
});

export async function POST(req: NextRequest) {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: "Not authorized." }, { status: 403 });

  const parsed = CreateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input." }, { status: 400 });

  const { role, fullName, email } = parsed.data;

  const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (existing) return NextResponse.json({ error: "Email already in use." }, { status: 409 });

  const tempPassword = generateTempPassword();
  const passwordHash = await hashPassword(tempPassword);

  const user = await prisma.user.create({
    data: { role, fullName, email: email.toLowerCase(), passwordHash, mustChangePassword: true },
  });

  await sendAccountCreatedEmail({
    to: user.email,
    fullName: user.fullName,
    studentId: user.email, // teachers/admins log in with email, shown here for clarity in the email body
    tempPassword,
  });

  await prisma.accessLog.create({
    data: { userId: session.sub, action: "USER_CREATED", detail: `${role}:${email}` },
  });

  return NextResponse.json({ user: { id: user.id, role: user.role, email: user.email } });
}

const DeactivateSchema = z.object({ userId: z.string(), isActive: z.boolean() });

export async function PATCH(req: NextRequest) {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: "Not authorized." }, { status: 403 });

  const parsed = DeactivateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input." }, { status: 400 });

  const user = await prisma.user.update({
    where: { id: parsed.data.userId },
    data: { isActive: parsed.data.isActive },
  });

  await prisma.accessLog.create({
    data: {
      userId: session.sub,
      action: parsed.data.isActive ? "USER_REACTIVATED" : "USER_DEACTIVATED",
      detail: user.email,
    },
  });

  return NextResponse.json({ ok: true });
}
