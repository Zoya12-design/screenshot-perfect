import { createFileRoute } from "@tanstack/react-router";

import { CampusFindPage } from "@/components/campusfind-app";
import { campusFindHead } from "@/lib/campusfind-head";

export const Route = createFileRoute("/student-dashboard")({
  head: () =>
    campusFindHead(
      "Student Dashboard | CampusFind",
      "Keep track of your lost item reports, claims, and possible matches.",
    ),
  component: () => <CampusFindPage page="student" />,
});
