"use client";

import * as React from "react";

import { NotificationPanel } from "./notification-panel";
import type { NotificationItemData } from "./notification-item";

import { LoadingState } from "@/components/verdict/shared/loading-state";
import { useRealtimeNotifications } from "@/src/hooks/use-realtime-notifications";

export function NotificationBell() {
  const [isOpen, setIsOpen] = React.useState(false);
  const { notifications, unreadCount, isLoading, markRead, markAllRead } =
    useRealtimeNotifications();

  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const panelRef = React.useRef<HTMLDivElement>(null);

  // Keyboard and outside-click handling
  React.useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
        triggerRef.current?.focus(); // Return focus to bell on Escape
      }
    };

    const handleClickOutside = (e: MouseEvent) => {
      if (
        panelRef.current &&
        !panelRef.current.contains(e.target as Node) &&
        triggerRef.current &&
        !triggerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  // Move focus into panel when it opens
  React.useEffect(() => {
    if (isOpen && panelRef.current) {
      const firstFocusable = panelRef.current.querySelector<HTMLElement>(
        "button, a, [tabindex]:not([tabindex='-1'])",
      );
      firstFocusable?.focus();
    }
  }, [isOpen]);

  const handleToggle = () => setIsOpen((prev) => !prev);

  return (
    <div className="relative">
      {/* Bell trigger — component.button-icon-circular: 40px, rounded-full */}
      <button
        ref={triggerRef}
        type="button"
        onClick={handleToggle}
        aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ""}`}
        aria-expanded={isOpen}
        aria-controls="notification-panel"
        aria-haspopup="true"
        className="w-[40px] h-[40px] rounded-full bg-canvas border border-hairline flex items-center justify-center text-ink hover:bg-soft-cloud transition-colors focus:outline-none focus:ring-1 focus:ring-ink relative"
      >
        {/* Bell SVG icon */}
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>

        {/* Unread count badge — badge-promo caption-sm/rounded-full adaptation */}
        {unreadCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute -top-[4px] -right-[4px] min-w-[18px] h-[18px] bg-ink text-on-primary rounded-full text-[10px] font-ui font-bold flex items-center justify-center px-[4px] leading-none"
          >
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {/* Notification panel */}
      {isOpen &&
        (isLoading ? (
          <div
            id="notification-panel"
            role="region"
            aria-label="Notifications loading"
            className="absolute top-[calc(100%+8px)] right-0 w-[360px] bg-canvas border border-hairline shadow-lg z-50 p-lg"
          >
            <LoadingState variant="text" rows={3} label="Loading notifications…" />
          </div>
        ) : (
          <NotificationPanel
            ref={panelRef}
            notifications={notifications}
            onMarkRead={markRead}
            onMarkAllRead={markAllRead}
            panelRef={panelRef as React.RefObject<HTMLDivElement>}
          />
        ))}
    </div>
  );
}
