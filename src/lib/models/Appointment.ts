import mongoose, { Document, Schema } from "mongoose";

export interface IAppointment extends Document {
  patientName: string;
  phone: string;
  email?: string;
  testType: string;
  testCode?: string;
  collectionType: "home" | "lab" | "lab2";
  preferredDate: string;
  preferredTime: string;
  address?: string;
  notes?: string;
  status: "booked" | "confirmed" | "completed" | "cancelled";
  branch?: string;
  amount?: number;
  paidAmount?: number;
  paymentStatus?: "paid" | "pending";
  createdAt: Date;
}

const AppointmentSchema = new Schema<IAppointment>(
  {
    patientName:{type:String,required:true},
    phone:{type:String,required:true},
    email:String,
    testType:{type:String,required:true },
    testCode:{type:String,trim:true,index:true},
    collectionType:{type:String,enum:["home","lab","lab2"],default:"home"},
    preferredDate:{type:String,required:true,index:true},
    preferredTime:{type:String,required:true},
    address:String,
    notes:String,
    status:{type:String,enum:["booked","confirmed","completed","cancelled"],default:"booked",index:true},
    branch:{type:String,default:"Dehradun Main Lab"},
    amount:{type:Number,default:0},
    paidAmount:{type:Number,default:0},
    paymentStatus:{type:String,enum:["paid","pending"],default:"pending"},
  },
  {timestamps:true}
);
export const Appointment =
  mongoose.models.Appointment ||
  mongoose.model<IAppointment>("Appointment", AppointmentSchema);
