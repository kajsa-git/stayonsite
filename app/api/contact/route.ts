import { after, NextRequest, NextResponse } from "next/server";
import { notifyAgentNewRequest } from "@/lib/crm/agent-notify";
import { Resend } from "resend";
import { z } from "zod";
import {
  corporateQualificationRecipient,
  type CorporateQualificationSubmissionLike,
} from "@/lib/crm/corporate-qualification-email";
import { sendCorporateQualificationEmail } from "@/lib/crm/corporate-qualification-workflow";
import { mapWebSubmissionToCrm, type WebSubmission } from "@/lib/crm/contact-intake";
import { isHomeownerLeadForm, queueHomeownerLeadIntakeSms, shouldQueueHomeownerLeadIntakeSms } from "@/lib/crm/homeowner-automation";
import { buildHomeownerLeadConfirmationEmail } from "@/lib/crm/homeowner-lead-email";
import { sendMetaLeadEvent } from "@/lib/meta-conversions";
import { PHONE_ALLOWED_CHARS_REGEX } from "@/lib/contact";
import { parseMonthlyBudget } from "@/lib/monthly-budget";

// Node-runtime route handler. Importing @/lib/crm/* directly lets Next.js bundle
// the CRM intake into the function — the old standalone api/contact.ts function
// could not resolve the cross-boundary dynamic import under ESM on Vercel
// ("Cannot find module .../src/lib/crm/contact-intake"), so CRM intake always failed.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const CONTACT_TO = process.env.CONTACT_FORM_TO || "kajsa@stayonsite.se";

// --- Validation ---

function isValidEmail(v: string) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }
function isValidPhone(v: string) { return v.length >= 6 && v.length <= 50 && PHONE_ALLOWED_CHARS_REGEX.test(v); }
function isValidContact(v: string) { return isValidEmail(v) || isValidPhone(v); }

const LOCALES = ["sv", "en", "pl"] as const;

const base = {
  locale: z.enum(LOCALES),
  page: z.string().min(1).max(200),
  source: z.string().max(100).optional(),
  startedAt: z.number().int().positive(),
  website: z.string().max(200).optional(),
  utmParams: z.record(z.string(), z.string()).optional(),
  adsConsent: z.enum(["granted", "denied"]).optional(),
  // Husägaren skickas direkt vidare till /registrera-bostad efter kortformuläret.
  continueToIntake: z.boolean().optional(),
  tracking: z.object({
    consent: z.literal(true),
    eventId: z.string().min(8).max(100),
    eventSourceUrl: z.string().url().max(1000),
    fbc: z.string().max(255).optional(),
    fbp: z.string().max(255).optional(),
  }).optional(),
};

const monthlyBudgetFields = {
  budget: z.string().trim().refine(value => parseMonthlyBudget(value) !== null).optional(),
  budget_valuta: z.enum(["SEK", "EUR"]).optional(),
};

