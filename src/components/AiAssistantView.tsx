"use client";

import { useState } from "react";
import {
  BadgeCheck,
  Bot,
  MessageSquare,
  Send,
  Sparkles,
  User,
} from "lucide-react";
import type {
  ConstructionCompany,
  ConstructionProduct,
  ServiceCategory,
} from "@/types/buildlink";
import {
  calculateProjectEstimate,
  cn,
  formatCurrency,
  tierBadgeStyles,
} from "@/lib/utils";

interface AiAssistantViewProps {
  services: ServiceCategory[];
  products: ConstructionProduct[];
  companies: ConstructionCompany[];
  onStartBrief: (
    company: ConstructionCompany,
    serviceId: string,
    product?: ConstructionProduct
  ) => void;
}

interface AssistantTurn {
  id: string;
  role: "user" | "assistant";
  text: string;
  matchedService?: ServiceCategory;
  detectedArea?: number;
  recommendedProducts?: ConstructionProduct[];
  matchedCompanies?: ConstructionCompany[];
}

const SAMPLE_PROMPTS = [
  "I need to waterproof my 900 sq. ft. leaking flat roof slab before monsoon",
  "Seal two leaking upper-floor bathrooms covering 240 sq. ft. under tiles",
  "Stop dampness and peeling paint on 1,200 sq. ft. exterior monsoon-facing walls",
  "Coat a 350 sq. ft. underground concrete water sump with food-grade epoxy",
];

function analyzeProjectPrompt(
  prompt: string,
  services: ServiceCategory[],
  products: ConstructionProduct[],
  companies: ConstructionCompany[]
): Omit<AssistantTurn, "id" | "role"> {
  const lower = prompt.toLowerCase();

  // Detect waterproofing specialty by keyword
  let matchedService = services[0];
  if (/bath|shower|toilet|wet.?area|under.?tile|washroom/.test(lower)) {
    matchedService =
      services.find((s) => s.id === "srv-bathroom-wp") ?? services[0];
  } else if (/balcony|terrace|verandah|deck|patio/.test(lower)) {
    matchedService =
      services.find((s) => s.id === "srv-terrace-wp") ?? services[0];
  } else if (/wall|damp|exterior|efflorescence|rising|monsoon.*wall|facade/.test(lower)) {
    matchedService =
      services.find((s) => s.id === "srv-wall-wp") ?? services[0];
  } else if (/basement|retaining|underground|cellar|hydrostatic/.test(lower)) {
    matchedService =
      services.find((s) => s.id === "srv-basement-wp") ?? services[0];
  } else if (/tank|sump|cistern|potable|reservoir|pool/.test(lower)) {
    matchedService =
      services.find((s) => s.id === "srv-tank-wp") ?? services[0];
  } else if (/roof|slab|flat|leak|membrane|pu|waterproof/.test(lower)) {
    matchedService =
      services.find((s) => s.id === "srv-waterproofing") ?? services[0];
  }

  // Extract area or point count from prompt
  const numberMatch = prompt.replace(/,/g, "").match(/\b(\d{2,5})\b/);
  const detectedArea = numberMatch
    ? Number(numberMatch[1])
    : matchedService.unitLabel === "points"
      ? 25
      : 750;

  const recommendedProducts = products.filter(
    (p) => p.serviceId === matchedService.id
  );
  const matchedCompanies = companies
    .filter((c) => c.serviceIds.includes(matchedService.id))
    .sort((a, b) => b.rating - a.rating)
    .slice(0, 3);

  return {
    text: `I analyzed your project and matched it to **${matchedService.name}** for approx. **${detectedArea.toLocaleString()} ${matchedService.unitLabel}**. Below are 3-tier product recommendations from our database (with auto-calculated quantities) and top verified contractors you can message right away.`,
    matchedService,
    detectedArea,
    recommendedProducts,
    matchedCompanies,
  };
}

