import { notFound, redirect } from "next/navigation";

import { prisma } from "@/src/lib/db/client";

interface PipelineRunTrustScorePageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function PipelineRunTrustScorePage({
  params,
}: PipelineRunTrustScorePageProps) {
  const { id } = await params;

  const run = await prisma.pipelineRun.findUnique({
    where: { id },
    include: {
      pullRequest: {
        include: {
          repository: true,
        },
      },
    },
  });

  if (!run) {
    notFound();
  }

  const repo = encodeURIComponent(run.pullRequest.repository.fullName);
  const prNumber = run.pullRequest.number;

  redirect(`/repositories/${repo}/pr/${prNumber}/trust-score`);
}
