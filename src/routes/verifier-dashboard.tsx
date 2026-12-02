import { createFileRoute } from "@tanstack/react-router";

import { CampusFindPage } from "@/components/campusfind-app";
import { campusFindHead } from "@/lib/campusfind-head";

export const Route = createFileRoute("/verifier-dashboard")({
  head: () =>
    campusFindHead(
      "Verifier dashboard | CampusFind",
      "Review ownership details and coordinate safe campus handovers.",
    ),
  component: () => <CampusFindPage page="verifier" />,
});
