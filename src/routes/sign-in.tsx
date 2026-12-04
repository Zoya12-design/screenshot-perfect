import { createFileRoute } from "@tanstack/react-router";

import { SignInPage } from "@/components/auth-pages";
import { campusFindHead } from "@/lib/campusfind-head";

export const Route = createFileRoute("/sign-in")({
  head: () =>
    campusFindHead("Sign In | CampusFind", "Sign in with your email to access CampusFind."),
  component: SignInPage,
});
