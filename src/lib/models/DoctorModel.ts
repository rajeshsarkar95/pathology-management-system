import mongoose, { Document, Schema } from "mongoose";
import bcrypt from "bcryptjs";
import { nextSequence } from "../mongodb";

export const DOCTOR_SPECIALTIES = [
  "Pathology",
  "Hematology",
  "Biochemistry",
  "Microbiology",
  "Cardiology",
  "Dermatology",
  "Neurology",
  "Orthopedics",
  "Pediatrics",
  "Psychiatry",
  "Radiology",
  "General Practice",
  "Oncology",
  "Gynecology",
] as const;

export const DOCTOR_WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
export const VERIFICATION_STATUSES = ["Pending", "Verified", "Rejected"] as const;
export const AVATAR_COLORS = ["blue", "violet", "emerald", "rose", "amber"] as const;

export interface DoctorDocumentFile {
  documentId?: string;
  title?: string;
  name: string;
  mimeType: string;
  size: number;
  dataUrl: string;
  uploadedAt?: string;
}

export interface DoctorIdentityProof extends DoctorDocumentFile {
  docType?: string;
  docNumber?: string;
}

export interface IDoctor extends Document {
  doctorId: string;
  profilePhoto?: string;
  fullName: string;
  firstName: string;
  lastName: string;
  guardianName?: string;
  gender: "Male" | "Female" | "Other";
  dateOfBirth?: string;
  phone: string;
  alternatePhone?: string;
  email: string;
  password?: string;
  licenseNumber: string;
  medicalCouncilName?: string;
  qualification?: string;
  specialty: (typeof DOCTOR_SPECIALTIES)[number];
  subSpecialization?: string;
  experience: number;
  designation?: string;
  clinicName?: string;
  clinicAddress?: string;
  residentialAddress?: string;
  city?: string;
  state?: string;
  country?: string;
  pincode?: string;
  visitingHours?: string;
  availableDays: (typeof DOCTOR_WEEKDAYS)[number][];
  consultationTimings?: string;
  joiningDate: string;
  notes?: string;
  qualifications?: Array<{ degree: string; institution?: string; year?: number }>;
  registrationNumber?: string;
  bankDetails?: { accountHolder?: string; accountNumber?: string; ifsc?: string; bankName?: string };
  signature?: DoctorDocumentFile;
  stamp?: DoctorDocumentFile;
  archivedAt?: Date;
  registrationCertificate?: DoctorDocumentFile;
  identityProof?: DoctorIdentityProof;
  documents?: DoctorDocumentFile[];
  verificationStatus: (typeof VERIFICATION_STATUSES)[number];
  verificationRemarks?: string;
  verifiedAt?: Date;
  isActive: boolean;
  avatarColor: (typeof AVATAR_COLORS)[number];
  createdAt: Date;
  updatedAt: Date;
}

const DocumentFileSchema = new Schema(
  {
    documentId: { type: String, trim: true, default: "" },
    title: { type: String, trim: true, default: "" },
    name: { type: String, trim: true, default: "" },
    mimeType: { type: String, trim: true, default: "" },
    size: { type: Number, default: 0 },
    dataUrl: { type: String, default: "" },
    uploadedAt: { type: String, default: "" },
  },
  { _id: false }
);

const IdentityProofSchema = new Schema(
  {
    docType: { type: String, trim: true, default: "" },
    docNumber: { type: String, trim: true, default: "" },
    name: { type: String, trim: true, default: "" },
    mimeType: { type: String, trim: true, default: "" },
    size: { type: Number, default: 0 },
    dataUrl: { type: String, default: "" },
    uploadedAt: { type: String, default: "" },
  },
  { _id: false }
);

