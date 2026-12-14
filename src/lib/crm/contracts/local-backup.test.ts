import { createHash, webcrypto } from "node:crypto";
import { strToU8, zipSync } from "fflate";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { saveArchive } from "./local-backup";

const id = "Abcd_1234-Efgh_5678-I";
const filename = `StayOnSite-${id}.zip`;
const archive = new Uint8Array(zipSync({
  "original.pdf": new Uint8Array(strToU8("%PDF-1.7\nOriginal")),
  "signerat.pdf": new Uint8Array(strToU8("%PDF-1.7\nSignerat")),
  "signeringshistorik.txt": new Uint8Array(strToU8("Testavtal")),
}, { level: 0, mtime: new Date(2000, 0, 1) }));
const sha256 = createHash("sha256").update(archive).digest("hex");
const altered = archive.slice();
altered[50] ^= 1; // Same length, different contents.

function response(headers: Record<string, string> = {}) {
  return new Response(archive, {
    headers: {
      "Content-Type": "application/zip",
      "X-Contract-Id": id,
      "X-Archive-SHA256": sha256,
      ...headers,
    },
  });
}

const request = vi.fn<(input: RequestInfo | URL, init?: RequestInit) => Promise<Response>>();

// Model staged writes. Reads see only the bytes committed by close().
function directory(initial?: Uint8Array) {
  let bytes = initial?.slice();
  let staged: Uint8Array<ArrayBuffer>;
  const write = vi.fn(async (value: ArrayBuffer) => { staged = new Uint8Array(value).slice(); });
  const close = vi.fn(async () => { bytes = staged; });
  const abort = vi.fn(async () => {});
  const createWritable = vi.fn(async () => ({ write, close, abort }));
  const getFile = vi.fn(async () => {
    const snapshot = bytes!.slice();
    return { size: snapshot.length, arrayBuffer: async () => snapshot.buffer };
  });
  const getFileHandle = vi.fn(async (name: string, options?: { create?: boolean }) => {
    if (name !== filename) throw new Error("Unexpected filename");
    if (!bytes && !options?.create) throw new DOMException("Missing file", "NotFoundError");
    bytes ??= new Uint8Array();
    return { getFile, createWritable };
  });
  const folder = { getFileHandle } as unknown as FileSystemDirectoryHandle;
  const run = (signal = new AbortController().signal) => saveArchive(folder, id, signal);
  return { folder, run, contents: () => bytes, getFileHandle, getFile, createWritable, write, close, abort };
}

beforeEach(() => {
  vi.stubGlobal("crypto", webcrypto);
  vi.stubGlobal("fetch", request.mockImplementation(async () => response()));
});
afterEach(() => {
  vi.unstubAllGlobals();
  request.mockReset();
});

