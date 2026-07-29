-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "auth";

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "public"."User" (
    "id" TEXT NOT NULL,
    "supabaseUserId" TEXT NOT NULL,
    "githubId" TEXT NOT NULL,
    "login" TEXT NOT NULL,
    "name" TEXT,
    "email" TEXT,
    "avatarUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Repository" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "githubId" TEXT NOT NULL,
    "owner" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Repository_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."PullRequest" (
    "id" TEXT NOT NULL,
    "repositoryId" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "authorLogin" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PullRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Claim" (
    "id" TEXT NOT NULL,
    "pullRequestId" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Claim_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."VerificationRun" (
    "id" TEXT NOT NULL,
    "claimId" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "result" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VerificationRun_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."RetryAttempt" (
    "id" TEXT NOT NULL,
    "verificationRunId" TEXT NOT NULL,
    "attemptNumber" INTEGER NOT NULL,
    "log" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RetryAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."TrustScore" (
    "id" TEXT NOT NULL,
    "pullRequestId" TEXT NOT NULL,
    "score" INTEGER NOT NULL,
    "details" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TrustScore_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_supabaseUserId_key" ON "public"."User"("supabaseUserId");

-- CreateIndex
CREATE UNIQUE INDEX "User_githubId_key" ON "public"."User"("githubId");

-- CreateIndex
CREATE UNIQUE INDEX "User_login_key" ON "public"."User"("login");

-- CreateIndex
CREATE UNIQUE INDEX "Repository_githubId_key" ON "public"."Repository"("githubId");

-- CreateIndex
CREATE UNIQUE INDEX "Repository_fullName_key" ON "public"."Repository"("fullName");

-- CreateIndex
CREATE INDEX "Repository_userId_idx" ON "public"."Repository"("userId");

-- CreateIndex
CREATE INDEX "PullRequest_repositoryId_idx" ON "public"."PullRequest"("repositoryId");

-- CreateIndex
CREATE UNIQUE INDEX "PullRequest_repositoryId_number_key" ON "public"."PullRequest"("repositoryId", "number");

-- CreateIndex
CREATE INDEX "Claim_pullRequestId_idx" ON "public"."Claim"("pullRequestId");

-- CreateIndex
CREATE INDEX "VerificationRun_claimId_idx" ON "public"."VerificationRun"("claimId");

-- CreateIndex
CREATE INDEX "RetryAttempt_verificationRunId_idx" ON "public"."RetryAttempt"("verificationRunId");

-- CreateIndex
CREATE UNIQUE INDEX "TrustScore_pullRequestId_key" ON "public"."TrustScore"("pullRequestId");

-- AddForeignKey
ALTER TABLE "public"."Repository" ADD CONSTRAINT "Repository_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."PullRequest" ADD CONSTRAINT "PullRequest_repositoryId_fkey" FOREIGN KEY ("repositoryId") REFERENCES "public"."Repository"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Claim" ADD CONSTRAINT "Claim_pullRequestId_fkey" FOREIGN KEY ("pullRequestId") REFERENCES "public"."PullRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."VerificationRun" ADD CONSTRAINT "VerificationRun_claimId_fkey" FOREIGN KEY ("claimId") REFERENCES "public"."Claim"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."RetryAttempt" ADD CONSTRAINT "RetryAttempt_verificationRunId_fkey" FOREIGN KEY ("verificationRunId") REFERENCES "public"."VerificationRun"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."TrustScore" ADD CONSTRAINT "TrustScore_pullRequestId_fkey" FOREIGN KEY ("pullRequestId") REFERENCES "public"."PullRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Enable RLS on all tables
ALTER TABLE "User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Repository" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PullRequest" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Claim" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "VerificationRun" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "RetryAttempt" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "TrustScore" ENABLE ROW LEVEL SECURITY;

-- User Policies
CREATE POLICY "Users can only select their own user record" 
ON "User" FOR SELECT 
USING ("supabaseUserId" = auth.uid()::text);

CREATE POLICY "Users can only update their own user record" 
ON "User" FOR UPDATE 
USING ("supabaseUserId" = auth.uid()::text);

-- Repository Policies
CREATE POLICY "Users can select their own repositories" 
ON "Repository" FOR SELECT 
USING ("userId" IN (SELECT id FROM "User" WHERE "supabaseUserId" = auth.uid()::text));

CREATE POLICY "Users can insert their own repositories" 
ON "Repository" FOR INSERT 
WITH CHECK ("userId" IN (SELECT id FROM "User" WHERE "supabaseUserId" = auth.uid()::text));

CREATE POLICY "Users can update their own repositories" 
ON "Repository" FOR UPDATE 
USING ("userId" IN (SELECT id FROM "User" WHERE "supabaseUserId" = auth.uid()::text));

CREATE POLICY "Users can delete their own repositories" 
ON "Repository" FOR DELETE 
USING ("userId" IN (SELECT id FROM "User" WHERE "supabaseUserId" = auth.uid()::text));

-- PullRequest Policies
CREATE POLICY "Users can select their own pull requests" 
ON "PullRequest" FOR SELECT 
USING ("repositoryId" IN (
  SELECT id FROM "Repository" WHERE "userId" IN (
    SELECT id FROM "User" WHERE "supabaseUserId" = auth.uid()::text
  )
));

CREATE POLICY "Users can insert their own pull requests" 
ON "PullRequest" FOR INSERT 
WITH CHECK ("repositoryId" IN (
  SELECT id FROM "Repository" WHERE "userId" IN (
    SELECT id FROM "User" WHERE "supabaseUserId" = auth.uid()::text
  )
));

CREATE POLICY "Users can update their own pull requests" 
ON "PullRequest" FOR UPDATE 
USING ("repositoryId" IN (
  SELECT id FROM "Repository" WHERE "userId" IN (
    SELECT id FROM "User" WHERE "supabaseUserId" = auth.uid()::text
  )
));

CREATE POLICY "Users can delete their own pull requests" 
ON "PullRequest" FOR DELETE 
USING ("repositoryId" IN (
  SELECT id FROM "Repository" WHERE "userId" IN (
    SELECT id FROM "User" WHERE "supabaseUserId" = auth.uid()::text
  )
));

-- Claim Policies
CREATE POLICY "Users can select their own claims" 
ON "Claim" FOR SELECT 
USING ("pullRequestId" IN (
  SELECT "id" FROM "PullRequest" WHERE "repositoryId" IN (
    SELECT id FROM "Repository" WHERE "userId" IN (
      SELECT id FROM "User" WHERE "supabaseUserId" = auth.uid()::text
    )
  )
));

CREATE POLICY "Users can insert their own claims" 
ON "Claim" FOR INSERT 
WITH CHECK ("pullRequestId" IN (
  SELECT "id" FROM "PullRequest" WHERE "repositoryId" IN (
    SELECT id FROM "Repository" WHERE "userId" IN (
      SELECT id FROM "User" WHERE "supabaseUserId" = auth.uid()::text
    )
  )
));

CREATE POLICY "Users can update their own claims" 
ON "Claim" FOR UPDATE 
USING ("pullRequestId" IN (
  SELECT "id" FROM "PullRequest" WHERE "repositoryId" IN (
    SELECT id FROM "Repository" WHERE "userId" IN (
      SELECT id FROM "User" WHERE "supabaseUserId" = auth.uid()::text
    )
  )
));

CREATE POLICY "Users can delete their own claims" 
ON "Claim" FOR DELETE 
USING ("pullRequestId" IN (
  SELECT "id" FROM "PullRequest" WHERE "repositoryId" IN (
    SELECT id FROM "Repository" WHERE "userId" IN (
      SELECT id FROM "User" WHERE "supabaseUserId" = auth.uid()::text
    )
  )
));

-- VerificationRun Policies
CREATE POLICY "Users can select their own verification runs" 
ON "VerificationRun" FOR SELECT 
USING ("claimId" IN (
  SELECT "id" FROM "Claim" WHERE "pullRequestId" IN (
    SELECT "id" FROM "PullRequest" WHERE "repositoryId" IN (
      SELECT id FROM "Repository" WHERE "userId" IN (
        SELECT id FROM "User" WHERE "supabaseUserId" = auth.uid()::text
      )
    )
  )
));

CREATE POLICY "Users can insert their own verification runs" 
ON "VerificationRun" FOR INSERT 
WITH CHECK ("claimId" IN (
  SELECT "id" FROM "Claim" WHERE "pullRequestId" IN (
    SELECT "id" FROM "PullRequest" WHERE "repositoryId" IN (
      SELECT id FROM "Repository" WHERE "userId" IN (
        SELECT id FROM "User" WHERE "supabaseUserId" = auth.uid()::text
      )
    )
  )
));

CREATE POLICY "Users can update their own verification runs" 
ON "VerificationRun" FOR UPDATE 
USING ("claimId" IN (
  SELECT "id" FROM "Claim" WHERE "pullRequestId" IN (
    SELECT "id" FROM "PullRequest" WHERE "repositoryId" IN (
      SELECT id FROM "Repository" WHERE "userId" IN (
        SELECT id FROM "User" WHERE "supabaseUserId" = auth.uid()::text
      )
    )
  )
));

CREATE POLICY "Users can delete their own verification runs" 
ON "VerificationRun" FOR DELETE 
USING ("claimId" IN (
  SELECT "id" FROM "Claim" WHERE "pullRequestId" IN (
    SELECT "id" FROM "PullRequest" WHERE "repositoryId" IN (
      SELECT id FROM "Repository" WHERE "userId" IN (
        SELECT id FROM "User" WHERE "supabaseUserId" = auth.uid()::text
      )
    )
  )
));

-- RetryAttempt Policies
CREATE POLICY "Users can select their own retry attempts" 
ON "RetryAttempt" FOR SELECT 
USING ("verificationRunId" IN (
  SELECT "id" FROM "VerificationRun" WHERE "claimId" IN (
    SELECT "id" FROM "Claim" WHERE "pullRequestId" IN (
      SELECT "id" FROM "PullRequest" WHERE "repositoryId" IN (
        SELECT id FROM "Repository" WHERE "userId" IN (
          SELECT id FROM "User" WHERE "supabaseUserId" = auth.uid()::text
        )
      )
    )
  )
));

CREATE POLICY "Users can insert their own retry attempts" 
ON "RetryAttempt" FOR INSERT 
WITH CHECK ("verificationRunId" IN (
  SELECT "id" FROM "VerificationRun" WHERE "claimId" IN (
    SELECT "id" FROM "Claim" WHERE "pullRequestId" IN (
      SELECT "id" FROM "PullRequest" WHERE "repositoryId" IN (
        SELECT id FROM "Repository" WHERE "userId" IN (
          SELECT id FROM "User" WHERE "supabaseUserId" = auth.uid()::text
        )
      )
    )
  )
));

CREATE POLICY "Users can update their own retry attempts" 
ON "RetryAttempt" FOR UPDATE 
USING ("verificationRunId" IN (
  SELECT "id" FROM "VerificationRun" WHERE "claimId" IN (
    SELECT "id" FROM "Claim" WHERE "pullRequestId" IN (
      SELECT "id" FROM "PullRequest" WHERE "repositoryId" IN (
        SELECT id FROM "Repository" WHERE "userId" IN (
          SELECT id FROM "User" WHERE "supabaseUserId" = auth.uid()::text
        )
      )
    )
  )
));

CREATE POLICY "Users can delete their own retry attempts" 
ON "RetryAttempt" FOR DELETE 
USING ("verificationRunId" IN (
  SELECT "id" FROM "VerificationRun" WHERE "claimId" IN (
    SELECT "id" FROM "Claim" WHERE "pullRequestId" IN (
      SELECT "id" FROM "PullRequest" WHERE "repositoryId" IN (
        SELECT id FROM "Repository" WHERE "userId" IN (
          SELECT id FROM "User" WHERE "supabaseUserId" = auth.uid()::text
        )
      )
    )
  )
));

-- TrustScore Policies
CREATE POLICY "Users can select their own trust scores" 
ON "TrustScore" FOR SELECT 
USING ("pullRequestId" IN (
  SELECT "id" FROM "PullRequest" WHERE "repositoryId" IN (
    SELECT id FROM "Repository" WHERE "userId" IN (
      SELECT id FROM "User" WHERE "supabaseUserId" = auth.uid()::text
    )
  )
));

CREATE POLICY "Users can insert their own trust scores" 
ON "TrustScore" FOR INSERT 
WITH CHECK ("pullRequestId" IN (
  SELECT "id" FROM "PullRequest" WHERE "repositoryId" IN (
    SELECT id FROM "Repository" WHERE "userId" IN (
      SELECT id FROM "User" WHERE "supabaseUserId" = auth.uid()::text
    )
  )
));

CREATE POLICY "Users can update their own trust scores" 
ON "TrustScore" FOR UPDATE 
USING ("pullRequestId" IN (
  SELECT "id" FROM "PullRequest" WHERE "repositoryId" IN (
    SELECT id FROM "Repository" WHERE "userId" IN (
      SELECT id FROM "User" WHERE "supabaseUserId" = auth.uid()::text
    )
  )
));

CREATE POLICY "Users can delete their own trust scores" 
ON "TrustScore" FOR DELETE 
USING ("pullRequestId" IN (
  SELECT "id" FROM "PullRequest" WHERE "repositoryId" IN (
    SELECT id FROM "Repository" WHERE "userId" IN (
      SELECT id FROM "User" WHERE "supabaseUserId" = auth.uid()::text
    )
  )
));
