import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";

import { useAuth } from "@/components/auth-context";
import { supabase } from "@/integrations/supabase/client";
import {
  mapDatabaseError,
  type CampusNotificationRecord,
  type CategoryRow,
  type LocationRow,
} from "@/lib/campusfind-data";

interface CampusFindContextValue {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  categories: CategoryRow[];
  locations: LocationRow[];
  catalogLoading: boolean;
  refreshCatalog: () => Promise<void>;
  notifications: CampusNotificationRecord[];
  unreadCount: number;
  notificationsLoading: boolean;
  refreshNotifications: (silent?: boolean) => Promise<void>;
  markNotificationRead: (id: string) => Promise<boolean>;
  markAllNotificationsRead: () => Promise<boolean>;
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
  const wasDisconnectedRef = useRef(false);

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

  const refreshNotifications = useCallback(
    async (silent = false) => {
      if (!userId) {
        setNotifications([]);
        return;
      }
      if (!silent) {
        setNotificationsLoading(true);
      }
      try {
        const { data, error } = await supabase
          .from("notifications")
          .select("id, user_id, message, is_read, created_at")
          .eq("user_id", userId)
          .order("created_at", { ascending: false });
        if (error) {
          if (!silent) {
            toast.error("Could not load notifications", {
              description: mapDatabaseError(error),
            });
          }
          return;
        }
        if (data) {
          setNotifications(data);
        }
      } finally {
        if (!silent) {
          setNotificationsLoading(false);
        }
      }
    },
    [userId],
  );

  useEffect(() => {
    if (!userId) {
      setSearchQuery("");
      setCategories([]);
      setLocations([]);
      setNotifications([]);
      return;
    }

    wasDisconnectedRef.current = false;
    void refreshCatalog();
    void refreshNotifications();

    const channel = supabase
      .channel(`campusfind-user-realtime-${userId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const incoming = payload.new as CampusNotificationRecord;
          if (!incoming?.id) return;
          setNotifications((current) => {
            if (current.some((entry) => entry.id === incoming.id)) {
              return current;
            }
            return [incoming, ...current];
          });
        },
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const updated = payload.new as CampusNotificationRecord;
          if (!updated?.id) return;
          setNotifications((current) => {
            const exists = current.some((entry) => entry.id === updated.id);
            if (!exists) return [updated, ...current];
            return current.map((entry) => (entry.id === updated.id ? updated : entry));
          });
        },
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const removedId = (payload.old as { id?: string } | null)?.id;
          if (!removedId) return;
          setNotifications((current) => current.filter((entry) => entry.id !== removedId));
        },
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "categories",
        },
        () => {
          void refreshCatalog();
        },
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "locations",
        },
        () => {
          void refreshCatalog();
        },
      )
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          wasDisconnectedRef.current = true;
        } else if (status === "SUBSCRIBED" && wasDisconnectedRef.current) {
          wasDisconnectedRef.current = false;
          void refreshNotifications(true);
          void refreshCatalog();
        }
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [userId, refreshCatalog, refreshNotifications]);

  const markNotificationRead = useCallback(
    async (id: string): Promise<boolean> => {
      if (!userId) return false;
      const existing = notifications.find((entry) => entry.id === id);
      if (existing?.is_read) return true;

      const { error } = await supabase
        .from("notifications")
        .update({ is_read: true })
        .eq("id", id)
        .eq("user_id", userId);
      if (error) {
        toast.error("Could not mark notification as read", {
          description: mapDatabaseError(error),
        });
        return false;
      }
      setNotifications((current) =>
        current.map((entry) => (entry.id === id ? { ...entry, is_read: true } : entry)),
      );
      return true;
    },
    [userId, notifications],
  );

  const markAllNotificationsRead = useCallback(async (): Promise<boolean> => {
    if (!userId) return false;
    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("user_id", userId)
      .eq("is_read", false);
    if (error) {
      toast.error("Could not update notifications", {
        description: mapDatabaseError(error),
      });
      return false;
    }
    setNotifications((current) => current.map((entry) => ({ ...entry, is_read: true })));
    return true;
  }, [userId]);

  const unreadCount = useMemo(
    () => notifications.filter((entry) => !entry.is_read).length,
    [notifications],
  );

  const value = useMemo<CampusFindContextValue>(
    () => ({
      searchQuery,
      setSearchQuery,
      categories,
      locations,
      catalogLoading,
      refreshCatalog,
      notifications,
      unreadCount,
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
      unreadCount,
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
