import type { Metadata } from "next";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import TestCatalogueGrid from "@/components/home/TestCatalogueGrid";

export const metadata: Metadata = {
  title: "All Tests — LAL Pathology",
  description: "Browse diagnostic tests and packages offered by LAL Pathology.",
};

export default function TestsPage() {
  return <>
    <Navbar />
    <div className="pt-14">
      <div className="bg-blue-600 px-4 pb-14 pt-6 text-center sm:pb-16 sm:pt-8">
        <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-blue-200">Test Catalogue</p>
        <h1 className="mb-4 text-4xl font-semibold tracking-tight text-white">Available Tests</h1>
        <p className="mx-auto max-w-md text-sm text-blue-100">Browse diagnostic tests and packages. Home collection is available.</p>
      </div>
      <section className="px-4 py-16"><div className="mx-auto max-w-6xl"><TestCatalogueGrid /></div></section>
    </div>
    <Footer />
  </>;
}
