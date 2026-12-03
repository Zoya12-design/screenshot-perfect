import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { useAuth } from "@/components/auth-context";
import { supabase } from "@/integrations/supabase/client";
import type { CampusNotificationRecord, CategoryRow, LocationRow } from "@/lib/campusfind-data";

interface CampusFindContextValue {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  categories: CategoryRow[];
  locations: LocationRow[];
  catalogLoading: boolean;
  refreshCatalog: () => Promise<void>;
  notifications: CampusNotificationRecord[];
  notificationsLoading: boolean;
  refreshNotifications: () => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
}

const CampusFindContext = createContext<CampusFindContextValue | null>(null);

export function CampusFindProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [locations, setLocations] = useState<LocationRow[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [notifications, setNotifications] = useState<CampusNotificationRecord[]>([]);
  const [notificationsLoading, setNotificationsLoading] = useState(false);

  const userId = user?.id ?? null;

  const refreshCatalog = useCallback(async () => {
    if (!userId) {
      setCategories([]);
      setLocations([]);
      return;
    }
    setCatalogLoading(true);
    try {
      const [catRes, locRes] = await Promise.all([
        supabase.from("categories").select("id, name").order("name", { ascending: true }),
        supabase.from("locations").select("id, name").order("name", { ascending: true }),
      ]);
      if (!catRes.error && catRes.data) {
        setCategories(catRes.data);
      }
      if (!locRes.error && locRes.data) {
        setLocations(locRes.data);
      }
    } finally {
      setCatalogLoading(false);
    }
  }, [userId]);

  const refreshNotifications = useCallback(async () => {
    if (!userId) {
      setNotifications([]);
      return;
    }
    setNotificationsLoading(true);
    try {
      const { data, error } = await supabase
        .from("notifications")
        .select("id, user_id, message, is_read, created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });
      if (!error && data) {
        setNotifications(data);
      }
    } finally {
      setNotificationsLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void refreshCatalog();
    void refreshNotifications();
  }, [refreshCatalog, refreshNotifications]);

  const markNotificationRead = useCallback(
    async (id: string) => {
      if (!userId) return;
      const { error } = await supabase
        .from("notifications")
        .update({ is_read: true })
        .eq("id", id)
        .eq("user_id", userId);
      if (!error) {
        setNotifications((current) =>
          current.map((entry) => (entry.id === id ? { ...entry, is_read: true } : entry)),
        );
      }
    },
    [userId],
  );

  const markAllNotificationsRead = useCallback(async () => {
    if (!userId) return;
    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("user_id", userId)
      .eq("is_read", false);
    if (!error) {
      setNotifications((current) => current.map((entry) => ({ ...entry, is_read: true })));
    }
  }, [userId]);

  const value = useMemo<CampusFindContextValue>(
    () => ({
      searchQuery,
      setSearchQuery,
      categories,
      locations,
      catalogLoading,
      refreshCatalog,
      notifications,
      notificationsLoading,
      refreshNotifications,
      markNotificationRead,
      markAllNotificationsRead,
    }),
    [
      searchQuery,
      categories,
      locations,
      catalogLoading,
      refreshCatalog,
      notifications,
      notificationsLoading,
      refreshNotifications,
      markNotificationRead,
      markAllNotificationsRead,
    ],
  );

  return <CampusFindContext.Provider value={value}>{children}</CampusFindContext.Provider>;
}

export function useCampusFind() {
  const context = useContext(CampusFindContext);
  if (!context) throw new Error("useCampusFind must be used within CampusFindProvider.");
  return context;
}
