"use client";

import * as React from "react";

import { ToggleControl } from "./toggle-control";

interface PreferencesState {
  emailOnVerdict: boolean;
  webhookNotifications: boolean;
  retryAlerts: boolean;
  weeklyDigest: boolean;
}

interface NotificationPreferencesProps {
  initialPreferences?: PreferencesState;
}

export function NotificationPreferences({ initialPreferences }: NotificationPreferencesProps) {
  const [preferences, setPreferences] = React.useState<PreferencesState>(
    initialPreferences || {
      emailOnVerdict: true,
      webhookNotifications: true,
      retryAlerts: true,
      weeklyDigest: false,
    },
  );

  const [savingKey, setSavingKey] = React.useState<string | null>(null);

  const handleToggle = async (key: keyof PreferencesState, value: boolean) => {
    setSavingKey(key);
    const previous = { ...preferences };

    // Optimistic UI Update
    setPreferences((prev) => ({ ...prev, [key]: value }));

    try {
      const res = await fetch("/api/user/notification-preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [key]: value }),
      });

      if (!res.ok) {
        throw new Error("Failed to save preference");
      }
    } catch {
      // Rollback on failure
      setPreferences(previous);
      alert(`Could not save preference for ${key}. Reverting.`);
    } finally {
      setSavingKey(null);
    }
  };

  return (
    <div className="bg-canvas p-section border border-hairline space-y-md font-body">
      <div className="border-b border-hairline pb-xs">
        <h2 className="text-heading-md font-heading text-ink uppercase tracking-tight">
          NOTIFICATION PREFERENCES
        </h2>
      </div>

      {/* FAQ Row Pattern for Preference Categories */}
      <div className="divide-y divide-hairline">
        {/* Preference 1: Email Notifications */}
        <div className="py-lg flex items-center justify-between gap-md">
          <div className="space-y-[2px]">
            <div className="text-body-strong font-heading text-ink text-[16px]">
              Verdict Completion Email Alerts
            </div>
            <p className="text-caption-md text-mute font-body">
              Receive an instant email summary whenever a PR pipeline run finishes evaluation.
            </p>
          </div>
          <ToggleControl
            id="toggle-email-verdict"
            label="Email Alerts"
            checked={preferences.emailOnVerdict}
            onChange={(val) => handleToggle("emailOnVerdict", val)}
            disabled={savingKey === "emailOnVerdict"}
          />
        </div>

        {/* Preference 2: Webhook Post-backs */}
        <div className="py-lg flex items-center justify-between gap-md">
          <div className="space-y-[2px]">
            <div className="text-body-strong font-heading text-ink text-[16px]">
              GitHub PR Check Status Post-backs
            </div>
            <p className="text-caption-md text-mute font-body">
              Automatically post Trust Score status check badges directly to GitHub PR threads.
            </p>
          </div>
          <ToggleControl
            id="toggle-webhook-notifications"
            label="GitHub Post-backs"
            checked={preferences.webhookNotifications}
            onChange={(val) => handleToggle("webhookNotifications", val)}
            disabled={savingKey === "webhookNotifications"}
          />
        </div>

        {/* Preference 3: Retry Round Invocations */}
        <div className="py-lg flex items-center justify-between gap-md">
          <div className="space-y-[2px]">
            <div className="text-body-strong font-heading text-ink text-[16px]">
              Codex Autonomous Repair Invocations
            </div>
            <p className="text-caption-md text-mute font-body">
              Trigger Codex retry rounds automatically when empirical test checks fail.
            </p>
          </div>
          <ToggleControl
            id="toggle-retry-alerts"
            label="Auto Repair"
            checked={preferences.retryAlerts}
            onChange={(val) => handleToggle("retryAlerts", val)}
            disabled={savingKey === "retryAlerts"}
          />
        </div>

        {/* Preference 4: Weekly Digest */}
        <div className="py-lg flex items-center justify-between gap-md">
          <div className="space-y-[2px]">
            <div className="text-body-strong font-heading text-ink text-[16px]">
              Weekly Repository Evaluation Summary Digest
            </div>
            <p className="text-caption-md text-mute font-body">
              Receive a weekly digest summarizing repository trust scores and retry effectiveness.
            </p>
          </div>
          <ToggleControl
            id="toggle-weekly-digest"
            label="Weekly Digest"
            checked={preferences.weeklyDigest}
            onChange={(val) => handleToggle("weeklyDigest", val)}
            disabled={savingKey === "weeklyDigest"}
          />
        </div>
      </div>
    </div>
  );
}
