"use client";

import * as React from "react";

import { CodeBlock } from "@/components/verdict/shared/code-block";
import { Badge } from "@/components/verdict/badge";
import { EmptyState } from "@/components/verdict/shared/empty-state";

interface OutputTabsProps {
  stdout?: string | null;
  stderr?: string | null;
  toolCallLogs?: any[];
  agentCalls?: any[];
}

type TabType = "stdout" | "stderr" | "tools" | "agents";

export function OutputTabs({
  stdout,
  stderr,
  toolCallLogs = [],
  agentCalls = [],
}: OutputTabsProps) {
  const [activeTab, setActiveTab] = React.useState<TabType>("stdout");

  // Real content only — no fake placeholder strings (audit fix Prompt 59)
  const stdoutText = stdout || null;
  const stderrText = stderr || null;

  const isStdoutTruncated = (stdoutText?.length ?? 0) > 60000;
  const isStderrTruncated = (stderrText?.length ?? 0) > 60000;

  return (
    <div className="space-y-md font-body">
      {/* Tab Navigation */}
      <div className="flex items-center gap-lg border-b border-hairline font-ui select-none">
        <button
          onClick={() => setActiveTab("stdout")}
          className={`py-md text-button-md transition-colors ${
            activeTab === "stdout"
              ? "text-ink border-b-2 border-ink font-medium"
              : "text-mute hover:text-ink border-b-2 border-transparent"
          }`}
        >
          STDOUT Output
        </button>
        <button
          onClick={() => setActiveTab("stderr")}
          className={`py-md text-button-md transition-colors ${
            activeTab === "stderr"
              ? "text-ink border-b-2 border-ink font-medium"
              : "text-mute hover:text-ink border-b-2 border-transparent"
          }`}
        >
          STDERR Log
        </button>
        <button
          onClick={() => setActiveTab("tools")}
          className={`py-md text-button-md transition-colors ${
            activeTab === "tools"
              ? "text-ink border-b-2 border-ink font-medium"
              : "text-mute hover:text-ink border-b-2 border-transparent"
          }`}
        >
          Tool Call Audit ({toolCallLogs.length})
        </button>
        <button
          onClick={() => setActiveTab("agents")}
          className={`py-md text-button-md transition-colors ${
            activeTab === "agents"
              ? "text-ink border-b-2 border-ink font-medium"
              : "text-mute hover:text-ink border-b-2 border-transparent"
          }`}
        >
          LLM Token Calls ({agentCalls.length})
        </button>
      </div>

      {/* Tab Panel Contents */}
      <div className="pt-md">
        {activeTab === "stdout" && (
          <div className="space-y-xs">
            <h3 className="text-body-strong text-ink uppercase font-ui">
              Captured Container Standard Output (STDOUT)
            </h3>
            {!stdoutText ? (
              <EmptyState
                icon="🖥️"
                heading="No STDOUT Captured"
                body="The sandbox container did not produce any standard output for this execution."
              />
            ) : (
              <>
                {isStdoutTruncated && (
                  <div className="bg-canvas border border-sale p-xs text-sale font-mono text-caption-sm">
                    [NOTICE: Output truncated at 64KB cap per Volume 2 security policy]
                  </div>
                )}
                <CodeBlock content={stdoutText} maxLines={35} />
              </>
            )}
          </div>
        )}

        {activeTab === "stderr" && (
          <div className="space-y-xs">
            <h3 className="text-body-strong text-ink uppercase font-ui">
              Captured Container Standard Error (STDERR)
            </h3>
            {!stderrText ? (
              <EmptyState
                icon="🟢"
                heading="No STDERR Output"
                body="The sandbox container did not produce any standard error output — a clean execution."
              />
            ) : (
              <>
                {isStderrTruncated && (
                  <div className="bg-canvas border border-sale p-xs text-sale font-mono text-caption-sm">
                    [NOTICE: Output truncated at 64KB cap per Volume 2 security policy]
                  </div>
                )}
                <CodeBlock content={stderrText} maxLines={35} />
              </>
            )}
          </div>
        )}

        {activeTab === "tools" && (
          <div className="space-y-sm">
            <h3 className="text-body-strong text-ink uppercase font-ui">
              Executed Tool Call Audit Log ({toolCallLogs.length})
            </h3>
            {toolCallLogs.length === 0 ? (
              <EmptyState
                icon="🔧"
                heading="No Tool Calls Logged"
                body="No tool calls were executed during this pipeline run."
              />
            ) : (
              toolCallLogs.map((log) => (
                <div key={log.id} className="bg-soft-cloud p-md border border-hairline space-y-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-body-strong text-ink">
                      {log.agentName} &bull; {log.toolName}()
                    </span>
                    <span className="text-caption-sm text-mute font-mono">
                      {new Date(log.createdAt).toLocaleTimeString()}
                    </span>
                  </div>
                  <CodeBlock content={JSON.stringify(log.arguments, null, 2)} maxLines={10} />
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === "agents" && (
          <div className="space-y-sm">
            <h3 className="text-body-strong text-ink uppercase font-ui">
              LLM Model Agent Invocations ({agentCalls.length})
            </h3>
            {agentCalls.length === 0 ? (
              <EmptyState
                icon="🤖"
                heading="No LLM Calls Recorded"
                body="No language model invocations were recorded for this pipeline run."
              />
            ) : (
              agentCalls.map((call) => (
                <div
                  key={call.id}
                  className="bg-soft-cloud p-md border border-hairline flex items-center justify-between"
                >
                  <div className="space-y-[2px]">
                    <div className="text-body-strong text-ink font-heading">{call.agentName}</div>
                    <div className="text-caption-sm text-mute font-mono">
                      Model: {call.model} &bull; Stage: {call.pipelineStage}
                    </div>
                  </div>
                  <div className="flex items-center gap-md font-mono text-caption-sm">
                    <span>
                      Prompt: <strong>{call.promptTokens}</strong>
                    </span>
                    <span>
                      Completion: <strong>{call.completionTokens}</strong>
                    </span>
                    <span>
                      Latency: <strong>{call.latencyMs}ms</strong>
                    </span>
                    <Badge
                      variant={call.success ? "success" : "sale"}
                      className="uppercase font-ui"
                    >
                      {call.success ? "Success" : "Error"}
                    </Badge>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
