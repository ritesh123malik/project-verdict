"use client";

import { useEffect, useState } from "react";

import { supabaseClient } from "@/lib/db/supabase-client";

export interface RealtimePipelineRunData {
  run: unknown | null;
  stateTransitions: unknown[];
  toolCallLogs: unknown[];
  agentCalls: unknown[];
  trustScore: unknown | null;
  isLoading: boolean;
  error: string | null;
}

export function useRealtimePipelineRun(initialPipelineRunId: string): RealtimePipelineRunData {
  const [data, setData] = useState<RealtimePipelineRunData>({
    run: null,
    stateTransitions: [],
    toolCallLogs: [],
    agentCalls: [],
    trustScore: null,
    isLoading: true,
    error: null,
  });

  useEffect(() => {
    if (!initialPipelineRunId) {
      setData((prev) => ({ ...prev, isLoading: false }));
      return;
    }

    let isMounted = true;

    // Fetch initial full data snapshot from server endpoint (verifies auth/RLS scope)
    async function fetchSnapshot() {
      try {
        const res = await fetch(`/api/pipeline-runs/${initialPipelineRunId}/full`, {
          cache: "no-store",
        });
        if (!res.ok) {
          throw new Error(`Failed to load pipeline run data (${res.status})`);
        }
        const json = await res.json();
        if (isMounted) {
          setData({
            run: json.pipelineRun,
            stateTransitions: json.pipelineRun?.stateTransitions || [],
            toolCallLogs: json.toolCallLogs || [],
            agentCalls: json.agentCalls || [],
            trustScore: json.pipelineRun?.trustScore || null,
            isLoading: false,
            error: null,
          });
        }
      } catch (err: unknown) {
        if (isMounted) {
          setData((prev) => ({
            ...prev,
            isLoading: false,
            error: err.message || "Failed to load pipeline run data",
          }));
        }
      }
    }

    fetchSnapshot();

    // Subscribe to Supabase Realtime changes for PipelineRun, PipelineStateTransition, and TrustScore
    // Supabase Realtime subscriptions enforce RLS policies matching the authenticated Supabase session token
    const channel = supabaseClient
      .channel(`pipeline-run-${initialPipelineRunId}`)
      // Listen to pipeline_runs table updates for this specific run ID
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "pipeline_runs",
          filter: `id=eq.${initialPipelineRunId}`,
        },
        (payload) => {
          if (!isMounted) return;
          setData((prev) => ({
            ...prev,
            run: { ...prev.run, ...payload.new },
          }));
        },
      )
      // Listen to pipeline_state_transitions table inserts for this run ID
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "pipeline_state_transitions",
          filter: `pipeline_run_id=eq.${initialPipelineRunId}`,
        },
        (payload) => {
          if (!isMounted) return;
          setData((prev) => {
            const exists = prev.stateTransitions.some((t) => t.id === payload.new.id);
            if (exists) return prev;
            return {
              ...prev,
              stateTransitions: [...prev.stateTransitions, payload.new],
            };
          });
        },
      )
      // Listen to trust_scores table inserts/updates for this run ID
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "trust_scores",
          filter: `pipeline_run_id=eq.${initialPipelineRunId}`,
        },
        (payload) => {
          if (!isMounted) return;
          setData((prev) => ({
            ...prev,
            trustScore: payload.new,
          }));
        },
      )
      .subscribe();

    // Clean up subscription on unmount or when ID changes to prevent connection leaks
    return () => {
      isMounted = false;
      supabaseClient.removeChannel(channel);
    };
  }, [initialPipelineRunId]);

  return data;
}
