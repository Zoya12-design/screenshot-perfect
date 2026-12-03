import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import {
  getDashboardPath,
  mapSignInError,
  mapSignUpError,
  signInSchema,
  signUpSchema,
} from "@/lib/auth-helpers";
import {
  claimProofSchema,
  computeCategoryItemStats,
  computeWeeklyItemStats,
  handoverSchema,
  makeReportSchema,
  mapDatabaseError,
  reviewClaimSchema,
  type CampusItemRecord,
} from "@/lib/campusfind-data";
import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("matches all core app routes", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    expect(router.matchRoutes("/sign-in").at(-1)?.routeId).toBe("/sign-in");
    expect(router.matchRoutes("/sign-up").at(-1)?.routeId).toBe("/sign-up");
    expect(router.matchRoutes("/my-reports").at(-1)?.routeId).toBe("/my-reports");
    expect(router.matchRoutes("/my-claims").at(-1)?.routeId).toBe("/my-claims");
    expect(router.matchRoutes("/student-dashboard").at(-1)?.routeId).toBe("/student-dashboard");
    expect(router.matchRoutes("/notifications").at(-1)?.routeId).toBe("/notifications");
    expect(router.matchRoutes("/verifier-dashboard").at(-1)?.routeId).toBe("/verifier-dashboard");
    expect(router.matchRoutes("/admin-dashboard").at(-1)?.routeId).toBe("/admin-dashboard");
  });
});

describe("Auth helpers", () => {
  it("maps roles from user_roles to the correct dashboard", () => {
    expect(getDashboardPath(["student"])).toBe("/student-dashboard");
    expect(getDashboardPath(["verifier"])).toBe("/verifier-dashboard");
    expect(getDashboardPath(["admin"])).toBe("/admin-dashboard");
  });

  it("validates sign up password strength and confirmation match", () => {
    const weak = signUpSchema.safeParse({
      fullName: "Amara Khan",
      email: "name@gmail.com",
      password: "password",
      confirmPassword: "password",
    });
    expect(weak.success).toBe(false);

    const mismatch = signUpSchema.safeParse({
      fullName: "Amara Khan",
      email: "name@gmail.com",
      password: "Password123",
      confirmPassword: "Password456",
    });
    expect(mismatch.success).toBe(false);

    const valid = signUpSchema.safeParse({
      fullName: "Amara Khan",
      email: "name@gmail.com",
      password: "Password123",
      confirmPassword: "Password123",
    });
    expect(valid.success).toBe(true);
  });

  it("validates sign in input", () => {
    expect(signInSchema.safeParse({ email: "bad", password: "abc" }).success).toBe(false);
    expect(
      signInSchema.safeParse({ email: "name@gmail.com", password: "Password123" }).success,
    ).toBe(true);
  });

  it("maps Supabase auth errors to clear messages", () => {
    expect(mapSignInError({ message: "Invalid login credentials" })).toContain(
      "Incorrect email or password",
    );
    expect(mapSignUpError({ message: "User already registered" }).message).toContain(
      "already registered",
    );
    expect(mapSignUpError({ code: "weak_password", message: "Weak password" }).message).toContain(
      "too weak",
    );
  });
});

