import { createFileRoute } from "@tanstack/react-router";

import { CampusFindPage } from "@/components/campusfind-app";
import { campusFindHead } from "@/lib/campusfind-head";

export const Route = createFileRoute("/report-lost")({
  head: () =>
    campusFindHead(
      "Report Lost Item | CampusFind",
      "Share details about an item you lost on campus.",
    ),
  component: () => <CampusFindPage page="lost" />,
});
