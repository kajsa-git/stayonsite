// This module only runs on the creator's device. Do not retain directory
// permissions, enumerate the folder, send local files or replace earlier copies.
export class BackupError extends Error {
  constructor(readonly kind: "download" | "conflict" | "readback") { super(kind); }
}

async function checksum(buffer: ArrayBuffer) {
  const hash = await crypto.subtle.digest("SHA-256", buffer);
  return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, "0")).join("");
}

async function findFile(folder: FileSystemDirectoryHandle, name: string) {
  try { return await folder.getFileHandle(name); }
  catch (error) {
    if ((error instanceof DOMException || error instanceof Error) && error.name === "NotFoundError") return null;
    throw error;
  }
}

export async function saveArchive(folder: FileSystemDirectoryHandle, id: string, signal: AbortSignal) {
  signal.throwIfAborted();
  if (!/^[\w-]{21}$/.test(id)) throw new BackupError("download");
  const response = await fetch("/api/crm/contracts?id=" + id + "&file=archive", {
    cache: "no-store", mode: "same-origin", redirect: "error", signal,
  });
  const hash = response.headers.get("X-Archive-SHA256");
  if (response.status !== 200 || response.headers.get("Content-Type")?.split(";")[0] !== "application/zip" ||
      response.headers.get("X-Contract-Id") !== id || !hash || !/^[a-f0-9]{64}$/.test(hash)) {
    throw new BackupError("download");
  }
  const bytes = await response.arrayBuffer();
  if (!bytes.byteLength || await checksum(bytes) !== hash) throw new BackupError("download");
  signal.throwIfAborted();

  const matches = async (handle: FileSystemFileHandle) => {
    const file = await handle.getFile();
    return file.size === bytes.byteLength && await checksum(await file.arrayBuffer()) === hash;
  };
  const name = "StayOnSite-" + id + ".zip";
  const previous = await findFile(folder, name);
  if (previous) {
    if (!await matches(previous)) throw new BackupError("conflict");
    return "existing" as const;
  }

  // Finish a file already in progress even if the user stops the batch.
  signal.throwIfAborted();
  const handle = await folder.getFileHandle(name, { create: true });
  const writer = await handle.createWritable({ mode: "exclusive" } as FileSystemCreateWritableOptions);
  try {
    // A concurrent writer may have created the file since our first check.
    if ((await handle.getFile()).size !== 0) throw new BackupError("conflict");
    await writer.write(bytes);
    await writer.close();
  } catch (error) {
    await writer.abort().catch(() => undefined);
    throw error;
  }
  if (!await matches(handle)) throw new BackupError("readback");
  return "saved" as const;
}
