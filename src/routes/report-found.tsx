import { createFileRoute } from "@tanstack/react-router";

import { CampusFindPage } from "@/components/campusfind-app";
import { campusFindHead } from "@/lib/campusfind-head";

export const Route = createFileRoute("/report-found")({
  head: () =>
    campusFindHead(
      "Report a found item | CampusFind",
      "Post an item you found on campus so its owner can claim it.",
    ),
  component: () => <CampusFindPage page="found" />,
});
