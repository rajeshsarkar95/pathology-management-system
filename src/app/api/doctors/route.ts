import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Doctor } from "@/lib/models/DoctorModel";
import { requireAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = requireAuth(req);
  if (auth.error) return auth.error;

  try {
    await connectDB();
    const { searchParams } = req.nextUrl;
    const search = (searchParams.get("search") || "").trim();
    const specialty = (searchParams.get("specialty") || "").trim();
    const sortBy = searchParams.get("sortBy") || "createdAt";
    const sortOrder = searchParams.get("sortOrder") === "asc" ? 1 : -1;

    const query: Record<string, unknown> = {};
    if (specialty && specialty !== "all") query.specialty = specialty;
    if (search) {
      const rx = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
      query.$or = [
        { firstName: rx },
        { lastName: rx },
        { email: rx },
        { specialty: rx },
        { licenseNumber: rx },
      ];
    }

    const allowedSort = new Set(["createdAt", "firstName", "experience", "specialty"]);
    const sortField = allowedSort.has(sortBy) ? sortBy : "createdAt";

    const doctors = await Doctor.find(query)
      .sort({ [sortField]: sortOrder })
      .lean();

    return NextResponse.json({
      success: true,
      data: doctors,
      meta: { total: doctors.length },
    });
  } catch (error) {
    console.error("[GET /api/doctors]", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch doctors." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const auth = requireAuth(req);
  if (auth.error) return auth.error;

  try {
    await connectDB();
    const body = await req.json();
    const existing = await Doctor.findOne({
      $or: [{ email: body.email }, { licenseNumber: body.licenseNumber }],
    });
    if (existing) {
      const field = existing.email === body.email ? "email" : "licenseNumber";
      return NextResponse.json(
        { success: false, message: `A doctor with this ${field} already exists.` },
        { status: 409 }
      );
    }
    const doctor = await Doctor.create(body);
    return NextResponse.json({ success: true, data: doctor }, { status: 201 });
  } catch (error: unknown) {
    console.error("[POST /api/doctors]", error);
    const message = error instanceof Error ? error.message : "Failed to create doctor.";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
