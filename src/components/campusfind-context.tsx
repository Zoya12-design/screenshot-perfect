import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

import { initialItems, type CampusItem, type ItemStatus } from "@/lib/campusfind-data";

export type CampusRole = "Student" | "Verifier" | "Admin";
export type ClaimStatus = "In review" | "Approved" | "Rejected" | "Handed over";

export interface CampusClaim {
  id: string;
  itemId: string;
  itemTitle: string;
  claimant: string;
  submittedAt: string;
  status: ClaimStatus;
  proof: string;
}

export interface CampusNotification {
  id: string;
  title: string;
  detail: string;
  time: string;
  read: boolean;
  tone: "match" | "claim" | "return" | "tip";
}

interface CampusFindContextValue {
  role: CampusRole;
  setRole: (role: CampusRole) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  items: CampusItem[];
  addItem: (item: Omit<CampusItem, "id">) => string;
  updateItemStatus: (id: string, status: ItemStatus) => void;
  claims: CampusClaim[];
  submitClaim: (item: CampusItem, proof: string) => void;
  reviewClaim: (id: string, status: Exclude<ClaimStatus, "In review">) => void;
  notifications: CampusNotification[];
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
}

const CampusFindContext = createContext<CampusFindContextValue | null>(null);

const demoClaims: CampusClaim[] = [
  {
    id: "claim-01",
    itemId: "item-01",
    itemTitle: "Blue stainless steel bottle",
    claimant: "Amara K.",
    submittedAt: "Today, 10:42 AM",
    status: "In review",
    proof: "There is a small mountain sticker on the back, and the lid has a silver loop.",
  },
  {
    id: "claim-02",
    itemId: "item-05",
    itemTitle: "Silver keyring with 3 keys",
    claimant: "Noah R.",
    submittedAt: "Today, 9:18 AM",
    status: "In review",
    proof: "One key has a blue plastic cap. I lost them just outside the reception desk.",
  },
  {
    id: "claim-03",
    itemId: "item-09",
    itemTitle: "Calculus notebook",
    claimant: "Leila M.",
    submittedAt: "Yesterday",
    status: "Approved",
    proof: "My name is written on the inside cover, and page 18 has a marked example.",
  },
];

const demoNotifications: CampusNotification[] = [
  {
    id: "notice-01",
    title: "A possible match was found",
    detail: "Blue stainless steel bottle · Library",
    time: "12 min ago",
    read: false,
    tone: "match",
  },
  {
    id: "notice-02",
    title: "Your claim is being reviewed",
    detail: "Calculus notebook · CS Block",
    time: "1 hour ago",
    read: false,
    tone: "claim",
  },
  {
    id: "notice-03",
    title: "A found item is waiting nearby",
    detail: "Black wireless earbuds · Cafeteria",
    time: "Yesterday",
    read: true,
    tone: "tip",
  },
  {
    id: "notice-04",
    title: "An item was returned to its owner",
    detail: "Black folding umbrella · Admin Block",
    time: "Yesterday",
    read: true,
    tone: "return",
  },
];

export function CampusFindProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<CampusRole>("Student");
  const [searchQuery, setSearchQuery] = useState("");
  const [items, setItems] = useState(initialItems);
  const [claims, setClaims] = useState(demoClaims);
  const [notifications, setNotifications] = useState(demoNotifications);

  const value = useMemo<CampusFindContextValue>(
    () => ({
      role,
      setRole,
      searchQuery,
      setSearchQuery,
      items,
      addItem: (item) => {
        const id = `item-${Date.now()}`;
        setItems((current) => [{ ...item, id }, ...current]);
        return id;
      },
      updateItemStatus: (id, status) => {
        setItems((current) => current.map((item) => (item.id === id ? { ...item, status } : item)));
      },
      claims,
      submitClaim: (item, proof) => {
        const id = `claim-${Date.now()}`;
        setClaims((current) => [
          {
            id,
            itemId: item.id,
            itemTitle: item.title,
            claimant: "You",
            submittedAt: "Just now",
            status: "In review",
            proof,
          },
          ...current,
        ]);
        setItems((current) =>
          current.map((entry) => (entry.id === item.id ? { ...entry, status: "Claimed" } : entry)),
        );
        setNotifications((current) => [
          {
            id: `notice-${Date.now()}`,
            title: "Your claim was submitted",
            detail: `${item.title} · ${item.location}`,
            time: "Just now",
            read: false,
            tone: "claim",
          },
          ...current,
        ]);
      },
      reviewClaim: (id, status) => {
        setClaims((current) =>
          current.map((claim) => (claim.id === id ? { ...claim, status } : claim)),
        );
        const claim = claims.find((entry) => entry.id === id);
        if (claim && status === "Approved") {
          setItems((current) =>
            current.map((item) =>
              item.id === claim.itemId ? { ...item, status: "Matched" } : item,
            ),
          );
        }
      },
      notifications,
      markNotificationRead: (id) => {
        setNotifications((current) =>
          current.map((notification) =>
            notification.id === id ? { ...notification, read: true } : notification,
          ),
        );
      },
      markAllNotificationsRead: () => {
        setNotifications((current) =>
          current.map((notification) => ({ ...notification, read: true })),
        );
      },
    }),
    [role, searchQuery, items, claims, notifications],
  );

  return <CampusFindContext.Provider value={value}>{children}</CampusFindContext.Provider>;
}

export function useCampusFind() {
  const context = useContext(CampusFindContext);
  if (!context) throw new Error("useCampusFind must be used within CampusFindProvider.");
  return context;
}
