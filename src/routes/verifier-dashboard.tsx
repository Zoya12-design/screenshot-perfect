import { createFileRoute } from "@tanstack/react-router";

import { CampusFindPage, type VerifierSection } from "@/components/campusfind-app";
import { campusFindHead } from "@/lib/campusfind-head";

const validSections = new Set<VerifierSection>(["queue", "review", "handovers"]);

export const Route = createFileRoute("/verifier-dashboard")({
  validateSearch: (search: Record<string, unknown>): { section?: VerifierSection } => {
    const raw = search["section"];
    if (typeof raw === "string" && validSections.has(raw as VerifierSection)) {
      return { section: raw as VerifierSection };
    }
    return {};
  },
  head: () =>
    campusFindHead(
      "Verifier dashboard | CampusFind",
      "Review ownership details and coordinate safe campus handovers.",
    ),
  component: VerifierDashboardRoute,
});

function VerifierDashboardRoute() {
  const { section } = Route.useSearch();
  return <CampusFindPage page="verifier" verifierSection={section} />;
}
