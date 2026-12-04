import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import {
  getDashboardPath,
  getPostSignInPath,
  mapSignInError,
  mapSignUpError,
  sanitizeRedirectPath,
  signInSchema,
  signUpSchema,
  validateAuthRedirectSearch,
} from "@/lib/auth-helpers";
import {
  claimProofSchema,
  computeCategoryItemStats,
  computeWeeklyItemStats,
  getPaginationRange,
  handoverSchema,
  makeReportSchema,
  mapDatabaseError,
  paginateItems,
  reviewClaimSchema,
  sortClaimsByDate,
  sortReportsByDate,
  validateBrowseSearch,
  validateMyClaimsSearch,
  validateMyReportsSearch,
  type CampusClaimRecord,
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
    expect(router.matchRoutes("/browse").at(-1)?.routeId).toBe("/browse");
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

  it("sanitizes redirect paths and resolves post-sign-in destinations safely", () => {
    expect(sanitizeRedirectPath("/browse?page=2&type=found")).toBe("/browse?page=2&type=found");
    expect(sanitizeRedirectPath("/verifier-dashboard?section=handovers")).toBe(
      "/verifier-dashboard?section=handovers",
    );
    expect(sanitizeRedirectPath("https://evil.com/browse")).toBeUndefined();
    expect(sanitizeRedirectPath("//evil.com/browse")).toBeUndefined();
    expect(sanitizeRedirectPath("/\\evil")).toBeUndefined();
    expect(sanitizeRedirectPath("/sign-in?redirect=/browse")).toBeUndefined();
    expect(sanitizeRedirectPath("/sign-up")).toBeUndefined();

    expect(validateAuthRedirectSearch({ redirect: "/browse?page=2" })).toEqual({
      redirect: "/browse?page=2",
    });
    expect(validateAuthRedirectSearch({ redirect: "https://evil.com" })).toEqual({});

    expect(getPostSignInPath(["student"], "/browse?page=2")).toBe("/browse?page=2");
    expect(getPostSignInPath(["verifier"], "/verifier-dashboard?section=handovers")).toBe(
      "/verifier-dashboard?section=handovers",
    );
    expect(getPostSignInPath(["admin"], "/admin-dashboard?tab=Users")).toBe(
      "/admin-dashboard?tab=Users",
    );
    expect(getPostSignInPath(["verifier"], "/")).toBe("/verifier-dashboard");
    expect(getPostSignInPath(["student"], "/")).toBe("/");
    expect(getPostSignInPath(["admin"], undefined)).toBe("/admin-dashboard");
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

    expect(
      mapDatabaseError({
        code: "23502",
        message: 'null value in column "title" violates not-null constraint',
      }),
    ).toBe("Please complete all required fields before saving.");

    expect(
      mapDatabaseError({
        message: "TypeError: Failed to fetch",
      }),
    ).toContain("Could not connect to the server");

    expect(
      mapDatabaseError({
        message: 'column "foo" of relation "items" does not exist',
      }),
    ).toBe("Something went wrong while saving. Please try again.");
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

describe("List filters, sorting, and pagination helpers", () => {
  it("validates and normalizes Browse, My Reports, and My Claims URL search params", () => {
    expect(
      validateBrowseSearch({
        q: "  bottle ",
        type: "found",
        category: "cat-1",
        location: "all",
        status: "open",
        date: "week",
        sort: "title_asc",
        page: "3",
      }),
    ).toEqual({
      q: "  bottle ",
      type: "found",
      category: "cat-1",
      status: "open",
      date: "week",
      sort: "title_asc",
      page: 3,
    });

    expect(
      validateBrowseSearch({
        q: "   ",
        type: "invalid",
        sort: "newest",
        page: "1",
      }),
    ).toEqual({});

    expect(validateMyReportsSearch({ status: "claimed", sort: "oldest", page: 2 })).toEqual({
      status: "claimed",
      sort: "oldest",
      page: 2,
    });

    expect(validateMyClaimsSearch({ status: "approved", sort: "newest", page: "0" })).toEqual({
      status: "approved",
    });
  });

  it("paginates items accurately and builds bounded page ranges", () => {
    const data = Array.from({ length: 26 }, (_, idx) => idx + 1);
    const page1 = paginateItems(data, 1, 12);
    expect(page1.currentPage).toBe(1);
    expect(page1.totalPages).toBe(3);
    expect(page1.startItem).toBe(1);
    expect(page1.endItem).toBe(12);
    expect(page1.pageItems).toHaveLength(12);

    const page3 = paginateItems(data, 99, 12);
    expect(page3.currentPage).toBe(3);
    expect(page3.startItem).toBe(25);
    expect(page3.endItem).toBe(26);
    expect(page3.pageItems).toEqual([25, 26]);

    expect(getPaginationRange(1, 3)).toEqual([1, 2, 3]);
    expect(getPaginationRange(5, 10)).toEqual([1, "ellipsis", 4, 5, 6, "ellipsis", 10]);
  });

  it("sorts reports and claims by date", () => {
    const reports: CampusItemRecord[] = [
      {
        id: "r1",
        title: "Older",
        type: "lost",
        status: "open",
        description: null,
        date_occurred: "2026-05-01",
        stored_at: null,
        reported_by: "u1",
        created_at: "2026-05-01T10:00:00Z",
        category_id: "c1",
        location_id: "l1",
        categoryName: "Keys",
        locationName: "Library",
      },
      {
        id: "r2",
        title: "Newer",
        type: "found",
        status: "open",
        description: null,
        date_occurred: "2026-05-05",
        stored_at: null,
        reported_by: "u1",
        created_at: "2026-05-05T10:00:00Z",
        category_id: "c1",
        location_id: "l1",
        categoryName: "Keys",
        locationName: "Library",
      },
    ];
    expect(sortReportsByDate(reports, "newest").map((r) => r.id)).toEqual(["r2", "r1"]);
    expect(sortReportsByDate(reports, "oldest").map((r) => r.id)).toEqual(["r1", "r2"]);

    const claims: CampusClaimRecord[] = [
      {
        id: "cl1",
        item_id: "r1",
        claimant_id: "u2",
        proof_text: "Blue lanyard",
        status: "pending",
        reviewed_by: null,
        reviewed_at: null,
        review_note: null,
        created_at: "2026-05-02T09:00:00Z",
        item: null,
        claimant: null,
        handover: null,
      },
      {
        id: "cl2",
        item_id: "r2",
        claimant_id: "u3",
        proof_text: "Silver ring",
        status: "approved",
        reviewed_by: null,
        reviewed_at: null,
        review_note: null,
        created_at: "2026-05-06T09:00:00Z",
        item: null,
        claimant: null,
        handover: null,
      },
    ];
    expect(sortClaimsByDate(claims, "oldest").map((c) => c.id)).toEqual(["cl1", "cl2"]);
    expect(sortClaimsByDate(claims, "newest").map((c) => c.id)).toEqual(["cl2", "cl1"]);
  });
});
