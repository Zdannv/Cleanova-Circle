import prisma from "../../../lib/prisma";
import { LANDING_TEXT_KEYS, resolveSections, type LandingTextKey } from "../../../lib/landing";
import LandingEditor from "./LandingEditor";

export const dynamic = "force-dynamic";

export default async function AdminLandingPage() {
  const row = await prisma.landingPage.findUnique({ where: { id: "default" } });

  const texts = Object.fromEntries(LANDING_TEXT_KEYS.map((k) => [k, (row?.[k] as string | undefined) ?? ""])) as Record<LandingTextKey, string>;

  return <LandingEditor initialTexts={texts} initialSections={resolveSections(row?.sections)} hasCustomSections={!!row?.sections} />;
}
