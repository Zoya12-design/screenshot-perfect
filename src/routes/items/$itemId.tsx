import { createFileRoute } from "@tanstack/react-router";

import { CampusFindPage } from "@/components/campusfind-app";
import { campusFindHead } from "@/lib/campusfind-head";

export const Route = createFileRoute("/items/$itemId")({
  head: () =>
    campusFindHead(
      "Item Details | CampusFind",
      "Review item details, status timeline, and claim verification.",
    ),
  component: ItemDetailRoute,
});

function ItemDetailRoute() {
  const { itemId } = Route.useParams();
  return <CampusFindPage page="detail" itemId={itemId} />;
}
