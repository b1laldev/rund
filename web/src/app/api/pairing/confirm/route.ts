import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { generateDeviceSecret } from "@/lib/pairing";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const token = typeof body?.token === "string" ? body.token.trim() : "";
  const deviceName = typeof body?.deviceName === "string" ? body.deviceName.slice(0, 120) : "Unknown device";

  if (!token) {
    return NextResponse.json({ error: "Missing token or code" }, { status: 400 });
  }

  const [claimed] = await sql`
    UPDATE pairing_requests
    SET status = 'paired'
    WHERE (code = ${token} OR qr_token = ${token})
      AND status = 'pending'
      AND expires_at > now()
    RETURNING id
  `;

  if (!claimed) {
    return NextResponse.json({ error: "Invalid or expired code" }, { status: 404 });
  }

  const secret = generateDeviceSecret();

  const [device] = await sql`
    INSERT INTO devices (name, secret)
    VALUES (${deviceName}, ${secret})
    RETURNING id
  `;

  await sql`
    UPDATE pairing_requests SET device_id = ${device.id} WHERE id = ${claimed.id}
  `;

  return NextResponse.json({ deviceId: device.id, deviceSecret: secret });
}
