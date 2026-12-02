import { createFileRoute } from "@tanstack/react-router";

import { CampusFindPage } from "@/components/campusfind-app";
import { campusFindHead } from "@/lib/campusfind-head";

export const Route = createFileRoute("/report-lost")({
  head: () =>
    campusFindHead(
      "Report a lost item | CampusFind",
      "Share details about an item you lost on campus.",
    ),
  component: () => <CampusFindPage page="lost" />,
});
