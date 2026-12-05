import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { kraverGodkannande } from "../agent/lib/crm-godkannande.ts";

describe("kraverGodkannande", () => {
  it("kräver alltid godkännande för mejl och förfrågans status", () => {
    assert.equal(kraverGodkannande("crm__crm_send_email", {}), true);
    assert.equal(kraverGodkannande("crm_update_request_status", { status: "won" }), true);
  });

  it("kräver godkännande för publicering och status på bostäder, inte för vanliga fält", () => {
    assert.equal(kraverGodkannande("crm__crm_update_property", { id: "p1", rentIn: 9000 }), false);
    assert.equal(kraverGodkannande("crm__crm_update_property", { id: "p1", published: true }), true);
    assert.equal(kraverGodkannande("crm__crm_update_property", { id: "p1", prospektPublished: false }), true);
    assert.equal(kraverGodkannande("crm__crm_update_property", { id: "p1", status: "rented" }), true);
  });

  it("kräver godkännande när en matchning byter status", () => {
    assert.equal(kraverGodkannande("crm__crm_update_match", { id: "m1", offerRentOut: 12000 }), false);
    assert.equal(kraverGodkannande("crm__crm_update_match", { id: "m1", status: "sent" }), true);
  });

  it("släpper igenom skapande, anteckningar och utkast", () => {
    for (const namn of ["crm_create_company", "crm_create_property", "crm_add_note", "crm_draft_message", "crm_update_owner"]) {
      assert.equal(kraverGodkannande(`crm__${namn}`, { status: "x" }), false, namn);
    }
    assert.equal(kraverGodkannande("crm__crm_update_property", undefined), false);
  });
});
