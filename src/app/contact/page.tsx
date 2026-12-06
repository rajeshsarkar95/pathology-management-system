import type { Metadata } from "next";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import ContactForm from "./ContactForm";
import { MapPin, Phone, Mail, Clock } from "lucide-react";

export const metadata: Metadata = {
  title: "Contact Us — LAL Pathology",
  description: "Find our diagnostic centres in Dehradun, Rishikesh, Roorkee. Book appointments, get directions, or reach our team.",
};

const branches = ["Rajpur Road, Dehradun (Main)", "Haridwar Road, Rishikesh", "Civil Lines, Roorkee", "New Tehri, Tehri Garhwal"];

export default function ContactPage() {
  return (
    <>
      <Navbar />
      <div className="pt-14">
        {/* Hero */}
        <div className="bg-gradient-to-br from-indigo-950 via-indigo-900 to-indigo-700 px-4 pb-16 pt-6 text-center sm:pb-20 sm:pt-8">
          <p className="text-blue-400 text-xs font-semibold uppercase tracking-widest mb-3">Get in Touch</p>
          <h1 className="mb-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Contact & Locations</h1>
          <p className="text-slate-400 text-sm">Visit us, call us, or send a message — we respond within 2 hours.</p>
        </div>

        <section className="bg-slate-50 px-4 py-12 sm:px-6 sm:py-16">
          <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-2 lg:gap-10">
            {/* Info */}
            <div>
              <div className="mb-6 grid gap-3 sm:grid-cols-2">
                {[
                  { icon: MapPin, title: "Main Laboratory", detail: "45-A, Rajpur Road, Near Clock Tower,\nDehradun, Uttarakhand – 248001" },
                  { icon: Phone, title: "Phone & WhatsApp", detail: "+91 135 2650 400\n+91 98970 45632 (WhatsApp)" },
                  { icon: Mail, title: "Email", detail: "reports@lalpathology.in\nsupport@lalpathology.in" },
                  { icon: Clock, title: "Lab Hours", detail: "Mon–Sat: 6:00 AM – 8:00 PM\nSunday: 7:00 AM – 1:00 PM" },
                ].map(({ icon: Icon, title, detail }) => (
                  <div key={title} className="flex gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
                    <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-indigo-50">
                      <Icon className="h-5 w-5 text-indigo-600" />
                    </div>
                    <div>
                      <p className="font-semibold text-slate-800 text-sm mb-1">{title}</p>
                      <p className="text-slate-500 text-sm whitespace-pre-line leading-relaxed">{detail}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
                <p className="font-semibold text-blue-700 text-sm mb-3">🏥 All Branch Centres</p>
                <ul className="space-y-1.5">
                  {branches.map(b => (
                    <li key={b} className="text-sm text-slate-600 flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-400 flex-shrink-0" />
                      {b}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Right: Map + Form */}
            <div>
              {/* Map placeholder */}
              <div className="mb-5 flex h-56 items-center justify-center rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 via-white to-slate-100 shadow-sm">
                <div className="text-center">
                  <p className="text-4xl mb-2">📍</p>
                  <p className="font-semibold text-slate-700 text-sm">LAL Pathology — Dehradun</p>
                  <p className="text-slate-400 text-xs mt-1">45-A, Rajpur Road, Dehradun</p>
                  <a
                    href="https://maps.google.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block mt-3 btn-primary py-1.5 px-4 text-xs rounded-lg no-underline"
                  >
                    Open in Maps →
                  </a>
                </div>
              </div>

              {/* Contact form */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card sm:p-6">
                <h3 className="font-semibold text-slate-800 mb-4">Send us a Message</h3>
                <ContactForm />
              </div>
            </div>
          </div>
        </section>
      </div>
      <Footer />
    </>
  );
}
