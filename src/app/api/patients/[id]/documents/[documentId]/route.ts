import { GridFSBucket, ObjectId } from "mongodb";
import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { getDb } from "@/lib/mongodb";

export const dynamic = "force-dynamic";
type Context = { params: Promise<{ id: string; documentId: string }> };

export async function GET(req: NextRequest, { params }: Context) {
  const auth = requireAuth(req, ["admin"]);
  if (auth.error) return auth.error;
  try {
    const { id, documentId } = await params;
    if (!ObjectId.isValid(documentId)) return NextResponse.json({ success: false, message: "Document not found" }, { status: 404 });
    const db = await getDb();
    const fileId = new ObjectId(documentId);
    const file = await db.collection("patient_documents.files").findOne({ _id: fileId, "metadata.patientId": id });
    if (!file) return NextResponse.json({ success: false, message: "Document not found" }, { status: 404 });
    const chunks: Buffer[] = [];
    for await (const chunk of new GridFSBucket(db, { bucketName: "patient_documents" }).openDownloadStream(fileId)) chunks.push(Buffer.from(chunk));
    const filename = String(file.metadata?.originalName || file.filename || "patient-document").replace(/[\r\n"\\]/g, "_");
    const disposition = req.nextUrl.searchParams.get("download") === "1" ? "attachment" : "inline";
    return new NextResponse(Buffer.concat(chunks), {
      headers: {
        "Content-Type": typeof file.contentType === "string" ? file.contentType : "application/octet-stream",
        "Content-Length": String(file.length),
        "Content-Disposition": `${disposition}; filename="${filename}"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("GET patient document", error);
    return NextResponse.json({ success: false, message: "Failed to retrieve patient document" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: Context) {
  const auth = requireAuth(req, ["admin"]);
  if (auth.error) return auth.error;
  try {
    const { id, documentId } = await params;
    if (!ObjectId.isValid(documentId)) return NextResponse.json({ success: false, message: "Document not found" }, { status: 404 });
    const db = await getDb();
    const fileId = new ObjectId(documentId);
    const file = await db.collection("patient_documents.files").findOne({ _id: fileId, "metadata.patientId": id }, { projection: { _id: 1 } });
    if (!file) return NextResponse.json({ success: false, message: "Document not found" }, { status: 404 });
    await new GridFSBucket(db, { bucketName: "patient_documents" }).delete(fileId);
    return NextResponse.json({ success: true, data: { id: documentId } });
  } catch (error) {
    console.error("DELETE patient document", error);
    return NextResponse.json({ success: false, message: "Failed to delete patient document" }, { status: 500 });
  }
}
