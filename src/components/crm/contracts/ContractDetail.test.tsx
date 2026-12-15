import { createHash, webcrypto } from "node:crypto";
import { Blob as NodeBlob } from "node:buffer";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { Contract } from "@/lib/crm/contracts/types";
import { ContractDetail } from "./ContractDetail";

const pdf = "%PDF-1.7\n...\n%%EOF";
const contract: Contract = {
  id: "c1", title: "Test", filename: "test.pdf", language: "sv", message: "", days: 7,
  createdAt: "2026-12-01T10:00:00Z", revision: 1, status: "draft", expiresAt: null, completedAt: null,
  signers: [], events: [], sha256: createHash("sha256").update(pdf).digest("hex"),
  content: "Hyra\nBelopp", format: [{ kind: "heading", from: 0, to: 4 }, { kind: "bold", from: 5, to: 11 }],
};
const props = { onEdit: vi.fn(), onCopy: vi.fn(), onChange: vi.fn(), refresh: vi.fn() };

beforeEach(() => {
  vi.stubGlobal("crypto", webcrypto);
  vi.stubGlobal("fetch", vi.fn(async () => ({
    ok: true, blob: async () => new NodeBlob([pdf], { type: "application/pdf" }),
  })));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("renders the saved draft's formatting only after checking the matching PDF", async () => {
  render(<ContractDetail contract={contract} {...props} />);
  expect(screen.queryByRole("article")).toBeNull();
  const article = await screen.findByRole("article");
  expect(article.textContent).toBe(contract.content);
  expect(article.querySelector("h2")?.textContent).toBe("Hyra");
  expect(article.querySelector("strong")?.textContent).toBe("Belopp");
});

it("never displays formatted text if the original PDF digest differs", async () => {
  render(<ContractDetail contract={{ ...contract, sha256: "0".repeat(64) }} {...props} />);
  expect(await screen.findByRole("alert")).toHaveTextContent("Förhandsvisningen kunde inte läsas in");
  expect(screen.queryByRole("article")).toBeNull();
});
