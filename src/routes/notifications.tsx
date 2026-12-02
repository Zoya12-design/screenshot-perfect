import { createFileRoute } from "@tanstack/react-router";

import { CampusFindPage } from "@/components/campusfind-app";
import { campusFindHead } from "@/lib/campusfind-head";

export const Route = createFileRoute("/notifications")({
  head: () =>
    campusFindHead(
      "Notifications | CampusFind",
      "Check updates on your campus lost-and-found reports and claims.",
    ),
  component: () => <CampusFindPage page="notifications" />,
});
