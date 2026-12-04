import { createFileRoute } from "@tanstack/react-router";

import { CampusFindPage } from "@/components/campusfind-app";
import { campusFindHead } from "@/lib/campusfind-head";

export const Route = createFileRoute("/how-it-works")({
  head: () =>
    campusFindHead(
      "How It Works | CampusFind",
      "Learn how CampusFind helps reunite lost items with their owners.",
    ),
  component: () => <CampusFindPage page="how" />,
});
