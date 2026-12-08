import { NextResponse } from "next/server";
import { sql } from "@/lib/db";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const [row] = await sql`
    SELECT status, expires_at FROM pairing_requests WHERE id = ${id}
  `;

  if (!row) {
    return NextResponse.json({ status: "not_found" }, { status: 404 });
  }

  if (row.status === "pending" && new Date(row.expires_at) < new Date()) {
    return NextResponse.json({ status: "expired" });
  }

  return NextResponse.json({ status: row.status });
}
