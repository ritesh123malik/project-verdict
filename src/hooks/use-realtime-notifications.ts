"use client";

import { useEffect, useState, useCallback } from "react";

import { supabaseClient } from "@/lib/db/supabase-client";
import type { NotificationItemData } from "@/components/verdict/nav/notification-item";

export interface RealtimeNotificationsData {
  notifications: NotificationItemData[];
  unreadCount: number;
  isLoading: boolean;
  error: string | null;
  markRead: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
}

export function useRealtimeNotifications(): RealtimeNotificationsData {
  const [notifications, setNotifications] = useState<NotificationItemData[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch initial notifications list
  const fetchNotifications = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setNotifications(data.notifications ?? []);
      setUnreadCount(data.unreadCount ?? 0);
      setIsLoading(false);
      setError(null);
    } catch (err: unknown) {
      setError(err.message || "Failed to load notifications");
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    fetchNotifications();

    // Subscribe to pipeline_state_transitions table INSERTs to surface live notification events
    // Supabase Realtime automatically respects RLS when configured
    const channel = supabaseClient
      .channel("user-notifications-realtime")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "pipeline_state_transitions",
        },
        () => {
          if (!isMounted) return;
          // Refetch scoped notification data when a new state transition occurs
          fetchNotifications();
        },
      )
      .subscribe();

    // Clean up channel on unmount to prevent subscription leaks
    return () => {
      isMounted = false;
      supabaseClient.removeChannel(channel);
    };
  }, [fetchNotifications]);

  const markRead = useCallback(async (id: string) => {
    // Optimistic update
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    setUnreadCount((prev) => Math.max(0, prev - 1));

    try {
      await fetch(`/api/notifications/${id}/read`, { method: "PATCH" });
    } catch {
      // Rollback on network failure
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: false } : n)));
      setUnreadCount((prev) => prev + 1);
    }
  }, []);

  const markAllRead = useCallback(async () => {
    const unread = notifications.filter((n) => !n.read);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnreadCount(0);

    try {
      await Promise.all(
        unread.map((n) => fetch(`/api/notifications/${n.id}/read`, { method: "PATCH" })),
      );
    } catch {
      fetchNotifications();
    }
  }, [notifications, fetchNotifications]);

  return {
    notifications,
    unreadCount,
    isLoading,
    error,
    markRead,
    markAllRead,
  };
}
