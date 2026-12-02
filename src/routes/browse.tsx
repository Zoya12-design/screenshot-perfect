import { createFileRoute } from "@tanstack/react-router";

import { CampusFindPage } from "@/components/campusfind-app";
import { campusFindHead } from "@/lib/campusfind-head";

export const Route = createFileRoute("/browse")({
  head: () =>
    campusFindHead(
      "Browse items | CampusFind",
      "Search recent lost and found reports across campus.",
    ),
  component: () => <CampusFindPage page="browse" />,
});
