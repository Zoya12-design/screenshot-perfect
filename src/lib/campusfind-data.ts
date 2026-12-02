import { z } from "zod";

export const itemCategories = [
  "ID Card",
  "Electronics",
  "Books",
  "Keys",
  "Bags",
  "Clothing",
  "Accessories",
] as const;

export const campusLocations = [
  "Library",
  "Cafeteria",
  "CS Block",
  "Admin Block",
  "Sports Ground",
  "Bus Stop",
] as const;

export const itemStatuses = ["Open", "Matched", "Claimed", "Returned"] as const;
export type ItemStatus = (typeof itemStatuses)[number];
export type ItemKind = "Lost" | "Found";
export type ItemCategory = (typeof itemCategories)[number];

export interface CampusItem {
  id: string;
  title: string;
  category: ItemCategory;
  kind: ItemKind;
  location: (typeof campusLocations)[number];
  date: string;
  status: ItemStatus;
  description: string;
  keptAt?: string;
}

export const initialItems: CampusItem[] = [
  {
    id: "item-01",
    title: "Blue stainless steel bottle",
    category: "Accessories",
    kind: "Found",
    location: "Library",
    date: "2026-11-30",
    status: "Matched",
    description:
      "A blue insulated bottle with a small mountain sticker on the side. Found near the quiet study area.",
  },
  {
    id: "item-02",
    title: "Student ID card",
    category: "ID Card",
    kind: "Lost",
    location: "CS Block",
    date: "2026-11-29",
    status: "Open",
    description:
      "A university ID card in a clear sleeve, last seen around the first-floor computer lab.",
  },
  {
    id: "item-03",
    title: "Black wireless earbuds",
    category: "Electronics",
    kind: "Found",
    location: "Cafeteria",
    date: "2026-11-28",
    status: "Open",
    description:
      "Compact black earbuds in a charging case, found on a table near the west windows.",
    keptAt: "Student Services desk",
  },
  {
    id: "item-04",
    title: "Data Structures textbook",
    category: "Books",
    kind: "Lost",
    location: "Library",
    date: "2026-11-27",
    status: "Open",
    description: "The third edition with handwritten notes and a blue bookmark inside.",
  },
  {
    id: "item-05",
    title: "Silver keyring with 3 keys",
    category: "Keys",
    kind: "Found",
    location: "Admin Block",
    date: "2026-11-26",
    status: "Matched",
    description: "Three silver keys on a small round keyring, found by the main reception.",
    keptAt: "Admin reception",
  },
  {
    id: "item-06",
    title: "Navy canvas backpack",
    category: "Bags",
    kind: "Lost",
    location: "Sports Ground",
    date: "2026-11-25",
    status: "Open",
    description: "A navy canvas backpack with a white water bottle in the side pocket.",
  },
  {
    id: "item-07",
    title: "Green knitted scarf",
    category: "Clothing",
    kind: "Found",
    location: "Bus Stop",
    date: "2026-11-24",
    status: "Open",
    description: "A soft green scarf left on the bench beside the north campus stop.",
    keptAt: "Campus security office",
  },
  {
    id: "item-08",
    title: "Gold hoop earring",
    category: "Accessories",
    kind: "Lost",
    location: "Cafeteria",
    date: "2026-11-23",
    status: "Open",
    description: "One small gold-colored hoop earring, likely dropped near the serving counter.",
  },
  {
    id: "item-09",
    title: "Calculus notebook",
    category: "Books",
    kind: "Found",
    location: "CS Block",
    date: "2026-11-23",
    status: "Claimed",
    description: "A spiral notebook with calculus notes and a bright yellow cover.",
    keptAt: "CS Block front desk",
  },
  {
    id: "item-10",
    title: "USB-C laptop charger",
    category: "Electronics",
    kind: "Lost",
    location: "Library",
    date: "2026-11-22",
    status: "Open",
    description: "A 65W USB-C charger with a short braided cable.",
  },
  {
    id: "item-11",
    title: "Black folding umbrella",
    category: "Accessories",
    kind: "Found",
    location: "Admin Block",
    date: "2026-11-21",
    status: "Returned",
    description: "A compact black umbrella found near the elevator lobby.",
    keptAt: "Admin reception",
  },
  {
    id: "item-12",
    title: "Maroon leather wallet",
    category: "Accessories",
    kind: "Lost",
    location: "Sports Ground",
    date: "2026-11-20",
    status: "Open",
    description: "A slim maroon wallet with a few cards and a stitched edge.",
  },
  {
    id: "item-13",
    title: "Smart watch",
    category: "Electronics",
    kind: "Found",
    location: "Cafeteria",
    date: "2026-11-19",
    status: "Matched",
    description: "A dark smartwatch with a charcoal strap, found beside the coffee counter.",
    keptAt: "Student Services desk",
  },
  {
    id: "item-14",
    title: "Blue baseball cap",
    category: "Clothing",
    kind: "Lost",
    location: "Bus Stop",
    date: "2026-11-18",
    status: "Open",
    description: "A plain royal-blue cap with a curved brim.",
  },
  {
    id: "item-15",
    title: "Striped canvas tote",
    category: "Bags",
    kind: "Found",
    location: "Library",
    date: "2026-11-17",
    status: "Open",
    description: "A cream and green striped tote bag, found under a reading-room chair.",
    keptAt: "Library help desk",
  },
  {
    id: "item-16",
    title: "Prescription glasses",
    category: "Accessories",
    kind: "Lost",
    location: "CS Block",
    date: "2026-11-16",
    status: "Open",
    description: "Thin dark frames in a navy fabric case.",
  },
  {
    id: "item-17",
    title: "Student ID card in blue sleeve",
    category: "ID Card",
    kind: "Found",
    location: "Sports Ground",
    date: "2026-11-15",
    status: "Open",
    description: "An ID card in a blue sleeve found near the field entrance.",
    keptAt: "Campus security office",
  },
  {
    id: "item-18",
    title: "Chemistry lab manual",
    category: "Books",
    kind: "Lost",
    location: "Admin Block",
    date: "2026-11-14",
    status: "Open",
    description: "A lab manual with a handwritten name inside the front cover.",
  },
  {
    id: "item-19",
    title: "Earbud charging case",
    category: "Electronics",
    kind: "Found",
    location: "Cafeteria",
    date: "2026-11-13",
    status: "Returned",
    description: "A small white charging case found near the entrance.",
    keptAt: "Student Services desk",
  },
  {
    id: "item-20",
    title: "Two dorm keys",
    category: "Keys",
    kind: "Lost",
    location: "Bus Stop",
    date: "2026-11-12",
    status: "Open",
    description: "Two keys on a red fabric loop, last seen near the southbound stop.",
  },
];

export const makeReportSchema = (today = new Date().toISOString().slice(0, 10)) =>
  z
    .object({
      title: z
        .string()
        .trim()
        .min(3, "Add at least 3 characters.")
        .max(80, "Keep the title under 80 characters."),
      category: z.enum(itemCategories, { error: "Choose a category." }),
      description: z
        .string()
        .trim()
        .min(12, "Add a few details to help identify it.")
        .max(500, "Keep the description under 500 characters."),
      date: z.string().min(1, "Choose the date it was seen."),
      location: z.enum(campusLocations, { error: "Choose a campus location." }),
      contact: z
        .string()
        .trim()
        .min(3, "Add a way for us to reach you.")
        .max(100, "Keep contact details under 100 characters."),
      keptAt: z.string().trim().max(100, "Keep this under 100 characters.").optional(),
    })
    .superRefine((value, context) => {
      if (value.date && value.date > today) {
        context.addIssue({
          code: "custom",
          path: ["date"],
          message: "The date cannot be in the future.",
        });
      }
    });

export type ReportValues = z.infer<ReturnType<typeof makeReportSchema>>;
