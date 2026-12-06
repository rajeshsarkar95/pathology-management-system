import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { User } from "@/lib/models/User";
import { signToken } from "@/lib/auth";
import { generatePatientId } from "@/lib/utils";

const VALID_GENDERS = new Set(["male", "female", "other"]);

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { success: false, message: "Invalid request body" },
        { status: 400 }
      );
    }

    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const dateOfBirth =
      typeof body.dateOfBirth === "string" && body.dateOfBirth.trim()
        ? body.dateOfBirth.trim()
        : undefined;
    const rawGender =
      typeof body.gender === "string" && body.gender.trim()
        ? body.gender.trim().toLowerCase()
        : undefined;

    if (!name || !email || !phone || !password) {
      return NextResponse.json(
        { success: false, message: "All required fields must be provided" },
        { status: 400 }
      );
    }
    if (password.length < 6) {
      return NextResponse.json(
        { success: false, message: "Password must be at least 6 characters" },
        { status: 400 }
      );
    }
    if (rawGender && !VALID_GENDERS.has(rawGender)) {
      return NextResponse.json(
        { success: false, message: "Invalid gender value" },
        { status: 400 }
      );
    }

    await connectDB();

    const existingUser = await User.findOne({ $or: [{ email }, { phone }] });
    if (existingUser) {
      return NextResponse.json(
        { success: false, message: "User with this email or phone already exists" },
        { status: 409 }
      );
    }

    let patientId = generatePatientId();
    for (let i = 0; i < 5; i++) {
      const taken = await User.exists({ patientId });
      if (!taken) break;
      patientId = generatePatientId();
    }

    const user = await User.create({
      name,
      email,
      phone,
      password,
      dateOfBirth,
      gender: rawGender,
      patientId,
      role: "patient",
    });

    const token = signToken({
      userId: user._id.toString(),
      role: user.role,
      patientId: user.patientId,
    });

    return NextResponse.json(
      {
        success: true,
        data: {
          token,
          user: {
            _id: user._id,
            name: user.name,
            email: user.email,
            phone: user.phone,
            role: user.role,
            patientId: user.patientId,
          },
        },
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    console.error("Register error:", error);
    if (error instanceof mongoose.Error.ValidationError) {
      const firstErr = Object.values(error.errors)[0]?.message || "Validation failed";
      return NextResponse.json({ success: false, message: firstErr }, { status: 400 });
    }
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: number }).code === 11000
    ) {
      return NextResponse.json(
        { success: false, message: "User with this email or phone already exists" },
        { status: 409 }
      );
    }
    return NextResponse.json({ success: false, message: "Server error" }, { status: 500 });
  }
}
