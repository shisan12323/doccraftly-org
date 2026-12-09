import { getCfEnv, getFallbackStore } from "@/lib/d1";

export async function putArchiveObject(
  key: string,
  data: Uint8Array,
  contentType: string,
  filename?: string
): Promise<{ stored: boolean; key: string; backend: "r2" | "memory" }> {
  const env = await getCfEnv();
  const safeKey = key.replace(/^\/+/, "");
  const disposition = filename ? `attachment; filename="${filename.replace(/"/g, "")}"` : undefined;

  if (env.R2_BUCKET) {
    await env.R2_BUCKET.put(safeKey, data, {
      httpMetadata: {
        contentType,
        ...(disposition ? { contentDisposition: disposition } : {}),
      },
    });
    return { stored: true, key: safeKey, backend: "r2" };
  }

  const store = getFallbackStore();
  store.r2Objects.set(safeKey, { bytes: data, contentType, filename });
  return { stored: true, key: safeKey, backend: "memory" };
}

export async function getArchiveObject(key: string): Promise<{
  bytes: Uint8Array;
  contentType: string;
  contentDisposition?: string;
} | null> {
  const env = await getCfEnv();
  const safeKey = key.replace(/^\/+/, "");

  if (env.R2_BUCKET) {
    const obj = await env.R2_BUCKET.get(safeKey);
    if (!obj) return null;
    const buf = await obj.arrayBuffer();
    return {
      bytes: new Uint8Array(buf),
      contentType: obj.httpMetadata?.contentType || "application/octet-stream",
      contentDisposition: obj.httpMetadata?.contentDisposition,
    };
  }

  const store = getFallbackStore();
  const item = store.r2Objects.get(safeKey);
  if (!item) return null;
  return {
    bytes: item.bytes,
    contentType: item.contentType,
    contentDisposition: item.filename
      ? `attachment; filename="${item.filename.replace(/"/g, "")}"`
      : undefined,
  };
}
