import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { sql } from "@/lib/db";
import { PAIRING_TTL_MS, generateCode, generateQrToken } from "@/lib/pairing";

export async function POST() {
  let lastError: unknown = null;

  for (let attempt = 0; attempt < 5; attempt++) {
    const code = generateCode();
    const qrToken = generateQrToken();
    const expiresAt = new Date(Date.now() + PAIRING_TTL_MS);

    try {
      const [row] = await sql`
        INSERT INTO pairing_requests (code, qr_token, expires_at)
        VALUES (${code}, ${qrToken}, ${expiresAt})
        RETURNING id, code, qr_token, expires_at
      `;

      const qrDataUrl = await QRCode.toDataURL(qrToken, { margin: 1, width: 320 });

      return NextResponse.json({
        id: row.id,
        code: row.code,
        qrToken: row.qr_token,
        expiresAt: row.expires_at,
        qrDataUrl,
      });
    } catch (err) {
      // Unique violation on code/qr_token collision - retry with new random values.
      lastError = err;
    }
  }

  console.error("Failed to create pairing request", lastError);
  return NextResponse.json({ error: "Could not create pairing request" }, { status: 500 });
}
