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
