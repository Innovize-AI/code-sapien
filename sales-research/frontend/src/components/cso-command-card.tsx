import React from "react";
import { ShieldCheck, ShieldAlert, Clock, Target, ListChecks, Zap, Info } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface CSOCommandCardProps {
  data: {
    verdict: string;
    framework_selected: string;
    framework_reasoning?: string;
    timing_advice: string;
    product_selection_reasoning?: string;
    strategic_reasoning: string;
    objection_preemption: string[];
    sources: Array<{ source: string; snippet: string }>;
    strategic_proof_points?: string[];
    strategic_pivot_usecase?: string;
    selected_product_name?: string;
    selected_product_justification?: string;
    lookalike_peer?: string;
  };
}

export function CSOCommandCard({ data }: CSOCommandCardProps) {
  if (!data) return null;

  const verdictStr = data.verdict || "";
  const timingAdviceStr = data.timing_advice || "";

  const isNegative =
    verdictStr.toLowerCase().includes("monitor") ||
    verdictStr.toLowerCase().includes("deprioritize") ||
    verdictStr.toLowerCase().includes("poor fit") ||
    verdictStr.toLowerCase().includes("disqualif");

  const isGreenLight =
    timingAdviceStr.toLowerCase().includes("green") ||
    timingAdviceStr.toLowerCase().includes("ideal") ||
    timingAdviceStr.toLowerCase().includes("proceed");

  const accent = isNegative
    ? {
        bar: "bg-error",
        headerBg: "bg-error/10",
        headerBorder: "border-error/25",
        iconBg: "bg-error/10",
        iconText: "text-error",
        label: "text-error",
        verdictBg: "bg-error/10",
        verdictBorder: "border-error/25",
        verdictText: "text-error",
        dot: "bg-error",
        timingBg: "bg-error/10 border-error/25 text-error",
        frameworkBg: "bg-error/10 border-error/25 text-error",
      }
    : isGreenLight
    ? {
        bar: "bg-success",
        headerBg: "bg-success/10",
        headerBorder: "border-success/25",
        iconBg: "bg-success/10",
        iconText: "text-success",
        label: "text-success",
        verdictBg: "bg-success/10",
        verdictBorder: "border-success/25",
        verdictText: "text-success",
        dot: "bg-success",
        timingBg: "bg-success/10 border-success/25 text-success",
        frameworkBg: "bg-success/10 border-success/25 text-success",
      }
    : {
        bar: "bg-warning",
        headerBg: "bg-warning/10",
        headerBorder: "border-warning/25",
        iconBg: "bg-warning/10",
        iconText: "text-warning",
        label: "text-warning",
        verdictBg: "bg-warning/10",
        verdictBorder: "border-warning/25",
        verdictText: "text-warning",
        dot: "bg-warning",
        timingBg: "bg-warning/10 border-warning/25 text-warning",
        frameworkBg: "bg-warning/10 border-warning/25 text-warning",
      };

  return (
    <div className="relative overflow-hidden rounded-2xl bg-card border border-border shadow-sm">

      {/* Left accent bar */}
      <div className={cn("absolute left-0 top-0 bottom-0 w-1 rounded-l-2xl", accent.bar)} />

      {/* ── Header ── */}
      <div className={cn("pl-6 pr-5 pt-4 pb-3.5 flex items-center justify-between gap-3 border-b", accent.headerBg, accent.headerBorder)}>
        <div className="flex items-center gap-3">
          <div className={cn("h-8 w-8 rounded-xl flex items-center justify-center", accent.iconBg)}>
            {isNegative
              ? <ShieldAlert className={cn("h-4 w-4", accent.iconText)} />
              : <ShieldCheck className={cn("h-4 w-4", accent.iconText)} />}
          </div>
          <div>
            <div className={cn("text-[9px] font-semibold uppercase tracking-[0.3em]", accent.label)}>
              CSO Unified Verdict
            </div>
            <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-widest">
              Strategic Command
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
          {/* Framework */}
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <div className={cn("flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[9px] font-semibold uppercase tracking-widest cursor-help", accent.frameworkBg)}>
                  <div className={cn("h-1.5 w-1.5 rounded-full", accent.dot)} />
                  {data.framework_selected}
                </div>
              </TooltipTrigger>
              <TooltipContent className="max-w-xs">
                <p className="text-xs font-medium">{data.framework_reasoning || "Optimized for this persona and engagement context."}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          {/* Timing */}
          <div className={cn("flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[9px] font-semibold uppercase tracking-widest", accent.timingBg)}>
            <Clock className="h-2.5 w-2.5" />
            {data.timing_advice}
          </div>

          {/* Source count */}
          <div className="px-2 py-1 rounded-full bg-muted border border-border">
            <span className="text-[9px] font-semibold text-muted-foreground uppercase tracking-widest">{(data.sources || []).length} sources</span>
          </div>
        </div>
      </div>

      {/* ── Verdict ── */}
      <div className="pl-6 pr-6 pt-5 pb-4">
        <div className={cn("relative rounded-xl p-5 border", accent.verdictBg, accent.verdictBorder)}>
          {/* Decorative quote mark */}
          <div className={cn("absolute -top-3 left-4 text-5xl font-semibold leading-none select-none opacity-20", accent.label)}>"</div>
          <blockquote className={cn("text-lg md:text-xl font-semibold leading-snug tracking-tight", accent.verdictText)}>
            {data.verdict}
          </blockquote>
        </div>
      </div>

      {/* Product Selection */}
      {(data.selected_product_name || data.product_selection_reasoning || data.selected_product_justification) && (
        <div className="pl-6 pr-6 pb-4">
          <div className={cn("flex items-start gap-3 p-4 rounded-xl border", accent.verdictBg, accent.verdictBorder)}>
            <Zap className={cn("h-3.5 w-3.5 mt-0.5 shrink-0", accent.iconText)} />
            <div className="space-y-1 w-full">
              <div className="text-[9px] font-semibold uppercase tracking-widest text-muted-foreground">Winning Offering</div>
              {data.selected_product_name && (
                <div className="text-[14px] font-semibold text-foreground">
                  {data.selected_product_name}
                </div>
              )}
              {data.selected_product_justification && (
                <p className="text-[12px] font-medium text-muted-foreground leading-relaxed">
                  {data.selected_product_justification}
                </p>
              )}
              {data.product_selection_reasoning && (
                <p className={cn("text-[13px] font-semibold leading-relaxed pt-0.5", accent.iconText)}>
                  {data.product_selection_reasoning}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Lookalike Peer Social Proof */}
      {data.lookalike_peer && data.lookalike_peer !== "N/A" && (
        <div className="pl-6 pr-6 pb-4">
          <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-muted/50 border border-border">
            <span className="text-[9px] font-semibold uppercase tracking-widest text-muted-foreground">Lookalike Peer Proof:</span>
            <Badge className="bg-primary/10 text-primary border-none text-[10px] font-semibold">{data.lookalike_peer}</Badge>
          </div>
        </div>
      )}

      {/* Strategic Pivot Use Case */}
      {data.strategic_pivot_usecase && data.strategic_pivot_usecase !== "N/A" && data.strategic_pivot_usecase !== "None" && (
        <div className="pl-6 pr-6 pb-4">
          <div className="flex items-start gap-3 p-4 rounded-xl border bg-info/[0.03] border-info/15 text-info">
            <Target className="h-3.5 w-3.5 mt-0.5 shrink-0 text-info" />
            <div>
              <div className="text-[9px] font-semibold uppercase tracking-widest text-info mb-1">Strategic Pivot Use Case</div>
              <p className="text-[13px] font-semibold leading-relaxed text-info">
                {data.strategic_pivot_usecase}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Strategic Reasoning */}
      <div className="pl-6 pr-6 pb-5">
        <div className="flex items-center gap-2 mb-2">
          <Info className="h-3 w-3 text-muted-foreground" />
          <span className="text-[9px] font-semibold text-muted-foreground uppercase tracking-[0.2em]">Strategic Reasoning</span>
        </div>
        <p className="text-[13px] text-muted-foreground leading-relaxed font-medium border-l-2 border-border pl-3">
          {data.strategic_reasoning}
        </p>
      </div>

      {/* ── Bottom: Objections + Proof Points ── */}
      <div className={cn(
        "grid border-t border-border",
        data.strategic_proof_points?.length ? "grid-cols-1 md:grid-cols-2" : "grid-cols-1",
      )}>
        {/* Objections */}
        <div className={cn("p-5", data.strategic_proof_points?.length ? "md:border-r border-border" : "")}>
          <div className="flex items-center gap-2 mb-3">
            <ListChecks className={cn("h-3.5 w-3.5", accent.iconText)} />
            <span className="text-[9px] font-semibold text-muted-foreground uppercase tracking-[0.2em]">
              {isNegative ? "Disqualification Reasons" : "Objection Preemption"}
            </span>
          </div>
          <ul className="space-y-2">
            {(data.objection_preemption || []).slice(0, 5).map((obj, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <div className={cn("mt-1.5 h-1.5 w-1.5 rounded-full shrink-0", accent.dot)} />
                <span className="text-[12px] font-medium text-muted-foreground leading-relaxed">{obj}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Proof Points */}
        {data.strategic_proof_points && data.strategic_proof_points.length > 0 && (
          <div className="p-5 bg-muted/50">
            <div className="flex items-center gap-2 mb-3">
              <Target className="h-3.5 w-3.5 text-success" />
              <span className="text-[9px] font-semibold text-muted-foreground uppercase tracking-[0.2em]">Proof Points · RAG</span>
            </div>
            <ul className="space-y-2">
              {data.strategic_proof_points.slice(0, 5).map((proof, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <div className="mt-1.5 h-1.5 w-1.5 rounded-full bg-success shrink-0" />
                  <span className="text-[12px] font-medium text-muted-foreground leading-relaxed">{proof}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

    </div>
  );
}
