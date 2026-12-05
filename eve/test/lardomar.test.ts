import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { kajsasScope } from "../agent/lib/minnes-scope.ts";
import { formateraHistorik, kallaFor, valjTurer, type Tur } from "../agent/lib/samtalshistorik.ts";

const tur = (over: Partial<Tur>): Tur => ({
  turnId: "turn_0",
  tid: "2026-11-19T17:00:00.000Z",
  kalla: "kajsa",
  text: "Vad har jag idag?",
  svar: "Tre uppföljningar.",
  verktyg: [],
  fel: [],
  ...over,
});

describe("kallaFor", () => {
  it("känner igen systemets prefix och schemat", () => {
    assert.equal(kallaFor("[Från CRM:et] Ny förfrågan #128"), "crm");
    assert.equal(kallaFor("  [Från Facebook-datorn] 2 nya"), "facebook");
    assert.equal(kallaFor("[Från annonsvakten] Ny vecka"), "annonsvakt");
    assert.equal(kallaFor("[Från veckoreflektionen] Dags"), "veckoreflektion");
    assert.equal(kallaFor("[Från något nytt] x"), "system");
    assert.equal(kallaFor("Hej", "agent/schedules/veckoreflektion"), "veckoreflektion");
    assert.equal(kallaFor("nej inte den"), "kajsa");
  });
});

describe("valjTurer", () => {
  const turer = [
    tur({ turnId: "a", tid: "2026-11-30T10:00:00.000Z" }),
    tur({ turnId: "b", tid: "2026-11-20T10:00:00.000Z", kalla: "crm" }),
    tur({ turnId: "c", tid: "2026-12-01T10:00:00.000Z", kalla: "veckoreflektion" }),
    tur({ turnId: "d", tid: "2026-11-01T10:00:00.000Z" }),
  ];

  it("tar perioden, äldst först, och aldrig reflektionens egna turer", () => {
    const valda = valjTurer(turer, { sedan: new Date("2026-11-15T00:00:00Z") });
    assert.deepEqual(valda.map((t) => t.turnId), ["b", "a"]);
  });

  it("kan välja bara Kajsas turer", () => {
    const valda = valjTurer(turer, { sedan: new Date("2026-10-01T00:00:00Z"), baraKajsa: true });
    assert.deepEqual(valda.map((t) => t.turnId), ["d", "a"]);
  });
});

describe("formateraHistorik", () => {
  it("visar meddelande, svar, verktyg och fel", () => {
    const text = formateraHistorik([
      tur({ verktyg: ["crm_search", "crm_search", "crm_today"], fel: ["crm_get_request: Not found"] }),
    ]);
    assert.match(text, /1 turer .*varav 1 från Kajsa och 1 med fel/);
    assert.match(text, /Kajsa: Vad har jag idag\?/);
    assert.match(text, /Svar: Tre uppföljningar\./);
    assert.match(text, /Verktyg: crm_search ×2, crm_today/);
    assert.match(text, /Fel: crm_get_request: Not found/);
  });

  it("behåller Kajsas turer och fel före systemets när taket nås", () => {
    const turer = [
      ...Array.from({ length: 30 }, (_, i) =>
        tur({ turnId: `crm${i}`, kalla: "crm", text: `[Från CRM:et] ${"x".repeat(200)}`, tid: `2026-11-2${i % 9}T10:00:00.000Z` }),
      ),
      tur({ turnId: "k", text: "Kajsas viktiga fråga", tid: "2026-11-18T10:00:00.000Z" }),
    ];
    const text = formateraHistorik(valjTurer(turer, { sedan: new Date(0) }), 1_500);
    assert.ok(text.length <= 1_800);
    assert.match(text, /Kajsas viktiga fråga/);
    assert.match(text, /turer fick inte plats/);
  });

  it("säger till när perioden är tom", () => {
    assert.equal(formateraHistorik([]), "Inga samtal under perioden.");
  });
});

describe("kajsasScope", () => {
  const env = { KAJSA_TELEGRAM_ID: "111,222" };
  it("delar Kajsas minnen mellan hennes kanaler och scheman", () => {
    assert.equal(kajsasScope({ principalId: "telegram:222" }, env), "kajsa");
    assert.equal(kajsasScope({ authenticator: "crm", principalId: "stayonsite-crm" }, env), "kajsa");
    assert.equal(kajsasScope({ authenticator: "mac", principalId: "kajsas-mac" }, env), "kajsa");
    assert.equal(kajsasScope({ authenticator: "app", principalId: "eve:app" }, env), "kajsa");
  });

  it("ger ingen annan något minne", () => {
    assert.equal(kajsasScope({ principalId: "telegram:999" }, env), null);
    assert.equal(kajsasScope({ authenticator: "crm", principalId: "annan" }, env), null);
    assert.equal(kajsasScope(null, env), null);
  });
});
