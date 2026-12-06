import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { User } from "@/lib/models/User";
import { extractTokenFromHeader, verifyToken } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const headerToken = extractTokenFromHeader(req.headers.get("authorization"));
    const cookieToken = req.cookies.get("token")?.value ?? null;
    const token = headerToken || cookieToken;

    if (!token) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const payload = verifyToken(token);
    await connectDB();

    const user = await User.findById(payload.userId)
      .select("_id name email phone role patientId")
      .lean();

    if (!user) {
      return NextResponse.json({ success: false, message: "User not found" }, { status: 401 });
    }

    return NextResponse.json({ success: true, data: { user } });
  } catch {
    return NextResponse.json({ success: false, message: "Invalid or expired session" }, { status: 401 });
  }
}
