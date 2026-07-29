interface AccountSectionProps {
  name?: string | null;
  login?: string | null;
  email?: string | null;
  avatarUrl?: string | null;
}

export function AccountSection({ name, login, email, avatarUrl }: AccountSectionProps) {
  const displayName = name || login || "Verdict User";
  const displayLogin = login ? `@${login}` : "@github";
  const displayEmail = email || "user@github.com";

  return (
    <div className="bg-canvas p-section border border-hairline space-y-md font-body">
      <div className="border-b border-hairline pb-xs">
        <h2 className="text-heading-md font-heading text-ink uppercase tracking-tight">
          ACCOUNT PROFILE & OAUTH DETAILS
        </h2>
      </div>

      <div className="flex items-center gap-lg">
        <div className="w-[64px] h-[64px] rounded-full bg-soft-cloud border border-hairline overflow-hidden shrink-0 flex items-center justify-center font-heading text-heading-md text-ink">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatarUrl} alt={displayName} className="w-full h-full object-cover" />
          ) : (
            displayName.charAt(0).toUpperCase()
          )}
        </div>

        <div className="space-y-[2px]">
          <div className="text-heading-md font-heading text-ink">{displayName}</div>
          <div className="text-caption-md font-mono text-mute">
            {displayLogin} &bull; {displayEmail}
          </div>
          <div className="text-caption-sm text-mute font-body italic mt-xs">
            Authenticated via GitHub OAuth SSO (Read-Only Identity)
          </div>
        </div>
      </div>
    </div>
  );
}
