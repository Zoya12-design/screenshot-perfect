import { createFileRoute } from "@tanstack/react-router";

import { CampusFindPage } from "@/components/campusfind-app";
import { campusFindHead } from "@/lib/campusfind-head";

export const Route = createFileRoute("/")({
  head: () =>
    campusFindHead(
      "CampusFind | Campus lost and found",
      "A campus lost-and-found board for helping items and their people reconnect.",
    ),
  component: () => <CampusFindPage page="home" />,
});
