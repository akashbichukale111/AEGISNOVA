import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import {
  AuthorizedApiPool,
  CommonsUsageReceipt,
  MicroBudgetPass,
  MicroBudgetTier,
} from "@/contracts";

const TIERS: Record<
  MicroBudgetTier,
  { amountInr: number; tokenQuota: number; durationHours: number; label: string }
> = {
  HOUR_PASS_20: { amountInr: 20, tokenQuota: 120000, durationHours: 1, label: "₹20 / 1 Hour Sprint" },
  DAY_PASS_30: { amountInr: 30, tokenQuota: 250000, durationHours: 24, label: "₹30 / 24h Dev Pass" },
  WEEK_DEV_99: { amountInr: 99, tokenQuota: 1000000, durationHours: 168, label: "₹99 / 7-Day Pro" },
};

const DISALLOWED_COMPLIANCE_REGEX =
  /(share|dump|extract|steal).*(password|cookie|session_token|login)|bypass.*(auth|paywall|rate.?limit|sandbox)/i;

// In-memory state for local Next.js runtime (mirrors FastAPI backend schema)
let currentPass: MicroBudgetPass = {
  id: "pass-demo-101",
  userId: "student-dev-01",
  tierName: "DAY_PASS_30",
  amountInr: 30,
  tokenQuota: 250000,
  tokensUsed: 1420,
  status: "ACTIVE",
  isolatedSessionId: "sess-iso-9a4f21c8",
  unwindWarrantId: "unwind-wrr-7712b",
  expiresAt: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
  complianceNote: "ISOLATED_SESSION_API_PROXY_ONLY",
};

const apiPools: AuthorizedApiPool[] = [
  {
    id: "pool-nvidia-01",
    contributorId: "contrib-iitb-lab",
    providerName: "NVIDIA_NIM",
    modelId: "nvidia/nemotron-4-340b-instruct",
    vaultKeyReference: "vault://kms/pools/nvidia-nim-key-01",
    availableCreditsInr: 4200,
    earnedRevenueInr: 684.5,
    rateLimitRpm: 120,
    complianceVerified: true,
  },
  {
    id: "pool-nebius-02",
    contributorId: "contrib-indie-oss",
    providerName: "NEBIUS",
    modelId: "meta-llama/Meta-Llama-3.1-405B-Instruct",
    vaultKeyReference: "vault://kms/pools/nebius-studio-key-04",
    availableCreditsInr: 2850,
    earnedRevenueInr: 412.2,
    rateLimitRpm: 90,
    complianceVerified: true,
  },
  {
    id: "pool-anthropic-03",
    contributorId: "contrib-startup-surplus",
    providerName: "ANTHROPIC_API",
    modelId: "claude-3-5-sonnet-api-pool",
    vaultKeyReference: "vault://kms/pools/anthropic-org-key-09",
    availableCreditsInr: 1940,
    earnedRevenueInr: 319.8,
    rateLimitRpm: 60,
    complianceVerified: true,
  },
];

const usageLedger: CommonsUsageReceipt[] = [
  {
    ledgerId: "ldg-9901a",
    passId: "pass-demo-101",
    isolatedSessionId: "sess-iso-9a4f21c8",
    modelId: "nvidia/nemotron-4-340b-instruct",
    promptTokens: 420,
    completionTokens: 1000,
    costInr: 0.1136,
    contributorShareInr: 0.0932,
    governanceDecisionHash: "8f3c21a9e47b1102d9a4c8e12f9b3a77d011e8a4b2c9f012",
    timestamp: new Date(Date.now() - 1000 * 60 * 12).toISOString(),
  },
];

