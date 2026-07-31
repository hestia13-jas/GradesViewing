import * as XLSX from "xlsx";
import { z } from "zod";

// Matches the sample format in the project spec:
// Student ID | Student Name | Email | Subject | Grade
const RowSchema = z.object({
  "Student ID": z.union([z.string(), z.number()]),
  "Student Name": z.string().min(1),
  Email: z.string().email().optional().or(z.literal("")).optional(),
  Subject: z.string().min(1),
  Grade: z.union([z.string(), z.number()]),
});

export type ParsedGradeRow = {
  studentId: string;
  studentName: string;
  email?: string;
  subjectCode: string;
  grade: string;
  rowNumber: number;
};

export type ParseResult = {
  rows: ParsedGradeRow[];
  errors: { row: number; message: string }[];
};

export function parseGradeExcel(buffer: ArrayBuffer): ParseResult {
  const workbook = XLSX.read(buffer, { type: "array" });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const raw = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });

  const rows: ParsedGradeRow[] = [];
  const errors: { row: number; message: string }[] = [];

  raw.forEach((record, idx) => {
    const rowNumber = idx + 2; // +1 for header, +1 for 1-index
    const result = RowSchema.safeParse(record);
    if (!result.success) {
      errors.push({
        row: rowNumber,
        message: result.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "),
      });
      return;
    }
    const data = result.data;
    rows.push({
      studentId: String(data["Student ID"]).trim(),
      studentName: String(data["Student Name"]).trim(),
      email: data.Email ? String(data.Email).trim() : undefined,
      subjectCode: String(data.Subject).trim(),
      grade: String(data.Grade).trim(),
      rowNumber,
    });
  });

  return { rows, errors };
}
