import mongoose, { Document, Schema } from "mongoose";

export interface IReport extends Document {
  reportId: string;
  patientId: string;
  patientName: string;
  testName: string;
  testCode?: string;
  testCategory: string;
  status: "pending" | "processing" | "completed";
  collectionDate: string;
  reportDate?: string;
  doctor: string;
  parameters?: Array<{
    name: string;
    value: string;
    unit: string;
    normalRange: string;
    status: "normal" | "high" | "low";
    critical?: boolean;
    percentile?: number;
  }>;
  pdfUrl?: string;
  notes?: string;
  branch?: string;
  amount?: number;
  paidAmount?: number;
  paymentStatus?: "paid" | "partial" | "pending";
  paymentMethod?: "UPI" | "Cash" | "Card" | "Corporate";
  approved?: boolean;
  approvedBy?: string;
  approvedAt?: Date;
  delivered?: boolean;
  deliveredAt?: Date;
  rejected?: boolean;
  rejectionReason?: string;
  createdAt: Date;
  updatedAt?: Date;
}

const ParameterSchema = new Schema({
  name: String,
  value: String,
  unit: String,
  normalRange: String,
  status: { type: String, enum: ["normal", "high", "low"], default: "normal" },
  critical: { type: Boolean, default: false },
  percentile: Number,
});

const ReportSchema = new Schema<IReport>(
  {
    reportId: { type: String, unique: true, required: true },
    patientId: { type: String, required: true, index: true },
    patientName: { type: String, required: true },
    testName: { type: String, required: true },
    testCode: { type: String, trim: true, index: true },
    testCategory: { type: String, required: true },
    status: { type: String, enum: ["pending", "processing", "completed"], default: "pending", index: true },
    collectionDate: { type: String, required: true, index: true },
    reportDate: String,
    doctor: { type: String, default: "Pending" },
    parameters: [ParameterSchema],
    pdfUrl: String,
    notes: String,
    branch: { type: String, default: "Dehradun Main Lab", index: true },
    amount: { type: Number, default: 0 },
    paidAmount: { type: Number, default: 0 },
    paymentStatus: { type: String, enum: ["paid", "partial", "pending"], default: "paid" },
    paymentMethod: { type: String, enum: ["UPI", "Cash", "Card", "Corporate"], default: "UPI" },
    approved: { type: Boolean, default: false },
    approvedBy: String,
    approvedAt: Date,
    delivered: { type: Boolean, default: false },
    deliveredAt: Date,
    rejected: { type: Boolean, default: false },
    rejectionReason: String,
  },
  { timestamps: true }
);

ReportSchema.index({ createdAt: -1 });

export const Report =
  mongoose.models.Report || mongoose.model<IReport>("Report", ReportSchema);
