import { getSession } from "@/src/lib/auth/session";
import { prisma } from "@/src/lib/db/client";
import { PrimaryNav } from "@/components/verdict/nav/primary-nav";
import { Footer } from "@/components/verdict/footer";
import { AccountSection } from "@/components/verdict/settings/account-section";
import { ConnectedReposList, RepoItem } from "@/components/verdict/settings/connected-repos-list";
import { NotificationPreferences } from "@/components/verdict/settings/notification-preferences";
import { DangerZone } from "@/components/verdict/settings/danger-zone";

export default async function SettingsPage() {
  const { session } = await getSession();

  let userProfile = {
    name: session?.user?.user_metadata?.full_name || session?.user?.user_metadata?.name || null,
    login:
      session?.user?.user_metadata?.user_name ||
      session?.user?.user_metadata?.preferred_username ||
      null,
    email: session?.user?.email || null,
    avatarUrl: session?.user?.user_metadata?.avatar_url || null,
  };

  let initialRepos: RepoItem[] = [];

  if (session?.user) {
    const dbUser = await prisma.user.findUnique({
      where: { supabaseUserId: session.user.id },
      include: {
        repositories: {
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (dbUser) {
      if (!userProfile.name) userProfile.name = dbUser.name;
      if (!userProfile.login) userProfile.login = dbUser.login;
      if (!userProfile.email) userProfile.email = dbUser.email;
      if (!userProfile.avatarUrl) userProfile.avatarUrl = dbUser.avatarUrl;

      initialRepos = dbUser.repositories.map((r) => ({
        id: r.id,
        fullName: r.fullName,
        name: r.name,
        owner: r.owner,
      }));
    }
  }

  return (
    <div className="bg-canvas min-h-screen flex flex-col font-body selection:bg-ink selection:text-on-primary">
      <PrimaryNav isAuthenticated={true} userEmail={session?.user?.email} />

      {/* Sub-nav strip */}
      <div className="sticky top-[64px] z-20 bg-canvas border-b border-hairline-soft px-[48px] py-[12px] flex items-center justify-between font-ui">
        <div className="text-caption-md text-mute">
          Dashboard / <span className="text-ink font-medium">Account & Repository Settings</span>
        </div>
      </div>

      {/* Main Settings Content */}
      <main className="flex-1 px-[48px] py-section max-w-[1440px] mx-auto w-full space-y-section">
        {/* Title Header */}
        <div className="border-b border-hairline pb-sm">
          <h1 className="text-heading-xl text-ink uppercase font-heading tracking-tight">
            ACCOUNT & REPOSITORY SETTINGS
          </h1>
          <p className="text-caption-md text-mute mt-[2px]">
            Manage OAuth identity, connected repositories, notification preferences, and account
            permissions.
          </p>
        </div>

        {/* Section 1: Account Profile */}
        <AccountSection
          name={userProfile.name}
          login={userProfile.login}
          email={userProfile.email}
          avatarUrl={userProfile.avatarUrl}
        />

        {/* Section 2: Connected Repositories Management */}
        <ConnectedReposList initialRepositories={initialRepos} />

        {/* Section 3: Notification Preferences */}
        <NotificationPreferences />

        {/* Section 4: Danger Zone Account Revocation */}
        <DangerZone />
      </main>

      <Footer />
    </div>
  );
}