export function AiAssistantView({
  services,
  products,
  companies,
  onStartBrief,
}: AiAssistantViewProps) {
  const [input, setInput] = useState("");
  const [turns, setTurns] = useState<AssistantTurn[]>([
    {
      id: "welcome",
      role: "assistant",
      text: "Hi! Describe your construction or renovation project in plain English (include rough sq. ft. or points if you know them). I'll recommend the right service, compare Economy / Standard / Premium products from our database, and match verified companies—100% free.",
    },
  ]);

  const handleSend = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    const userTurn: AssistantTurn = {
      id: `u-${Date.now()}`,
      role: "user",
      text: trimmed,
    };

    const analysis = analyzeProjectPrompt(trimmed, services, products, companies);
    const botTurn: AssistantTurn = {
      id: `a-${Date.now() + 1}`,
      role: "assistant",
      ...analysis,
    };

    setTurns((prev) => [...prev, userTurn, botTurn]);
    setInput("");
  };

  return (
    <div className="flex flex-col h-[calc(100vh-8.5rem)] md:h-[calc(100vh-5.5rem)] rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 bg-slate-900 px-4 sm:px-6 py-3.5 text-white">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-600">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-sm sm:text-base font-bold">
              BuildLink Smart Project Assistant
            </h1>
            <p className="text-[11px] text-slate-300">
              Instant service matching • Database material calculator • Zero API cost
            </p>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-slate-50/50">
        {turns.map((turn) => (
          <div
            key={turn.id}
            className={cn(
              "flex gap-3",
              turn.role === "user" ? "justify-end" : "justify-start"
            )}
          >
            {turn.role === "assistant" && (
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-orange-100 text-orange-600">
                <Bot className="h-4 w-4" />
              </div>
            )}

            <div
              className={cn(
                "max-w-3xl space-y-3 rounded-2xl px-4 py-3 text-sm",
                turn.role === "user"
                  ? "bg-slate-900 text-white"
                  : "border border-slate-200 bg-white text-slate-800 shadow-xs"
              )}
            >
              <p className="leading-relaxed">
                {turn.text.split("**").map((part, i) =>
                  i % 2 === 1 ? (
                    <strong key={i} className="font-bold text-slate-900">
                      {part}
                    </strong>
                  ) : (
                    <span key={i}>{part}</span>
                  )
                )}
              </p>

              {/* Recommended Products */}
              {turn.matchedService && turn.recommendedProducts && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                  {turn.recommendedProducts.map((prod) => {
                    const est = calculateProjectEstimate(
                      turn.matchedService!,
                      prod,
                      turn.detectedArea ?? 500
                    );
                    return (
                      <div
                        key={prod.id}
                        className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs space-y-1.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-bold text-slate-700">
                            {prod.brand}
                          </span>
                          <span className="font-extrabold text-orange-600">
                            {formatCurrency(est.totalCost)}
                          </span>
                        </div>
                        <p className="font-bold text-slate-900">{prod.name}</p>
                        <p className="text-[11px] text-slate-500">
                          {est.unitsNeeded} × {prod.unit} + labor
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Matched Companies */}
              {turn.matchedService && turn.matchedCompanies && (
                <div className="space-y-2 pt-1">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Top Matched Companies
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {turn.matchedCompanies.map((cmp) => (
                      <div
                        key={cmp.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 truncate flex items-center gap-1">
                            {cmp.name}
                            {cmp.verified && (
                              <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                            )}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            ★ {cmp.rating} • ~{cmp.responseTimeMins}m reply
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onStartBrief(
                              cmp,
                              turn.matchedService!.id,
                              turn.recommendedProducts?.[1]
                            )
                          }
                          className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-orange-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-orange-500 cursor-pointer"
                        >
                          <MessageSquare className="h-3 w-3" />
                          Chat
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {turn.role === "user" && (
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-700">
                <User className="h-4 w-4" />
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Quick Prompts & Input */}
      <div className="border-t border-slate-200 bg-white p-3 sm:p-4 space-y-2.5">
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {SAMPLE_PROMPTS.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => handleSend(sample)}
              className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs text-slate-700 hover:border-orange-300 hover:bg-orange-50 hover:text-orange-700 transition cursor-pointer"
            >
              {sample}
            </button>
          ))}
        </div>

        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            handleSend(input);
          }}
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Describe your project (e.g., 'Waterproof 1000 sq. ft. terrace')..."
            className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm focus:border-orange-500 focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-500 transition cursor-pointer"
          >
            <Send className="h-4 w-4" />
            <span className="hidden sm:inline">Estimate</span>
          </button>
        </form>
      </div>
    </div>
  );
}
