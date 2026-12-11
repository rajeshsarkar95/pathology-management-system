import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Doctor } from "@/lib/models/DoctorModel";
import { requireAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = requireAuth(req, ["admin"]);
  if (auth.error) return auth.error;

  try {
    await connectDB();
    const { searchParams } = req.nextUrl;
    const search = (searchParams.get("search") || "").trim();
    const specialty = (searchParams.get("specialty") || "").trim();
    const sortBy = searchParams.get("sortBy") || "createdAt";
    const sortOrder = searchParams.get("sortOrder") === "asc" ? 1 : -1;

    const query: Record<string, unknown> = { archivedAt: null };
    if (searchParams.get("active") === "true") query.isActive = true;
    if (searchParams.get("active") === "false") query.isActive = false;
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

    const limit = Math.min(200, Math.max(1, Number(searchParams.get("limit")) || 200));
    const doctors = await Doctor.find(query).select("-password -bankDetails -registrationCertificate.dataUrl -identityProof.dataUrl -documents.dataUrl -signature.dataUrl -stamp.dataUrl")
      .sort({ [sortField]: sortOrder })
      .limit(limit)
      .lean();

    return NextResponse.json({
      success: true,
      data: doctors,
      meta: { total: doctors.length, limit },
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
  const auth = requireAuth(req, ["admin"]);
  if (auth.error) return auth.error;

  try {
    await connectDB();
    const body = await req.json();
    const required = ["firstName", "phone", "email", "licenseNumber", "specialty", "joiningDate"];
    if (required.some((key) => typeof body[key] !== "string" || !body[key].trim())) {
      return NextResponse.json({ success: false, message: "First name, phone, email, license, specialty and joining date are required." }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email) || !/^\+?[0-9\s()-]{7,20}$/.test(body.phone)) {
      return NextResponse.json({ success: false, message: "Enter a valid email and phone number." }, { status: 400 });
    }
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
    const allowed = ["firstName", "lastName", "gender", "phone", "email", "licenseNumber", "medicalCouncilName", "qualification", "qualifications", "specialty", "experience", "availableDays", "joiningDate", "registrationNumber", "clinicName", "clinicAddress", "city", "state", "country", "pincode", "visitingHours", "consultationTimings", "notes"];
    const input = Object.fromEntries(allowed.filter((key) => Object.hasOwn(body, key)).map((key) => [key, body[key]]));
    const doctor = await Doctor.create(input);
    return NextResponse.json({ success: true, data: doctor }, { status: 201 });
  } catch (error: unknown) {
    console.error("[POST /api/doctors]", error);
    const duplicate = (error as { code?: number })?.code === 11000;
    const message = duplicate ? "A doctor with this email or license number already exists." : error instanceof Error ? error.message : "Failed to create doctor.";
    return NextResponse.json({ success: false, message }, { status: duplicate ? 409 : 400 });
  }
}