describe("local contract backup", () => {
  it("checks the filename before creating, writes the ZIP, closes and reads back the committed bytes", async () => {
    const drive = directory();
    const signal = new AbortController().signal;
    await expect(drive.run(signal)).resolves.toBe("saved");
    expect(request).toHaveBeenCalledOnce();
    const [url, options] = request.mock.calls[0];
    expect(url).toBe(`/api/crm/contracts?id=${id}&file=archive`);
    expect(options?.method ?? "GET").toBe("GET");
    expect(options).toMatchObject({ signal, cache: "no-store", mode: "same-origin", redirect: "error" });
    expect(drive.getFileHandle.mock.calls[0][1]?.create).toBeFalsy();
    expect(drive.getFileHandle).toHaveBeenCalledWith(filename, { create: true });
    expect(drive.write).toHaveBeenCalledOnce();
    expect(drive.close).toHaveBeenCalledOnce();
    expect(drive.getFile.mock.invocationCallOrder.at(-1)).toBeGreaterThan(drive.close.mock.invocationCallOrder[0]);
    expect(drive.contents()).toEqual(archive);
    expect(drive.abort).not.toHaveBeenCalled();
  });

  it("skips an existing identical archive without creating or opening a writer", async () => {
    const drive = directory(archive);
    await expect(drive.run()).resolves.toBe("existing");
    expect(drive.getFileHandle).toHaveBeenCalledOnce();
    expect(drive.getFileHandle.mock.calls[0][1]?.create).toBeFalsy();
    expect(drive.createWritable).not.toHaveBeenCalled();
  });

  it("preserves a changed local file even if its length still matches", async () => {
    const drive = directory(altered);
    await expect(drive.run()).rejects.toMatchObject({ kind: "conflict" });
    expect(drive.createWritable).not.toHaveBeenCalled();
    expect(drive.contents()).toEqual(altered);
  });

  it("does not overwrite a file created between the lookup and acquiring the writer", async () => {
    const drive = directory(altered);
    drive.getFileHandle.mockRejectedValueOnce(new DOMException("Missing file", "NotFoundError"));
    await expect(drive.run()).rejects.toMatchObject({ kind: "conflict" });
    expect(drive.abort).toHaveBeenCalledOnce();
    expect(drive.write).not.toHaveBeenCalled();
    expect(drive.contents()).toEqual(altered);
  });

  it("aborts a failed write without committing the partial file", async () => {
    const drive = directory();
    drive.write.mockRejectedValueOnce(new DOMException("No space", "QuotaExceededError"));
    await expect(drive.run()).rejects.toMatchObject({ name: "QuotaExceededError" });
    expect(drive.abort).toHaveBeenCalledOnce();
    expect(drive.close).not.toHaveBeenCalled();
  });

  it("rejects corruption detected when reading back a successful write", async () => {
    const drive = directory();
    drive.close.mockImplementationOnce(async () => {
      drive.getFile.mockResolvedValue({ size: altered.length, arrayBuffer: async () => altered.slice().buffer });
    });
    await expect(drive.run()).rejects.toMatchObject({ kind: "readback" });
    expect(drive.close).toHaveBeenCalledOnce();
    expect(drive.getFile).toHaveBeenCalled();
  });

  it.each([
    ["wrong contract", () => response({ "X-Contract-Id": "Z" + id.slice(1) })],
    ["wrong checksum", () => response({ "X-Archive-SHA256": "0".repeat(64) })],
    ["wrong media type", () => response({ "Content-Type": "text/html" })],
    ["permission denied", () => new Response(null, { status: 403 })],
  ] as const)("never creates a file on %s", async (_, invalidResponse) => {
    const drive = directory();
    request.mockResolvedValueOnce(invalidResponse());
    await expect(drive.run()).rejects.toMatchObject({ kind: "download" });
    expect(drive.contents()).toBeUndefined();
    expect(drive.createWritable).not.toHaveBeenCalled();
  });

  it("does not mistake denied folder access for a missing file", async () => {
    const drive = directory();
    drive.getFileHandle.mockRejectedValueOnce(new DOMException("No access", "NotAllowedError"));
    await expect(drive.run()).rejects.toMatchObject({ name: "NotAllowedError" });
    expect(drive.getFileHandle).toHaveBeenCalledOnce();
    expect(drive.contents()).toBeUndefined();
  });

  it("rejects malformed contract IDs before requesting a download", async () => {
    const drive = directory();
    await expect(saveArchive(drive.folder, "/" + id.slice(1), new AbortController().signal))
      .rejects.toMatchObject({ kind: "download" });
    expect(request).not.toHaveBeenCalled();
    expect(drive.getFileHandle).not.toHaveBeenCalled();
  });

  it("stops a cancelled backup before fetching the archive", async () => {
    const drive = directory();
    const controller = new AbortController();
    controller.abort();
    await expect(drive.run(controller.signal)).rejects.toMatchObject({ name: "AbortError" });
    expect(request).not.toHaveBeenCalled();
    expect(drive.contents()).toBeUndefined();
  });

  it("stops before creating a file when cancelled during the download", async () => {
    const drive = directory();
    const controller = new AbortController();
    request.mockImplementationOnce(async () => { controller.abort(); return response(); });
    await expect(drive.run(controller.signal)).rejects.toMatchObject({ name: "AbortError" });
    expect(drive.contents()).toBeUndefined();
    expect(drive.createWritable).not.toHaveBeenCalled();
  });

  it("finishes and verifies a write already in progress when the batch is stopped", async () => {
    const drive = directory();
    const controller = new AbortController();
    const write = drive.write.getMockImplementation()!;
    drive.write.mockImplementationOnce(async bytes => { controller.abort(); await write(bytes); });
    await expect(drive.run(controller.signal)).resolves.toBe("saved");
    expect(drive.contents()).toEqual(archive);
    expect(drive.abort).not.toHaveBeenCalled();
  });
});
