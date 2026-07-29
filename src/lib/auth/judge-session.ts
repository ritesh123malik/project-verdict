import { cookies } from "next/headers";

export async function isJudgeSession(): Promise<boolean> {
  try {
    const cookieStore = await cookies();
    const judgeCookie = cookieStore.get("judge_session")?.value;
    return judgeCookie === "read_only_judge_active";
  } catch {
    return false;
  }
}

export async function enforceReadOnlyGuard(): Promise<{ isReadOnly: boolean }> {
  const isJudge = await isJudgeSession();
  if (isJudge) {
    return { isReadOnly: true };
  }
  return { isReadOnly: false };
}