const submissionSchema = z.discriminatedUnion("formType", [
  // Legacy hero-intent: ort + antal_personer + kontakt (used by Index, CityPage)
  z.object({ ...base, formType: z.literal("hero-intent"), fields: z.union([
    z.object({
      ort: z.string().min(2).max(100),
      antal_personer: z.string().regex(/^\d{1,3}$/),
      kontakt: z.string().min(3).max(200).refine(isValidContact),
      ...monthlyBudgetFields,
    }),
    z.object({
      ort: z.string().min(2).max(100),
      antal_personer: z.string().regex(/^\d{1,4}$/),
      email: z.string().min(3).max(200).refine(isValidEmail),
      phone: z.string().min(6).max(50).refine(isValidPhone),
      company: z.string().min(1).max(200).optional(),
      hyrestid: z.string().trim().max(60).optional(),
      arbetsplats: z.string().trim().max(300).optional(),
      rentalPeriod: z.string().min(1).max(60).optional(),
      contractParty: z.string().min(1).max(60).optional(),
      fran: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
      ...monthlyBudgetFields,
      // Objektsidans formulär: vilket boende förfrågan gäller.
      objekt: z.string().max(300).optional(),
    }),
    // Foretag conversion form. Company is required to qualify business leads
    // and filter out private housing requests.
    z.object({
      ...monthlyBudgetFields,
      city: z.string().min(2).max(100),
      people: z.string().regex(/^\d{1,4}$/),
      company: z.string().min(1).max(200),
      email: z.string().min(3).max(200).refine(isValidEmail),
      phone: z.string().min(6).max(50).refine(isValidPhone).optional(),
      rentalPeriod: z.string().min(1).max(60).optional(),
      contractParty: z.string().min(1).max(60).optional(),
    }),
  ])}),
  z.object({ ...base, formType: z.literal("inquiry"), fields: z.object({
    email: z.string().min(3).max(200).refine(isValidEmail),
    phone: z.string().min(6).max(50).refine(isValidPhone),
    message: z.string().min(10).max(4000),
  })}),
  // City pages send the full contact plus city. The legacy shape must
  // never match by silently discarding the other submitted fields.
  z.object({ ...base, formType: z.literal("homeowner"), fields: z.union([
    z.object({
      name: z.string().min(1).max(200),
      email: z.string().min(3).max(200).refine(isValidEmail),
      phone: z.string().min(6).max(50).refine(isValidPhone),
      bedrooms: z.string().regex(/^\d{1,2}$/),
      postalCode: z.string().min(3).max(10).optional(),
      city: z.string().min(2).max(100).optional(),
    }),
    z.object({
      phone: z.string().min(6).max(50).refine(isValidPhone),
      city: z.string().min(2).max(100),
    }).strict(),
  ])}),
  z.object({ ...base, formType: z.literal("lp-homeowner"), fields: z.object({
    phone: z.string().min(6).max(50).refine(isValidPhone),
    city: z.string().min(2).max(100),
  })}),
  // Corporate housing paid LP (English): company + email + phone + city + people
  z.object({ ...base, formType: z.literal("lp-corporate"), fields: z.object({
    company: z.string().min(1).max(200),
    email: z.string().min(3).max(200).refine(isValidEmail),
    phone: z.string().min(6).max(50).refine(isValidPhone),
    city: z.string().min(2).max(100),
    people: z.string().regex(/^\d{1,4}$/),
    rentalPeriod: z.string().min(1).max(60).optional(),
    contractParty: z.string().min(1).max(60).optional(),
  })}),
  z.object({ ...base, formType: z.literal("project-brief"), fields: z.object({
    projectLocations: z.string().min(2).max(500),
    people: z.string().regex(/^\d{1,4}$/),
    moveInDate: z.string().min(4).max(40),
    endDate: z.string().max(40),
    maximumCommuteMinutes: z.string().min(2).max(80),
    parking: z.string().min(1).max(500),
    roomPreference: z.string().min(2).max(100),
    includedServices: z.string().max(500),
    rotation: z.string().max(1000),
    budget: z.string().max(500),
    legalCompany: z.string().min(1).max(200),
    invoiceReference: z.string().max(200),
    contactName: z.string().min(1).max(200),
    email: z.string().min(3).max(200).refine(isValidEmail),
    phone: z.string().min(6).max(50).refine(isValidPhone),
    message: z.string().max(1500),
  })}),
]);

type Submission = z.infer<typeof submissionSchema>;

// --- Email building ---

const FORM_LABELS: Record<string, string> = {
  "hero-intent": "Snabbförfrågan",
  "inquiry": "Kontaktformulär",
  "homeowner": "Husägarformulär",
  "lp-homeowner": "Husägarformulär (LP)",
  "lp-corporate": "Företagsförfrågan (engelsk LP)",
  "project-brief": "Projektbrief",
};

function getSubject(s: Submission): string {
  if (s.formType === "hero-intent") {
    const f = s.fields as Record<string, string>;
    const city = f.ort || f.city || "";
    const people = f.antal_personer || f.people || "";
    if (f.company) return `Snabbförfrågan: ${f.company} – ${city} – ${people} pers`;
    if (f.objekt) return `Förfrågan om boende: ${f.objekt.replace(/\s*\(.*\)$/, "")} – ${people} pers`;
    return `Snabbförfrågan: ${city} – ${people} pers`;
  }
  if (s.formType === "inquiry") return "Ny förfrågan från StayOnSite";
  if (s.formType === "lp-homeowner") return "Ny husägare via Facebook-annons";
  if (s.formType === "lp-corporate") {
    const f = s.fields as Record<string, string>;
    return `Företagslead (engelsk annons): ${f.company || ""} – ${f.city || ""}`.trim();
  }
  if (s.formType === "project-brief") {
    const f = s.fields as Record<string, string>;
    return `Projektbrief: ${f.legalCompany || ""} – ${f.projectLocations || ""} – ${f.people || ""} pers`.trim();
  }
  return "Ny husägare-registrering från StayOnSite";
}