const DoctorSchema = new Schema<IDoctor>(
  {
    doctorId: { type: String, unique: true, sparse: true, index: true },
    profilePhoto: { type: String, default: "" },
    fullName: { type: String, trim: true, default: "" },
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, default: "", trim: true },
    guardianName: { type: String, trim: true, default: "" },
    gender: { type: String, enum: ["Male", "Female", "Other"], default: "Male" },
    dateOfBirth: { type: String, default: "" },
    phone: { type: String, required: true, trim: true },
    alternatePhone: { type: String, trim: true, default: "" },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, select: false },
    licenseNumber: { type: String, required: true, unique: true, trim: true },
    medicalCouncilName: { type: String, trim: true, default: "" },
    qualification: { type: String, trim: true, default: "" },
    specialty: {
      type: String,
      required: true,
      enum: DOCTOR_SPECIALTIES,
    },
    subSpecialization: { type: String, trim: true, default: "" },
    experience: { type: Number, required: true, min: 0, max: 60, default: 0 },
    designation: { type: String, trim: true, default: "" },
    clinicName: { type: String, trim: true, default: "" },
    clinicAddress: { type: String, trim: true, default: "" },
    residentialAddress: { type: String, trim: true, default: "" },
    city: { type: String, trim: true, default: "" },
    state: { type: String, trim: true, default: "" },
    country: { type: String, trim: true, default: "India" },
    pincode: { type: String, trim: true, default: "" },
    visitingHours: { type: String, trim: true, default: "" },
    availableDays: {
      type: [String],
      enum: DOCTOR_WEEKDAYS,
      default: [],
    },
    consultationTimings: { type: String, trim: true, default: "" },
    joiningDate: { type: String, required: true },
    notes: { type: String, trim: true, default: "" },
    qualifications: { type: [{ degree: { type: String, required: true, trim: true }, institution: { type: String, trim: true }, year: { type: Number, min: 1950, max: 2100 } }], default: [] },
    registrationNumber: { type: String, trim: true, default: "", index: true },
    bankDetails: {
      accountHolder: { type: String, trim: true, default: "" },
      accountNumber: { type: String, trim: true, default: "" },
      ifsc: { type: String, trim: true, uppercase: true, default: "" },
      bankName: { type: String, trim: true, default: "" },
    },
    signature: { type: DocumentFileSchema, default: undefined },
    stamp: { type: DocumentFileSchema, default: undefined },
    archivedAt: { type: Date, default: null, index: true },
    registrationCertificate: { type: DocumentFileSchema, default: undefined },
    identityProof: { type: IdentityProofSchema, default: undefined },
    documents: { type: [DocumentFileSchema], default: [] },
    verificationStatus: {
      type: String,
      enum: VERIFICATION_STATUSES,
      default: "Pending",
      index: true,
    },
    verificationRemarks: { type: String, trim: true, default: "" },
    verifiedAt: { type: Date },
    isActive: { type: Boolean, default: true, index: true },
    avatarColor: {
      type: String,
      enum: AVATAR_COLORS,
      default: "blue",
    },
  },
  { timestamps: true }
);

DoctorSchema.index({ firstName: 1, lastName: 1 });
DoctorSchema.index({ specialty: 1, isActive: 1 });
DoctorSchema.pre("validate", async function () {
  if (!this.doctorId && this.isNew) {
    const sequence = await nextSequence("doctors");
    this.doctorId = `DOC-${String(sequence).padStart(6, "0")}`;
  }
});

DoctorSchema.pre("save", async function () {
  if (!this.fullName) {
    this.fullName = `${this.firstName} ${this.lastName}`.trim();
  }
  if (this.isModified("password") && this.password) {
    this.password = await bcrypt.hash(this.password, 12);
  }
});

export const Doctor =
  mongoose.models.Doctor || mongoose.model<IDoctor>("Doctor", DoctorSchema);

export interface IDoctorSpecialization extends Document {
  name: string;
  description?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
const DoctorSpecializationSchema = new Schema<IDoctorSpecialization>({
  name: { type: String, required: true, trim: true, unique: true, maxlength: 100 },
  description: { type: String, trim: true, maxlength: 500, default: "" },
  isActive: { type: Boolean, default: true, index: true },
}, { timestamps: true });

export const DoctorSpecialization = mongoose.models.DoctorSpecialization || mongoose.model<IDoctorSpecialization>("DoctorSpecialization", DoctorSpecializationSchema);
