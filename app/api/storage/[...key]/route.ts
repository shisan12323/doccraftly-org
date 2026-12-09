import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getArchiveObject } from "@/lib/r2";

export async function GET(
  _request: Request,
  context: { params: Promise<{ key: string[] }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }

    const { key: keySegments } = await context.params;
    const key = (keySegments || []).join("/");

    // Enforce tenant isolation: users can only download keys prefixed with their own user.id
    if (!key || !key.startsWith(`${user.id}/`) || key.includes("..")) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const obj = await getArchiveObject(key);
    if (!obj) {
      return NextResponse.json({ error: "File not found." }, { status: 404 });
    }

    const headers = new Headers();
    headers.set("Content-Type", obj.contentType);
    headers.set("Cache-Control", "private, max-age=300");
    if (obj.contentDisposition) {
      headers.set("Content-Disposition", obj.contentDisposition);
    }

    return new NextResponse(Buffer.from(obj.bytes), { status: 200, headers });
  } catch {
    return NextResponse.json({ error: "Storage read failed." }, { status: 500 });
  }
}