function esc(v: string) { return v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

function buildEmail(s: Submission, ip?: string, ua?: string, crmOk = true, crmError?: string) {
  const fields = s.fields as Record<string, string>;
  const subject = getSubject(s);
  const now = new Intl.DateTimeFormat("sv-SE", { dateStyle: "medium", timeStyle: "medium", timeZone: "Europe/Stockholm" }).format(new Date());

  const rows = (rec: Record<string, string>) => Object.entries(rec).filter(([, v]) => v).map(([k, v]) =>
    `<tr><td style="padding:8px 12px;border:1px solid #e5e7eb;font-weight:600;">${esc(k)}</td><td style="padding:8px 12px;border:1px solid #e5e7eb;">${esc(v)}</td></tr>`
  ).join("");

  const meta: Record<string, string> = {
    formulär: FORM_LABELS[s.formType] || s.formType,
    sida: s.page,
    språk: s.locale,
    mottagen: now,
  };
  if (s.source) meta.källa = s.source;
  if (s.continueToIntake) meta.nästa = "Fortsatte direkt till bostadsregistreringen. Påminnelse (SMS + mejl) går ut efter 30 min om den inte blir klar.";
  if (ip) meta.ip = ip;
  if (ua) meta["user-agent"] = ua;
  if (s.utmParams && Object.keys(s.utmParams).length) {
    meta.utm = Object.entries(s.utmParams).map(([k, v]) => `${k}=${v}`).join(", ");
  }

  const crmWarnText = crmOk ? "" : `⚠️ OBS: Kunde INTE läggas in i CRM automatiskt — lägg in leadet manuellt.${crmError ? `\nFel: ${crmError}` : ""}\n\n`;
  const crmWarnHtml = crmOk
    ? ""
    : `<div style="background:#fef2f2;border:1px solid #fecaca;border-radius:8px;padding:12px 16px;margin:0 0 16px;color:#991b1b;font-weight:600;">⚠️ Kunde inte läggas in i CRM automatiskt — lägg in leadet manuellt.${crmError ? `<br><code style="font-size:12px;font-weight:400;">${esc(crmError)}</code>` : ""}</div>`;

  const text = [crmWarnText + subject, "", ...Object.entries(fields).map(([k, v]) => `${k}: ${v}`), "", ...Object.entries(meta).map(([k, v]) => `${k}: ${v}`)].join("\n");

  const html = `<div style="font-family:Arial,sans-serif;color:#111827;line-height:1.5;">
    ${crmWarnHtml}
    <h1 style="font-size:20px;margin:0 0 16px;">${esc(subject)}</h1>
    <h2 style="font-size:16px;margin:24px 0 8px;">Insända uppgifter</h2>
    <table style="border-collapse:collapse;width:100%;max-width:720px;">${rows(fields)}</table>
    <h2 style="font-size:16px;margin:24px 0 8px;">Metadata</h2>
    <table style="border-collapse:collapse;width:100%;max-width:720px;">${rows(meta)}</table>
  </div>`;

  const replyTo = s.formType === "inquiry" ? (s.fields as { email: string }).email : undefined;

  // Find customer email for confirmation
  let customerEmail: string | undefined;
  const f = s.fields as Record<string, string>;
  if (f.email && isValidEmail(f.email)) {
    customerEmail = f.email;
  } else if (s.formType === "hero-intent" && f.kontakt && isValidEmail(f.kontakt)) {
    customerEmail = f.kontakt;
  }

  return { subject, text, html, replyTo, customerEmail };
}

function buildConfirmationEmail(s: Submission): { subject: string; text: string; html: string } {
  const pl = s.locale === "pl";

  // Primary language block (sv default, pl if Polish)
  const primary = pl ? {
    greeting: "Cześć!",
    body: "Dziękujemy za kontakt. Otrzymaliśmy Twoje zapytanie i odezwiemy się, <strong>zwykle w ciągu kilku godzin</strong>.",
    badge: "Czas odpowiedzi: zwykle kilka godzin",
    urgent: "Potrzebujesz szybszej odpowiedzi? Zadzwoń bezpośrednio:",
    signoff: "Pozdrawiam",
    title: "Założycielka, StayOnSite",
    footer: "Otrzymałeś ten e-mail, ponieważ wypełniłeś formularz na stayonsite.se",
  } : {
    greeting: "Hej!",
    body: "Tack för att du hörde av dig. Vi har tagit emot din förfrågan och hör av oss, <strong>oftast inom ett par timmar</strong>.",
    badge: "Svarstid: oftast ett par timmar",
    urgent: "Behöver du svar snabbare? Ring oss direkt:",
    signoff: "Med vänliga hälsningar",
    title: "Grundare, StayOnSite",
    footer: "Du fick detta mejl för att du fyllt i ett formulär på stayonsite.se",
  };

  // English always shown as secondary
  const en = {
    greeting: "Hi!",
    body: "Thank you for reaching out. We have received your inquiry and will get back to you, <strong>usually within a couple of hours</strong>.",
    badge: "Response time: usually a couple of hours",
    urgent: "Need a faster response? Call us directly:",
    signoff: "Best regards",
    title: "Founder, StayOnSite",
    footer: "You received this email because you filled out a form on stayonsite.se",
  };

  const showSecondary = s.locale !== "en";
  const subject = pl
    ? "Otrzymaliśmy Twoje zapytanie – StayOnSite"
    : s.locale === "en"
    ? "We received your inquiry – StayOnSite"
    : "Vi har fått din förfrågan / We received your inquiry – StayOnSite";

  const text = [
    `${primary.greeting} / ${en.greeting}`, "",
    primary.body.replace(/<[^>]+>/g, ""),
    en.body.replace(/<[^>]+>/g, ""), "",
    primary.urgent, en.urgent, "076-249 84 86", "",
    `${primary.signoff},\nKajsa Sihlén\n${primary.title}`, "",
    "076-249 84 86", "kajsa@stayonsite.se", "www.stayonsite.se",
  ].join("\n");

  const secondaryBlock = (svText: string, enText: string, isHtml = false) =>
    showSecondary
      ? `<p style="margin:6px 0 0;font-size:13px;line-height:1.6;color:#9ca3af;font-style:italic;">${isHtml ? enText : esc(enText)}</p>`
      : "";

  const html = `<!DOCTYPE html>
<html lang="${s.locale}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700&display=swap" rel="stylesheet">
</head>
<body style="margin:0;padding:0;background:#f3f4f6;font-family:Arial,Helvetica,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f4f6;padding:32px 16px;">
  <tr><td align="center">
    <table role="presentation" width="100%" style="max-width:600px;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,0.08);">

      <!-- Header / Logo -->
      <tr>
        <td style="background:#0f1c2e;padding:28px 40px;">
          <span style="font-family:'Playfair Display',Georgia,'Times New Roman',serif;font-size:26px;font-weight:700;color:#ffffff;letter-spacing:-0.5px;">Stay<span style="color:#ff6300;">On</span>Site</span>
          <p style="margin:6px 0 0;font-size:11px;color:rgba(255,255,255,0.4);letter-spacing:1.5px;text-transform:uppercase;font-family:Arial,Helvetica,sans-serif;">Worker accommodation across Sweden</p>
        </td>
      </tr>

      <!-- Orange accent bar -->
      <tr><td style="background:#ff6300;height:4px;font-size:0;line-height:0;">&nbsp;</td></tr>

      <!-- Body -->
      <tr>
        <td style="padding:40px 40px 32px;">

          <!-- Greeting -->
          <p style="margin:0 0 24px;font-size:18px;font-weight:700;color:#0f1c2e;">
            ${esc(primary.greeting)}${showSecondary ? ` <span style="color:#9ca3af;font-weight:400;font-size:16px;">/ ${esc(en.greeting)}</span>` : ""}
          </p>

          <!-- Body text -->
          <p style="margin:0 0 6px;font-size:15px;line-height:1.7;color:#374151;">${primary.body}</p>
          ${secondaryBlock(primary.body, en.body, true)}

          <!-- 24h badge -->
          <table role="presentation" cellpadding="0" cellspacing="0" style="margin:28px 0;">
            <tr>
              <td style="background:#fff7f0;border:1px solid #fed7aa;border-radius:8px;padding:14px 20px;">
                <span style="font-size:14px;color:#92400e;font-weight:600;">⏱ ${esc(primary.badge)}</span>
                ${showSecondary ? `<br><span style="font-size:12px;color:#b45309;font-style:italic;">${esc(en.badge)}</span>` : ""}
              </td>
            </tr>
          </table>

          <!-- Urgent CTA -->
          <p style="margin:0 0 4px;font-size:14px;color:#6b7280;">${esc(primary.urgent)}</p>
          ${secondaryBlock(primary.urgent, en.urgent)}
          <a href="tel:+46762498486" style="display:inline-block;margin-top:12px;background:#ff6300;color:#ffffff;font-size:15px;font-weight:700;padding:12px 28px;border-radius:50px;text-decoration:none;">📞 076-249 84 86</a>
        </td>
      </tr>

      <!-- Divider -->
      <tr><td style="padding:0 40px;"><hr style="border:none;border-top:1px solid #e5e7eb;margin:0;"></td></tr>

      <!-- Signoff -->
      <tr>
        <td style="padding:28px 40px 36px;">
          <p style="margin:0 0 2px;font-size:14px;color:#6b7280;">
            ${esc(primary.signoff)}${showSecondary ? ` / <span style="font-style:italic;">${esc(en.signoff)}</span>` : ""},
          </p>
          <p style="margin:0 0 2px;font-size:15px;font-weight:700;color:#0f1c2e;">Kajsa Sihlén</p>
          <p style="margin:0 0 16px;font-size:13px;color:#9ca3af;">
            ${esc(primary.title)}${showSecondary ? ` / ${esc(en.title)}` : ""}
          </p>
          <p style="margin:0;font-size:13px;color:#9ca3af;line-height:2;">
            <a href="tel:+46762498486" style="color:#ff6300;text-decoration:none;">076-249 84 86</a><br>
            <a href="mailto:kajsa@stayonsite.se" style="color:#ff6300;text-decoration:none;">kajsa@stayonsite.se</a><br>
            <a href="https://www.stayonsite.se" style="color:#ff6300;text-decoration:none;">www.stayonsite.se</a>
          </p>
        </td>
      </tr>

      <!-- Footer -->
      <tr>
        <td style="background:#f9fafb;padding:16px 40px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;font-size:11px;color:#9ca3af;text-align:center;">
            StayOnSite · 17165 Solna<br>
            ${esc(primary.footer)}${showSecondary ? `<br><span style="font-style:italic;">${esc(en.footer)}</span>` : ""}
          </p>
        </td>
      </tr>

    </table>
  </td></tr>
</table>
</body>
</html>`;

  return { subject, text, html };
}

// --- Handler ---

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const result = submissionSchema.safeParse(body);
    if (!result.success) {
      return NextResponse.json({ success: false, error: "invalid_submission" }, { status: 400 });
    }

    const submission = result.data.adsConsent === "granted"
      ? result.data
      : { ...result.data, utmParams: undefined };

    if (submission.website && submission.website.trim()) {
      return NextResponse.json({ success: false, error: "spam_detected" }, { status: 400 });
    }

    const forwarded = req.headers.get("x-forwarded-for");
    const ip = forwarded ? forwarded.split(",")[0]?.trim() : undefined;

    // CRM intake must never break email delivery (the critical path). A DB/scrape
    // failure is caught here and surfaced as a warning in the notification email.
    let crmError: string | undefined;
    let crmResult: Awaited<ReturnType<typeof mapWebSubmissionToCrm>> | null = null;
    try {
      crmResult = await mapWebSubmissionToCrm(submission as WebSubmission);
      const newRequestId = crmResult?.type === "request" && "request" in crmResult ? crmResult.request?.id : undefined;
      if (newRequestId) after(() => notifyAgentNewRequest(newRequestId, "webb"));
    } catch (err) {
      crmError = err instanceof Error ? err.message : String(err);
      console.error("CRM intake mapping failed", err);
    }

    // Korta husägarlead ska komplettera bostaden innan publicering/avtal.
    // /api/crm/property-intake skapar sedan uthyrarlänk och signeringspåminnelser.
    const agreement = null;

    // Notisen till oss varnar om leadet inte kom in i CRM automatiskt.
    const email = buildEmail(submission, ip, req.headers.get("user-agent") ?? undefined, crmResult != null, crmError);

    const resend = new Resend(process.env.RESEND_API_KEY);

    const { error } = await resend.emails.send({
      from: process.env.RESEND_FROM || "StayOnSite <onboarding@resend.dev>",
      to: CONTACT_TO,
      replyTo: email.replyTo,
      subject: email.subject,
      text: email.text,
      html: email.html,
    });

    if (error) {
      console.error("Resend error", error);
      return NextResponse.json({ success: false, error: "resend_error" }, { status: 502 });
    }

    // Send confirmation to customer if we have their email. Corporate leads get
    // the qualification email directly instead of a generic receipt, so Kajsa
    // gets the facts needed to decide whether the request should move to matching.
    if (email.customerEmail) {
      const qualificationSubmission = submission as CorporateQualificationSubmissionLike;
      const qualificationRecipient = corporateQualificationRecipient(qualificationSubmission);
      if (qualificationRecipient) {
        if (crmResult && "company" in crmResult) {
          const delivery = await sendCorporateQualificationEmail({ submission: qualificationSubmission, crmResult });
          if (!delivery.sent) console.error("Corporate qualification email failed", delivery.error);
        } else {
          console.error("Corporate qualification skipped because CRM intake was not mapped", { recipient: qualificationRecipient });
        }
      } else if (isHomeownerLeadForm(submission.formType) && submission.continueToIntake) {
        // Registreringsmejlet väntar: det skickas av påminnelse-cronen bara om
        // husägaren inte blir klar med registreringen (releaseDueHomeownerNudges).
      } else {
        const isHomeowner = isHomeownerLeadForm(submission.formType);
        const confirmation = isHomeowner
          ? buildHomeownerLeadConfirmationEmail(submission.locale)
          : buildConfirmationEmail(submission);
        await resend.emails.send({
          from: process.env.RESEND_FROM || "StayOnSite <onboarding@resend.dev>",
          to: email.customerEmail,
          ...(isHomeowner ? { replyTo: "kajsa@stayonsite.se" } : {}),
          subject: confirmation.subject,
          text: confirmation.text,
          html: confirmation.html,
        }).catch((err) => console.error("Confirmation email failed", err));
      }
    }

    // Korta husägarlead får ett automatiskt SMS som leder till komplett
    // bostadsregistrering även när de också får kvittomejl. Kundleads får inte SMS här.
    const shouldQueueIntakeSms = shouldQueueHomeownerLeadIntakeSms({
      formType: submission.formType,
      hasCrmOwner: !!(crmResult && "owner" in crmResult),
      customerEmail: email.customerEmail,
    });
    if (shouldQueueIntakeSms && crmResult && "owner" in crmResult) {
      try {
        await queueHomeownerLeadIntakeSms({
          owner: crmResult.owner,
          fallbackPhone: (submission.fields as Record<string, string>).phone,
          deferred: submission.continueToIntake === true,
        });
      } catch (err) {
        console.error("Homeowner confirmation SMS queue failed", err);
      }
    }

    // Meta CAPI är en icke-kritisk mätkanal. Leadet ska alltid lyckas även om
    // Meta är nere eller inte är konfigurerat. Samma eventId används av Pixeln
    // i webbläsaren för deduplicering.
    const metaTracking = submission.tracking?.consent &&
      submission.tracking.eventId &&
      submission.tracking.eventSourceUrl
      ? {
          consent: true as const,
          eventId: submission.tracking.eventId,
          eventSourceUrl: submission.tracking.eventSourceUrl,
          fbc: submission.tracking.fbc,
          fbp: submission.tracking.fbp,
        }
      : undefined;
    await sendMetaLeadEvent(
      {
        formType: submission.formType,
        fields: submission.fields as Record<string, string>,
        tracking: metaTracking,
      },
      { ip, userAgent: req.headers.get("user-agent") ?? undefined }
    ).catch((err) => console.error("Meta CAPI event failed", err));

    return NextResponse.json({ success: true, provider: "resend", crm: crmResult ? "mapped" : "skipped", agreement });
  } catch (err) {
    console.error("Contact form error", err);
    return NextResponse.json({ success: false, error: "contact_form_submission_failed" }, { status: 500 });
  }
}