describe("CampusFind validation and error mapping", () => {
  it("validates report title length (3-100) and rejects future dates", () => {
    const schema = makeReportSchema("2026-05-10");

    expect(
      schema.safeParse({
        title: "ID",
        categoryId: "cat-1",
        description: "Lost near the main library entrance yesterday.",
        date: "2026-05-09",
        locationId: "loc-1",
      }).success,
    ).toBe(false);

    expect(
      schema.safeParse({
        title: "A".repeat(101),
        categoryId: "cat-1",
        description: "Lost near the main library entrance yesterday.",
        date: "2026-05-09",
        locationId: "loc-1",
      }).success,
    ).toBe(false);

    expect(
      schema.safeParse({
        title: "Silver MacBook Air",
        categoryId: "cat-1",
        description: "Lost near the main library entrance yesterday.",
        date: "2026-05-12",
        locationId: "loc-1",
      }).success,
    ).toBe(false);

    expect(
      schema.safeParse({
        title: "Silver MacBook Air",
        categoryId: "cat-1",
        description: "Lost near the main library entrance yesterday.",
        date: "2026-05-10",
        locationId: "loc-1",
      }).success,
    ).toBe(true);
  });

  it("enforces minimum 10 characters for claim proof and validates handover/review schemas", () => {
    expect(claimProofSchema.safeParse({ proofText: "too short" }).success).toBe(false);
    expect(
      claimProofSchema.safeParse({ proofText: "Serial ends in 9482 with a blue sticker." }).success,
    ).toBe(true);

    expect(reviewClaimSchema.safeParse({ note: "ok" }).success).toBe(false);
    expect(
      reviewClaimSchema.safeParse({ note: "Verified student ID and sticker details." }).success,
    ).toBe(true);

    expect(handoverSchema.safeParse({ receivedByName: "A", notes: "" }).success).toBe(false);
    expect(
      handoverSchema.safeParse({ receivedByName: "Nadia Patel", notes: "Checked student ID" })
        .success,
    ).toBe(true);
  });

  it("maps database constraint and RLS errors to friendly messages", () => {
    expect(
      mapDatabaseError({
        code: "23505",
        message: 'duplicate key value violates unique constraint "claims_item_id_claimant_id_key"',
      }),
    ).toBe("You have already submitted a claim for this item.");

    expect(
      mapDatabaseError({
        code: "42501",
        message: "new row violates row-level security policy",
      }),
    ).toBe("You do not have permission to perform this action.");

    expect(
      mapDatabaseError({
        code: "PGRST116",
        message: "JSON object requested, multiple (or no) rows returned",
      }),
    ).toContain("no longer exists or its status changed");
  });

  it("computes items per week and items per category for the admin dashboard", () => {
    const sampleItems: CampusItemRecord[] = [
      {
        id: "1",
        title: "Laptop",
        type: "lost",
        status: "open",
        description: null,
        date_occurred: "2026-05-04",
        stored_at: null,
        reported_by: "u1",
        created_at: "2026-05-04T10:00:00Z",
        category_id: "c1",
        location_id: "l1",
        categoryName: "Electronics",
        locationName: "Library",
      },
      {
        id: "2",
        title: "Charger",
        type: "found",
        status: "returned",
        description: null,
        date_occurred: "2026-05-06",
        stored_at: "Desk",
        reported_by: "u2",
        created_at: "2026-05-06T10:00:00Z",
        category_id: "c1",
        location_id: "l1",
        categoryName: "Electronics",
        locationName: "Library",
      },
      {
        id: "3",
        title: "Keys",
        type: "found",
        status: "open",
        description: null,
        date_occurred: "2026-05-12",
        stored_at: "Desk",
        reported_by: "u2",
        created_at: "2026-05-12T10:00:00Z",
        category_id: "c2",
        location_id: "l1",
        categoryName: "Keys",
        locationName: "Library",
      },
    ];

    const weekly = computeWeeklyItemStats(sampleItems);
    expect(weekly).toHaveLength(2);
    expect(weekly[0]).toMatchObject({ key: "2026-05-04", count: 2, width: 100 });
    expect(weekly[1]).toMatchObject({ key: "2026-05-11", count: 1, width: 50 });

    const byCategory = computeCategoryItemStats(sampleItems, [
      { id: "c1", name: "Electronics" },
      { id: "c2", name: "Keys" },
      { id: "c3", name: "Bags" },
    ]);
    expect(byCategory.map((row) => [row.label, row.count])).toEqual([
      ["Electronics", 2],
      ["Keys", 1],
      ["Bags", 0],
    ]);
  });
});
