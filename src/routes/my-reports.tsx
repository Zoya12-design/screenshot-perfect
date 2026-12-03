import { createFileRoute } from "@tanstack/react-router";

import { CampusFindPage } from "@/components/campusfind-app";
import { campusFindHead } from "@/lib/campusfind-head";

export const Route = createFileRoute("/my-reports")({
  head: () =>
    campusFindHead(
      "My reports | CampusFind",
      "View, edit, or delete your open lost and found reports.",
    ),
  component: () => <CampusFindPage page="my-reports" />,
});
