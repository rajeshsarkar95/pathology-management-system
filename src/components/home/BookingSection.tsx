"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { TIME_SLOTS } from "@/lib/utils";
import SectionHeader from "./SectionHeader";

interface BookingForm {
  patientName: string;
  phone: string;
  testType: string;
  collectionType: string;
  preferredDate: string;
  preferredTime: string;
  notes: string;
}

export default function BookingSection() {
  const [loading, setLoading] = useState(false);
  const [tests, setTests] = useState<Array<{ code: string; name: string; price: number; discount?: number }>>([]);
  const { register, handleSubmit, reset, formState: { errors } } = useForm<BookingForm>();

  useEffect(() => {
    fetch("/api/tests").then((response) => response.json()).then((json) => {
      if (json?.success && Array.isArray(json.data)) setTests(json.data);
    }).catch(() => {});
  }, []);

  const onSubmit = async (data: BookingForm) => {
    setLoading(true);
    try {
      const selectedTest = tests.find((test) => test.code === data.testType);
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, testCode: selectedTest?.code }),
      });
      if (res.ok) {
        toast.success("Appointment confirmed. We'll call you shortly.");
        reset();
      } else {
        toast.error("Failed to book. Please try again.");
      }
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section id="booking" className="bg-[#f6f7f9] py-20">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <SectionHeader
          eyebrow="Book"
          title="Schedule a test or a home collection"
          description="Same booking form and the same appointment request. Choose a test, a place, and a time."
        />
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="mt-10 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
        >
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label className="form-label" htmlFor="patientName">Patient name</label>
              <input
                id="patientName"
                {...register("patientName", { required: "Name is required" })}
                className="form-input"
                placeholder="Full name"
              />
              {errors.patientName && <p className="mt-1 text-xs text-red-600">{errors.patientName.message}</p>}
            </div>
            <div>
              <label className="form-label" htmlFor="phone">Phone number</label>
              <input
                id="phone"
                {...register("phone", { required: "Phone is required" })}
                className="form-input"
                placeholder="+91 98765 43210"
              />
              {errors.phone && <p className="mt-1 text-xs text-red-600">{errors.phone.message}</p>}
            </div>
            <div>
              <label className="form-label" htmlFor="testType">Test required</label>
              <select id="testType" {...register("testType", { required: true })} className="form-input">
                <option value="">Select an active test</option>
                {tests.map((test) => <option key={test.code} value={test.code}>{test.name} — ₹{Math.round(test.price * (1 - (test.discount || 0) / 100))}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label" htmlFor="collectionType">Collection type</label>
              <select id="collectionType" {...register("collectionType")} className="form-input">
                <option value="home">Home collection</option>
                <option value="lab">Visit lab — Dehradun</option>
                <option value="lab2">Visit lab — Rishikesh</option>
              </select>
            </div>
            <div>
              <label className="form-label" htmlFor="preferredDate">Preferred date</label>
              <input
                id="preferredDate"
                type="date"
                {...register("preferredDate", { required: "Date is required" })}
                className="form-input"
                min={new Date().toISOString().split("T")[0]}
              />
              {errors.preferredDate && <p className="mt-1 text-xs text-red-600">{errors.preferredDate.message}</p>}
            </div>
            <div>
              <label className="form-label" htmlFor="preferredTime">Preferred time</label>
              <select id="preferredTime" {...register("preferredTime")} className="form-input">
                {TIME_SLOTS.map((slot) => <option key={slot}>{slot}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="form-label" htmlFor="notes">Notes or address</label>
              <textarea
                id="notes"
                {...register("notes")}
                className="form-input resize-none"
                rows={3}
                placeholder="Full address for home collection, or any note for the lab"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="btn-primary mt-6 w-full py-3 disabled:opacity-60"
          >
            {loading ? "Booking…" : "Confirm appointment"}
          </button>
        </form>
      </div>
    </section>
  );
}
