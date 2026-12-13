import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  void request;
  return NextResponse.next();
}
