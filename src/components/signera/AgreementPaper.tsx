"use client";

import type { ReactNode } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

// The editable document and the verified web view use the same page width,
// type sizes, line heights and heading styles at each viewport size.
export const agreementTextStyle = "min-w-0 whitespace-pre-wrap text-base leading-7 text-foreground [overflow-wrap:anywhere] sm:text-[17px] sm:leading-8 [&_h2]:text-lg [&_h2]:font-bold [&_h2]:leading-7 [&_h2]:text-primary sm:[&_h2]:text-xl sm:[&_h2]:leading-8";
export const agreementTitleStyle = "break-words text-2xl font-semibold leading-tight tracking-tight outline-none sm:text-3xl sm:leading-tight [font-family:var(--font-montserrat,Montserrat,sans-serif)]";

// Emphasize the value in its original location, never a second copy of it.
// Both web views apply this to the line immediately below a marked heading.
const keyHeadings = new Set(["Hyresobjekt", "Hyrestid", "Hyra och betalningsvillkor", "Deposition", "Deposition och slutkontroll"]);
export function isKeyHeading(title: string) {
  return keyHeadings.has(title.trim());
}
export const keyLineStyle = "my-2 rounded-r-lg border-l-[3px] border-accent bg-primary/5 px-3 py-2 font-medium tabular-nums text-primary sm:px-4";

export function AgreementPaper({ header, children }: { header: ReactNode; children: ReactNode }) {
  return (
    <Card className="mx-auto w-full min-w-0 max-w-[52rem] overflow-hidden rounded-2xl border-t-4 border-t-accent">
      <CardHeader className="gap-1.5 border-b p-5 sm:px-9 sm:py-7">{header}</CardHeader>
      <CardContent className="flex min-w-0 flex-col gap-5 p-5 sm:px-9 sm:py-7">{children}</CardContent>
    </Card>
  );
}