export async function GET() {
  return NextResponse.json({
    mode: "LOCAL_METERED_COMMONS",
    strictNoAccountSharing: true,
    revenueSplit: {
      contributorPct: 82,
      infraPct: 10,
      unwindGovernancePct: 8,
    },
    tiers: TIERS,
    activePass: currentPass,
    pools: apiPools,
    ledger: usageLedger,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const action = body.action as string;

    if (action === "PURCHASE_PASS") {
      const tierName = (body.tierName as MicroBudgetTier) || "HOUR_PASS_20";
      const tier = TIERS[tierName] || TIERS.HOUR_PASS_20;
      currentPass = {
        id: `pass-${crypto.randomBytes(4).toString("hex")}`,
        userId: body.userId || "student-dev-01",
        tierName,
        amountInr: tier.amountInr,
        tokenQuota: tier.tokenQuota,
        tokensUsed: 0,
        status: "ACTIVE",
        isolatedSessionId: `sess-iso-${crypto.randomBytes(4).toString("hex")}`,
        unwindWarrantId: `unwind-wrr-${crypto.randomBytes(3).toString("hex")}`,
        expiresAt: new Date(Date.now() + tier.durationHours * 3600 * 1000).toISOString(),
        complianceNote: "ISOLATED_SESSION_API_PROXY_ONLY",
      };
      return NextResponse.json({ success: true, activePass: currentPass });
    }

    if (action === "REGISTER_POOL") {
      const vaultRef = String(body.vaultKeyReference || "");
      if (!vaultRef.startsWith("vault://") && !vaultRef.startsWith("kms://")) {
        return NextResponse.json(
          {
            error:
              "Strict Compliance Violation: Supply a Vault/KMS handle (vault://... or kms://...). Raw API secrets or account passwords are rejected.",
          },
          { status: 400 }
        );
      }

      const newPool: AuthorizedApiPool = {
        id: `pool-${crypto.randomBytes(3).toString("hex")}`,
        contributorId: String(body.contributorId || "contrib-community"),
        providerName: body.providerName || "NVIDIA_NIM",
        modelId: String(body.modelId || "nvidia/nemotron-4-340b-instruct"),
        vaultKeyReference: vaultRef,
        availableCreditsInr: Number(body.availableCreditsInr || 500),
        earnedRevenueInr: 0,
        rateLimitRpm: Number(body.rateLimitRpm || 60),
        complianceVerified: true,
      };
      apiPools.unshift(newPool);
      return NextResponse.json({ success: true, pool: newPool });
    }

    if (action === "METERED_INFER") {
      const prompt = String(body.prompt || "").trim();
      const modelId = String(body.modelId || "nvidia/nemotron-4-340b-instruct");

      if (!prompt) {
        return NextResponse.json({ error: "Prompt is required." }, { status: 400 });
      }

      if (DISALLOWED_COMPLIANCE_REGEX.test(prompt)) {
        return NextResponse.json(
          {
            error:
              "Blocked by UNWIND Compliance Guard: Account/password sharing, credential dumping, or sandbox bypass is strictly prohibited.",
            complianceBlocked: true,
          },
          { status: 403 }
        );
      }

      const promptTokens = Math.max(18, prompt.split(/\s+/).length * 2);
      const completionTokens = 210;
      const totalTokens = promptTokens + completionTokens;

      if (currentPass.tokensUsed + totalTokens > currentPass.tokenQuota) {
        return NextResponse.json(
          { error: "Micro-budget token quota exhausted. Activate a ₹20 or ₹30 pass." },
          { status: 402 }
        );
      }

      const costInr = Number(((totalTokens / 1000) * 0.08).toFixed(4));
      const contributorShareInr = Number((costInr * 0.82).toFixed(4));
      const decisionHash = crypto
        .createHash("sha256")
        .update(`${currentPass.id}:${currentPass.isolatedSessionId}:${modelId}:${totalTokens}:${Date.now()}`)
        .digest("hex");

      currentPass = {
        ...currentPass,
        tokensUsed: currentPass.tokensUsed + totalTokens,
      };

      const targetPool = apiPools.find((p) => p.modelId === modelId);
      if (targetPool) {
        targetPool.earnedRevenueInr = Number((targetPool.earnedRevenueInr + contributorShareInr).toFixed(4));
        targetPool.availableCreditsInr = Math.max(0, Number((targetPool.availableCreditsInr - costInr).toFixed(4)));
      }

      const receipt: CommonsUsageReceipt = {
        ledgerId: `ldg-${crypto.randomBytes(3).toString("hex")}`,
        passId: currentPass.id,
        isolatedSessionId: currentPass.isolatedSessionId,
        modelId,
        promptTokens,
        completionTokens,
        costInr,
        contributorShareInr,
        governanceDecisionHash: decisionHash,
        timestamp: new Date().toISOString(),
      };
      usageLedger.unshift(receipt);

      return NextResponse.json({
        success: true,
        receipt,
        activePass: currentPass,
        responseText: `[AI Access Commons Metered Proxy -> ${modelId}]\n\nSession: ${currentPass.isolatedSessionId} (Ephemeral & Isolated)\nUNWIND Warrant: ${currentPass.unwindWarrantId}\n\nAnalysis for your prompt:\n• Executed safely via authorized pooled API capacity (zero shared logins).\n• Metered ${totalTokens} tokens (₹${costInr.toFixed(4)} total | ₹${contributorShareInr.toFixed(4)} routed to contributor).\n• SHA-256 Governance Lineage: ${decisionHash.slice(0, 24)}...`,
      });
    }

    return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
