import Link from "next/link";

export interface NotificationItemData {
  id: string;
  type: "completed" | "retry" | "failed" | "info";
  title: string;
  prNumber: number;
  repoFullName: string;
  href: string;
  timestamp: string;
  read: boolean;
}

interface NotificationItemProps {
  notification: NotificationItemData;
  onMarkRead: (id: string) => void;
}

const TYPE_ICONS: Record<string, { dot: string; label: string }> = {
  completed: { dot: "bg-success", label: "Complete" },
  retry: { dot: "bg-info", label: "Retry" },
  failed: { dot: "bg-sale", label: "Failed" },
  info: { dot: "bg-mute", label: "Update" },
};

function formatTimestamp(ts: string): string {
  const date = new Date(ts);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return "just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}

export function NotificationItem({ notification, onMarkRead }: NotificationItemProps) {
  const { dot, label } = TYPE_ICONS[notification.type] || TYPE_ICONS.info;

  return (
    <Link
      href={notification.href}
      onClick={() => onMarkRead(notification.id)}
      className={`flex items-start gap-sm p-md border-b border-hairline-soft hover:bg-soft-cloud transition-colors group ${
        notification.read ? "opacity-60" : ""
      }`}
    >
      {/* Status dot */}
      <div className="pt-[5px] shrink-0">
        <div
          className={`w-[8px] h-[8px] rounded-full ${dot} ${!notification.read ? "ring-2 ring-offset-1 ring-hairline" : ""}`}
          aria-hidden="true"
        />
      </div>

      {/* Text content */}
      <div className="flex-1 min-w-0 space-y-[2px]">
        <p
          className={`text-body-md leading-snug font-body text-ink ${!notification.read ? "font-medium" : ""}`}
        >
          {notification.title}
        </p>
        <div className="flex items-center gap-xs">
          <span className="text-caption-sm text-mute font-mono uppercase">{label}</span>
          <span className="text-caption-sm text-mute">·</span>
          <time className="text-caption-sm text-mute font-mono" dateTime={notification.timestamp}>
            {formatTimestamp(notification.timestamp)}
          </time>
        </div>
      </div>

      {/* Unread indicator pip */}
      {!notification.read && (
        <div
          className="w-[6px] h-[6px] rounded-full bg-ink shrink-0 mt-[6px]"
          aria-label="Unread"
        />
      )}
    </Link>
  );
}
