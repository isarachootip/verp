import { NextRequest, NextResponse } from "next/server";
import { getLoanById, updateLoan, deleteLoan } from "@/lib/repo-store";

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const loan = getLoanById(id);
  if (!loan) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ loan });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();
  const loan = updateLoan(id, body);
  if (!loan) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ loan });
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ok = deleteLoan(id);
  if (!ok) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ success: true });
}
