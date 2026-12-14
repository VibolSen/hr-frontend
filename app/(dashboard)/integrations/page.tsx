"use client";

import { useEffect, useState } from "react";
import { FiCpu, FiPlay } from "react-icons/fi";
import { apiRequest } from "@/lib/api";
import { useLocale } from "@/components/LocaleProvider";

interface IntegrationOverview {
  connectors: { id: number; provider: string; display_name: string; category: string; enabled: boolean }[];
  webhooks: { id: number; name: string; target_url: string; is_active: boolean }[];
  mcp_tools: { name: string; description: string }[];
}

export default function IntegrationsPage() {
  const { t } = useLocale();
  const [data, setData] = useState<IntegrationOverview | null>(null);
  const [mcpOutput, setMcpOutput] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = async () => {
    try {
      const res = await apiRequest<IntegrationOverview>("/v1/integrations/overview");
      setData(res);
      setLoadError(null);
    } catch {
      setLoadError(t.app.errorGeneric);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleConnector = async (id: number, enabled: boolean) => {
    const res = await apiRequest<{ message: string }>(`/v1/integrations/connectors/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ enabled }),
    });
    setNotice(res.message);
    await load();
  };

  const testMcp = async (tool: string) => {
    const res = await apiRequest<Record<string, unknown>>("/v1/mcp/call", {
      method: "POST",
      body: JSON.stringify({ tool }),
    });
    setMcpOutput(JSON.stringify(res, null, 2));
  };

  if (loadError) return <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 text-sm text-red-700 dark:text-red-300">{loadError}</div>;
  if (!data) return <p className="text-sm text-slate-500">{t.app.loading}</p>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <FiCpu className="w-6 h-6 text-blue-600" />
          {t.integrations.title}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">{t.integrations.subtitle}</p>
      </div>

      {notice && <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-sm text-emerald-700 dark:text-emerald-300">{notice}</div>}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {data.connectors.map((c) => (
          <div key={c.id} className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex justify-between items-center gap-4">
            <div>
              <span className="text-xs uppercase font-bold text-blue-600">{c.category}</span>
              <h3 className="font-bold text-sm">{c.display_name}</h3>
              <p className="text-xs font-mono text-slate-500">{c.provider}</p>
            </div>
            <button
              onClick={() => toggleConnector(c.id, !c.enabled)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold ${
                c.enabled ? "bg-emerald-600 text-white" : "bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200"
              }`}
            >
              {c.enabled ? "Connected" : "Enable"}
            </button>
          </div>
        ))}
      </div>

      {/* MCP Server Tool Tester */}
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <h2 className="font-bold text-sm">Model Context Protocol (MCP) Server Tools</h2>
        <div className="flex flex-wrap gap-2">
          {data.mcp_tools.map((tool) => (
            <button
              key={tool.name}
              onClick={() => testMcp(tool.name)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold"
            >
              <FiPlay className="w-3.5 h-3.5" /> {t.integrations.testMcp}: {tool.name}
            </button>
          ))}
        </div>
        {mcpOutput && (
          <pre className="p-4 rounded-xl bg-slate-950 text-emerald-300 text-xs overflow-x-auto max-h-64">{mcpOutput}</pre>
        )}
      </div>
    </div>
  );
}
