import * as React from "react";

import { NotificationItem, NotificationItemData } from "./notification-item";

import { EmptyState } from "@/components/verdict/shared/empty-state";
import { FilterChipGroup } from "@/components/verdict/shared/filter-chip-group";

interface NotificationPanelProps {
  notifications: NotificationItemData[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  panelRef: React.RefObject<HTMLDivElement>;
}

export const NotificationPanel = React.forwardRef<HTMLDivElement, NotificationPanelProps>(
  ({ notifications, onMarkRead, onMarkAllRead, panelRef }, ref) => {
    const [filterState, setFilterState] = React.useState<"all" | "unread">("all");

    const unreadCount = notifications.filter((n) => !n.read).length;
    const filteredNotifications = notifications.filter((n) => {
      if (filterState === "unread") return !n.read;
      return true;
    });

    return (
      <div
        ref={ref}
        role="region"
        aria-label="Notifications panel"
        id="notification-panel"
        className="absolute top-[calc(100%+8px)] right-0 w-[380px] max-h-[520px] bg-canvas border border-hairline shadow-lg z-50 flex flex-col overflow-hidden font-body"
      >
        {/* Panel header */}
        <div className="flex items-center justify-between px-md py-sm border-b border-hairline shrink-0">
          <h2 className="text-heading-md font-heading text-ink uppercase tracking-tight">
            NOTIFICATIONS
          </h2>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="text-caption-sm font-ui text-mute hover:text-ink underline underline-offset-2 transition-colors"
            >
              Mark all as read
            </button>
          )}
        </div>

        {/* Filter Chip Strip */}
        <div className="px-md py-xs border-b border-hairline-soft bg-soft-cloud shrink-0">
          <FilterChipGroup
            label="Filter notifications"
            options={[
              { value: "all", label: "All", count: notifications.length },
              { value: "unread", label: "Unread", count: unreadCount },
            ]}
            selectedValue={filterState}
            onChange={(val) => setFilterState(val as "all" | "unread")}
          />
        </div>

        {/* Notification list */}
        <div className="overflow-y-auto flex-1" role="list" aria-label="Notification items">
          {filteredNotifications.length === 0 ? (
            <div className="p-md">
              <EmptyState
                icon="🔔"
                heading={filterState === "unread" ? "No Unread Notifications" : "No Notifications"}
                body={
                  filterState === "unread"
                    ? "You have marked all notifications as read."
                    : "Pipeline completions, retries, and trust-score events will appear here."
                }
              />
            </div>
          ) : (
            filteredNotifications.map((n) => (
              <div key={n.id} role="listitem">
                <NotificationItem notification={n} onMarkRead={onMarkRead} />
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {notifications.length > 0 && (
          <div className="px-md py-sm border-t border-hairline-soft shrink-0">
            <p className="text-caption-sm text-mute font-body">
              {unreadCount} unread · Supabase Realtime active
            </p>
          </div>
        )}
      </div>
    );
  },
);

NotificationPanel.displayName = "NotificationPanel";
