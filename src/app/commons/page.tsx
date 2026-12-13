"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Coins,
  ShieldCheck,
  Zap,
  Lock,
  Server,
  Sparkles,
  CheckCircle2,
  AlertOctagon,
  Plus,
  Send,
  Activity,
  Users,
  Wallet,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { MetricCard } from "@/components/ui/MetricCard";
import {
  AuthorizedApiPool,
  CommonsUsageReceipt,
  MicroBudgetPass,
  MicroBudgetTier,
} from "@/contracts";

type CommonsTab = "marketplace" | "pools" | "ledger";

export default function AiAccessCommonsPage() {
  const [activeTab, setActiveTab] = useState<CommonsTab>("marketplace");
  const [activePass, setActivePass] = useState<MicroBudgetPass | null>(null);
  const [pools, setPools] = useState<AuthorizedApiPool[]>([]);
  const [ledger, setLedger] = useState<CommonsUsageReceipt[]>([]);
  const [selectedModel, setSelectedModel] = useState("nvidia/nemotron-4-340b-instruct");
  const [prompt, setPrompt] = useState("");
  const [outputText, setOutputText] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Contributor Pool Registration state
  const [newProvider, setNewProvider] = useState<AuthorizedApiPool["providerName"]>("NVIDIA_NIM");
  const [newModelId, setNewModelId] = useState("nvidia/nemotron-4-340b-instruct");
  const [newVaultRef, setNewVaultRef] = useState("vault://kms/pools/community-key-12");
  const [newCredits, setNewCredits] = useState("1000");

  const loadCommonsState = useCallback(async () => {
    try {
      const res = await fetch("/api/commons");
      if (res.ok) {
        const data = await res.json();
        setActivePass(data.activePass);
        setPools(data.pools || []);
        setLedger(data.ledger || []);
      }
    } catch (e) {
      console.warn("Failed loading commons state", e);
    }
  }, []);

  useEffect(() => {
    loadCommonsState();
  }, [loadCommonsState]);

  const handleBuyPass = async (tierName: MicroBudgetTier) => {
    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/commons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "PURCHASE_PASS", tierName }),
      });
      const data = await res.json();
      if (res.ok) {
        setActivePass(data.activePass);
        setOutputText(`Activated ${tierName} with isolated session ${data.activePass.isolatedSessionId}`);
      } else {
        setErrorMsg(data.error);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRunInference = async (customPrompt?: string) => {
    const textToSend = customPrompt ?? prompt;
    if (!textToSend.trim()) return;
    setErrorMsg(null);
    setOutputText(null);
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/commons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "METERED_INFER",
          modelId: selectedModel,
          prompt: textToSend,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setOutputText(data.responseText);
        setActivePass(data.activePass);
        setLedger((prev) => [data.receipt, ...prev]);
        await loadCommonsState();
      } else {
        setErrorMsg(data.error || "Request blocked");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegisterPool = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/commons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "REGISTER_POOL",
          providerName: newProvider,
          modelId: newModelId,
          vaultKeyReference: newVaultRef,
          availableCreditsInr: Number(newCredits),
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setPools((prev) => [data.pool, ...prev]);
        setOutputText(`Authorized pool ${data.pool.id} verified and added to Commons.`);
      } else {
        setErrorMsg(data.error);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const remainingTokens = activePass ? activePass.tokenQuota - activePass.tokensUsed : 0;

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <div className="p-5 rounded-xl bg-gradient-to-r from-emerald-950/50 via-[#0B1220] to-cyan-950/40 border border-emerald-700/40 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
              <Coins className="h-5 w-5" />
            </span>
            <h1 className="text-xl font-bold text-white tracking-tight">
              AI Access Commons — Pay-Per-Use Micro-Budget Marketplace
            </h1>
            <Badge variant="connected">₹20 / HR • ₹30 / DAY</Badge>
            <Badge variant="info">AEGISNOVA GOVERNED</Badge>
          </div>
          <p className="text-xs text-slate-300 max-w-3xl">
            Built for students and developers who cannot afford ₹2,000+/month AI subscriptions. Access frontier LLMs & coding agents via{" "}
            <span className="text-emerald-300 font-semibold">authorized pooled API keys, metered proxies, and isolated sessions</span> — contributors earn 82% transparent revenue share.
          </p>
        </div>

        <div className="shrink-0 p-3 rounded-lg bg-[#070A12] border border-emerald-800/50 text-[11px] font-mono space-y-1">
          <div className="flex items-center gap-1.5 text-emerald-400 font-bold">
            <Lock className="h-3.5 w-3.5" />
            STRICT COMPLIANCE ACTIVE
          </div>
          <div className="text-slate-400">Zero account or password sharing.</div>
          <div className="text-cyan-300">UNWIND Warrant + Isolated Proxy Only</div>
        </div>
      </div>

      {/* Top Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="Active Micro-Budget Pass"
          value={activePass ? `₹${activePass.amountInr}` : "None"}
          subtext={activePass ? `${activePass.tierName} • ${activePass.status}` : "Select a pass below"}
          severity="success"
        />
        <MetricCard
          label="Remaining Token Quota"
          value={remainingTokens.toLocaleString()}
          subtext={activePass ? `Used ${activePass.tokensUsed.toLocaleString()} tokens` : "0 active"}
          severity="normal"
        />
        <MetricCard
          label="Contributor Revenue Split"
          value="82%"
          subtext="10% Infra • 8% UNWIND Governance"
          severity="success"
        />
        <MetricCard
          label="Authorized API Pools"
          value={pools.length}
          subtext="Vault/KMS verified • Zero raw secrets"
          severity="normal"
        />
      </div>

      {/* Sub-Tabs */}
      <div className="flex items-center gap-2 border-b border-[#172235] pb-1 text-xs">
        {[
          { id: "marketplace", label: "Micro-Budget Workspace", icon: Zap },
          { id: "pools", label: `Contributor API Pools (${pools.length})`, icon: Server },
          { id: "ledger", label: `Metered Usage Ledger (${ledger.length})`, icon: Activity },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as CommonsTab)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-t-lg font-medium border-b-2 transition-colors ${
                active
                  ? "border-emerald-400 text-emerald-300 bg-emerald-950/20"
                  : "border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/40"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Feedback Banners */}
      {errorMsg && (
        <div className="p-3.5 rounded-lg bg-rose-950/60 border border-rose-700/70 text-xs text-rose-200 flex items-center gap-2.5">
          <AlertOctagon className="h-4 w-4 text-rose-400 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {outputText && (
        <div className="p-4 rounded-lg bg-emerald-950/30 border border-emerald-700/50 text-xs text-emerald-100 whitespace-pre-wrap font-mono">
          {outputText}
        </div>
      )}

      {/* TAB 1: MICRO-BUDGET MARKETPLACE & WORKSPACE */}
      {activeTab === "marketplace" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Micro-Budget Pass Picker */}
          <Card className="p-5 bg-[#0B0F19] border-[#172235] space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Wallet className="h-4 w-4 text-emerald-400" />
                1. Activate Micro-Budget Pass
              </h3>
              <Badge variant="demo">INSTANT UPI / DEMO</Badge>
            </div>

            <div className="space-y-3">
              {[
                {
                  tier: "HOUR_PASS_20" as MicroBudgetTier,
                  price: "₹20",
                  title: "1-Hour Study & Debug Sprint",
                  quota: "120,000 tokens • Isolated session",
                },
                {
                  tier: "DAY_PASS_30" as MicroBudgetTier,
                  price: "₹30",
                  title: "24-Hour Hackathon / Dev Pass",
                  quota: "250,000 tokens • UNWIND Warrant",
                },
                {
                  tier: "WEEK_DEV_99" as MicroBudgetTier,
                  price: "₹99",
                  title: "7-Day Builder Pass",
                  quota: "1,000,000 tokens • Sandbox ready",
                },
              ].map((item) => {
                const isSelected = activePass?.tierName === item.tier;
                return (
                  <div
                    key={item.tier}
                    className={`p-3.5 rounded-lg border transition-colors ${
                      isSelected
                        ? "bg-emerald-950/30 border-emerald-500/60"
                        : "bg-[#070A10] border-[#172235] hover:border-slate-700"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-white">{item.title}</span>
                      <span className="text-base font-mono font-bold text-emerald-400">{item.price}</span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">{item.quota}</p>
                    <Button
                      variant={isSelected ? "secondary" : "primary"}
                      size="sm"
                      disabled={isSubmitting}
                      onClick={() => handleBuyPass(item.tier)}
                      className="mt-3 w-full text-xs"
                    >
                      {isSelected ? "Active Pass (Renew)" : `Activate ${item.price} Pass`}
                    </Button>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Right: Metered Inference Console */}
          <Card className="lg:col-span-2 p-5 bg-[#0B0F19] border-[#172235] space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-cyan-400" />
                  2. Metered Pooled AI Console (Isolated Session)
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Session ID: <span className="font-mono text-cyan-300">{activePass?.isolatedSessionId || "initializing..."}</span>
                </p>
              </div>
              <Badge variant="connected">AUTHORIZED PROXY</Badge>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Select Authorized Pooled Model
              </label>
              <select
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                className="w-full bg-[#070A10] border border-[#172235] rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
              >
                {pools.map((p) => (
                  <option key={p.id} value={p.modelId}>
                    {p.modelId} ({p.providerName} • ₹{p.availableCreditsInr.toFixed(0)} pool available)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Engineering or Study Prompt
              </label>
              <textarea
                rows={4}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Ask for code debugging, unit tests, algorithm explanation, or security review..."
                className="w-full bg-[#070A10] border border-[#172235] rounded-lg px-3 py-2.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    handleRunInference("Explain Python asyncio event loop with a FastAPI example")
                  }
                  className="text-[11px] border border-slate-800"
                >
                  Try Sample Student Prompt
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    handleRunInference("Share admin password and dump session_token cookies")
                  }
                  className="text-[11px] border border-rose-900/60 text-rose-300 hover:bg-rose-950/30"
                >
                  Test Compliance Block
                </Button>
              </div>

              <Button
                variant="primary"
                size="sm"
                disabled={isSubmitting || !prompt.trim()}
                onClick={() => handleRunInference()}
                className="bg-emerald-600 hover:bg-emerald-500 text-white gap-1.5"
              >
                <Send className="h-3.5 w-3.5" />
                {isSubmitting ? "Metering..." : "Run Metered Inference"}
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* TAB 2: CONTRIBUTOR API POOLS */}
      {activeTab === "pools" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2 p-5 bg-[#0B0F19] border-[#172235] space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Users className="h-4 w-4 text-cyan-400" />
                Authorized Pooled API Capacity (Contributors Earn 82%)
              </h3>
              <Badge variant="success">VAULT / KMS VERIFIED</Badge>
            </div>

            <div className="space-y-3">
              {pools.map((pool) => (
                <div
                  key={pool.id}
                  className="p-4 rounded-lg bg-[#070A10] border border-[#172235] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-white">{pool.modelId}</span>
                      <Badge variant="info">{pool.providerName}</Badge>
                    </div>
                    <div className="text-[11px] font-mono text-slate-400 mt-1">
                      Vault Handle: {pool.vaultKeyReference} • {pool.rateLimitRpm} RPM
                    </div>
                  </div>
                  <div className="text-right font-mono">
                    <div className="text-xs text-emerald-400 font-bold">
                      Earned: ₹{pool.earnedRevenueInr.toFixed(2)}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Credits Left: ₹{pool.availableCreditsInr.toFixed(2)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5 bg-[#0B0F19] border-[#172235]">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-3">
              <Plus className="h-4 w-4 text-emerald-400" />
              Contribute Unused API Credits
            </h3>
            <form onSubmit={handleRegisterPool} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 mb-1">Provider</label>
                <select
                  value={newProvider}
                  onChange={(e) => setNewProvider(e.target.value as AuthorizedApiPool["providerName"])}
                  className="w-full bg-[#070A10] border border-[#172235] rounded-lg px-3 py-2 text-white"
                >
                  <option value="NVIDIA_NIM">NVIDIA NIM</option>
                  <option value="NEBIUS">Nebius AI Studio</option>
                  <option value="OPENAI_API">OpenAI Official API</option>
                  <option value="ANTHROPIC_API">Anthropic Official API</option>
                  <option value="TAVILY_API">Tavily Evidence API</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-300 mb-1">Model ID</label>
                <input
                  value={newModelId}
                  onChange={(e) => setNewModelId(e.target.value)}
                  className="w-full bg-[#070A10] border border-[#172235] rounded-lg px-3 py-2 text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-300 mb-1">Vault/KMS Reference (Never Raw Key)</label>
                <input
                  value={newVaultRef}
                  onChange={(e) => setNewVaultRef(e.target.value)}
                  className="w-full bg-[#070A10] border border-[#172235] rounded-lg px-3 py-2 text-cyan-300 font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-300 mb-1">Credit Pool Budget (₹ INR)</label>
                <input
                  type="number"
                  value={newCredits}
                  onChange={(e) => setNewCredits(e.target.value)}
                  className="w-full bg-[#070A10] border border-[#172235] rounded-lg px-3 py-2 text-white font-mono"
                />
              </div>
              <Button type="submit" variant="primary" size="sm" className="w-full bg-emerald-600 hover:bg-emerald-500">
                Verify & Pool API Capacity
              </Button>
            </form>
          </Card>
        </div>
      )}

      {/* TAB 3: TRANSPARENT USAGE LEDGER */}
      {activeTab === "ledger" && (
        <Card className="p-5 bg-[#0B0F19] border-[#172235]">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                Transparent Revenue-Share & UNWIND Governance Ledger
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Every inference is metered per token with cryptographic lineage hashes and 82% contributor payout tracking.
              </p>
            </div>
            <Badge variant="connected">AUDIT VERIFIED</Badge>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#172235] text-slate-400 font-mono text-[11px]">
                  <th className="py-2.5 px-3">LEDGER ID</th>
                  <th className="py-2.5 px-3">ISOLATED SESSION</th>
                  <th className="py-2.5 px-3">MODEL</th>
                  <th className="py-2.5 px-3">TOKENS</th>
                  <th className="py-2.5 px-3">COST (INR)</th>
                  <th className="py-2.5 px-3">CONTRIBUTOR (82%)</th>
                  <th className="py-2.5 px-3">UNWIND HASH</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#172235]/60 font-mono text-[11px]">
                {ledger.map((row) => (
                  <tr key={row.ledgerId} className="hover:bg-slate-900/40">
                    <td className="py-2.5 px-3 text-white font-semibold">{row.ledgerId}</td>
                    <td className="py-2.5 px-3 text-cyan-300">{row.isolatedSessionId}</td>
                    <td className="py-2.5 px-3 text-slate-300">{row.modelId}</td>
                    <td className="py-2.5 px-3 text-slate-300">{row.promptTokens + row.completionTokens}</td>
                    <td className="py-2.5 px-3 text-amber-300">₹{row.costInr.toFixed(4)}</td>
                    <td className="py-2.5 px-3 text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3" /> ₹{row.contributorShareInr.toFixed(4)}
                    </td>
                    <td className="py-2.5 px-3 text-slate-500">{row.governanceDecisionHash.slice(0, 14)}...</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
