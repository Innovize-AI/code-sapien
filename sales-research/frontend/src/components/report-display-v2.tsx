import React, { useState, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import axios from "axios";
import {
  User, Target, Globe, FileText, BarChart3, TrendingUp, Copy, Check,
  Info, Calendar, ShieldCheck, ShieldAlert, ShieldQuestion, ExternalLink,
  LayoutDashboard, Mail, Linkedin, Zap, MessageSquareQuote, MessageSquare,
  ArrowRight, X, Search, BookOpen, Edit2, Save, RotateCcw, Plus, ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import {
  API_URL, updateOutreachStatus, updateExecutiveBlueprint,
  updateIntentAnalysis, updateBuyerJourney,
} from "@/lib/api";
import { ensureProtocol } from "@/lib/utils";
import { CSOCommandCard } from "./cso-command-card";
import { VerificationBadge } from "./verification-badge";


interface ReportDisplayV2Props {
  data: {
    fullname?: string;
    email?: string;
    email_verification_status?: string;
    profile_picture_url?: string;
    linkedin_url?: string;
    website?: string;
    lead_score?: number;
    sales_research_report: any;
    lead_score_analysis: any;
    user_profile_analysis: any;
    website_analysis: any;
    intent_analysis?: {
      intent: string;
      summary: string;
      next_steps: string;
      sentiment: string;
      post_topic_depth?: string;
      recommended_email?: string;
    };
    email_history?: Array<{
      id?: string; subject: string; from: string; to?: string[];
      date: string; text: string; direction: string;
    }>;
    viability_analysis?: string;
    target_pain_points?: string;
    strategic_solutions?: string;
    personalized_outreach?: Array<{
      hook: string; linkedin_message: string; email_subject: string;
      email_body: string; variant_name?: string; _edit_depths?: Record<string, number>;
    }> | { hook: string; linkedin_message: string; email_subject: string; email_body: string; _edit_depths?: Record<string, number>; } | string;
    outreach_sequences?: Array<{
      variant_name: string; primary_pain_point: string; sequence_theme: string;
      steps: Array<{
        step_number: number; step_type: string; narrative_angle: string; draft: string;
        email_subject?: string; engagement_type: string; delay_days: number;
        trigger: string; internal_note: string; reference_signal?: string;
        sources?: Array<{ source: string; snippet: string }>;
      }>;
      exit_strategy: string;
      sources?: Array<{ source: string; snippet: string }>;
    }>;
    buyer_journey_analysis?: {
      journey_stage: string; optimal_play: string; strategic_reasoning: string;
      sentiment_score: number; urgency_level: string;
    } | any;
    meeting_notes?: string;
    post_engagements?: Array<{
      type: string; target: string; post_id: string; post_url?: string;
      content: string; reaction_type?: string; comment_text?: string;
    }>;
    company_news?: Array<{ title: string; source: string; date: string }>;
    hiring_data?: Array<{ role: string; location: string }>;
    extra_metadata?: {
      lead_source?: string;
      lead_extracted_data?: { discovery_insights?: string; [key: string]: any };
      discovery_source?: string;
      discovery_context?: any;
      download_marketing_material?: boolean;
      demo_requested?: boolean;
      referral_partner_introduction?: boolean;
      [key: string]: any;
    };
    cso_strategic_briefing?: {
      unified_command: {
        verdict: string; framework_selected: string; timing_advice: string;
        strategic_reasoning: string; objection_preemption: string[];
        sources: Array<{ source: string; snippet: string }>;
      };
      executive_blueprint_summary: string;
      strategic_pivot_usecase?: string;
      refined_linkedin_message?: string;
      refined_email_body?: string;
      strategic_proof_points?: string[];
      advanced_strategic_pivots?: string[];
      selected_product_name?: string;
      selected_product_justification?: string;
      lookalike_peer?: string;
      _edit_depths?: Record<string, number>;
    };
    strategic_rag_briefing?: string;
    [key: string]: any;
  } | null;
  onRerun?: () => void;
}

// ─── Small copy-button with transient "Copied" state ─────────────────────────
function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const handle = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  return (
    <Button size="sm" variant="outline"
      className="h-7 px-2.5 gap-1.5 text-[10px] font-semibold uppercase tracking-tight shrink-0"
      onClick={handle}
    >
      {copied ? <Check className="h-3 w-3 text-success" /> : <Copy className="h-3 w-3" />}
      {copied ? "Copied" : label}
    </Button>
  );
}

// ─── Expandable email history row ────────────────────────────────────────────
function EmailHistoryRow({ email }: { email: { subject: string; from: string; to?: string[]; date: string; text: string; direction: string } }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="px-5 py-4 hover:bg-muted/50 transition-all cursor-pointer" onClick={() => setExpanded(!expanded)}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className={cn("mt-0.5 h-6 w-6 rounded-full flex items-center justify-center shrink-0 text-paper text-[10px] font-semibold",
            email.direction === "received" ? "bg-success" : "bg-muted-foreground/40")}>
            {email.direction === "received" ? <ArrowRight className="h-3 w-3 rotate-180" /> : <ArrowRight className="h-3 w-3" />}
          </div>
          <div className="min-w-0">
            <p className="text-[12px] font-semibold text-foreground truncate">{email.subject}</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">{email.from}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[10px] text-muted-foreground font-semibold">{new Date(email.date).toLocaleDateString()}</span>
          <Badge variant="secondary" className={cn("text-[9px] uppercase font-semibold h-4 px-1.5 border-none",
            email.direction === "received" ? "bg-success/10 text-success" : "bg-muted text-muted-foreground")}>
            {email.direction}
          </Badge>
          <ChevronRight className={cn("h-3.5 w-3.5 text-muted-foreground transition-transform", expanded && "rotate-90")} />
        </div>
      </div>
      {expanded && (
        <div className="mt-3 ml-9 p-3 rounded-lg bg-muted/50 border border-border">
          <p className="text-[12px] text-muted-foreground leading-relaxed whitespace-pre-line">{email.text}</p>
        </div>
      )}
    </div>
  );
}

// ─── Lightweight content renderer for Intel sections ─────────────────────────
const INTEL_EXCLUDE_KEYS = [
  "personalized_outreach", "outreach_sequences", "final_outreach_sequences",
  "campaign_outreach_variants", "cso_strategic_briefing", "intent_analysis",
  "buyer_journey_analysis", "lead_score_analysis", "refined_linkedin_message",
  "refined_email_body", "refined_hook", "fit_reasoning",
  "name", "fullname", "headline", "recent_posts", "posts",
];

function FieldValue({ value }: { value: any }) {
  if (Array.isArray(value)) {
    return (
      <ul className="space-y-1.5 pl-3">
        {value.map((item, i) => (
          <li key={i} className="flex gap-2 text-[13px] text-foreground leading-relaxed">
            <span className="text-primary/60 mt-1 text-[10px]">▸</span>
            {typeof item === "object" && item !== null ? (
              <div className="flex-1 my-2 overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
                {/* Special Case: Solution Object with Logical Gap Mapping */}
                {item.logical_gap_mapping ? (
                  <div className="grid grid-cols-1 md:grid-cols-2">
                    <div className="p-5 bg-error/[0.02] space-y-3">
                      <div className="flex items-center gap-2">
                         <div className="h-1 w-3 rounded-full bg-error/30" />
                         <span className="text-[9px] font-semibold text-error uppercase tracking-widest">Silent Friction / Logical Gapping</span>
                      </div>
                      <div className="text-[13px] text-foreground font-semibold leading-relaxed">
                        <ReactMarkdown>{String(item.logical_gap_mapping)}</ReactMarkdown>
                      </div>
                    </div>
                    <div className="p-5 border-l border-border bg-success/[0.02] space-y-3">
                      <div className="flex items-center gap-2">
                         <div className="h-1 w-3 rounded-full bg-success/30" />
                         <span className="text-[9px] font-semibold text-success uppercase tracking-widest">The Bridge / How it Helps</span>
                      </div>
                      <div className="space-y-2">
                        <div className="text-[13px] text-foreground font-semibold leading-relaxed">
                          <ReactMarkdown>{String(item.description)}</ReactMarkdown>
                        </div>
                        {item.expected_roi && (
                          <div className="pt-2 flex flex-col gap-1">
                            <span className="text-[8px] font-semibold text-muted-foreground uppercase tracking-[0.2em]">Expected ROI / Impact</span>
                            <div className="text-[12px] text-success font-semibold">
                              {String(item.expected_roi)}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                    {item.title && (
                      <div className="col-span-full px-5 py-2.5 bg-muted/50 border-t border-border flex items-center justify-between">
                        <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest">Targeted Solution</span>
                        <span className="text-[11px] font-semibold text-primary uppercase tracking-wider">{item.title}</span>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-5 space-y-3">
                    {Object.entries(item).map(([k, v]) => {
                      const labelMap: Record<string, string> = {
                        logical_gap_mapping: "Silent Friction / Logical Gapping",
                        description: "How it helps",
                        expected_roi: "Expected ROI / Impact",
                        title: "Solution Title"
                      };
                      const displayLabel = labelMap[k] || k.replace(/_/g, " ");
                      return (
                        <div key={k} className="flex flex-col gap-1">
                          <span className="text-[9px] font-semibold text-muted-foreground uppercase tracking-widest">{displayLabel}</span>
                          <div className="text-[13px] text-foreground font-medium leading-relaxed">
                            {typeof v === "object" ? JSON.stringify(v) : <ReactMarkdown>{String(v)}</ReactMarkdown>}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : <ReactMarkdown>{String(item)}</ReactMarkdown>}
          </li>
        ))}
      </ul>
    );
  }

  if (typeof value === "object" && value !== null) {
    return (
      <div className="pl-3 border-l border-border space-y-3">
        {Object.entries(value).map(([k, v]) => {
          const labelMap: Record<string, string> = {
            logical_gap_mapping: "Silent Friction / Logical Gapping",
            description: "How it helps",
            expected_roi: "Expected ROI / Impact",
            title: "Solution Title"
          };
          const displayLabel = labelMap[k] || k.replace(/_/g, " ");
          
          return (
            <div key={k} className="flex flex-col gap-1">
              <span className="text-[9px] font-semibold text-primary/60 uppercase tracking-widest">{displayLabel}</span>
              <div className="text-[13px] text-foreground font-medium leading-relaxed">
                {typeof v === "object" ? JSON.stringify(v) : <ReactMarkdown>{String(v)}</ReactMarkdown>}
              </div>
            </div>
          );
        })}
      </div>
    );
  }
  return (
    <div className="prose prose-zinc dark:prose-invert max-w-none text-[14px] leading-relaxed font-medium">
      <ReactMarkdown>{String(value ?? "")}</ReactMarkdown>
    </div>
  );
}

function IntelContent({ content, excludeKeys = [] }: { content: any; excludeKeys?: string[] }) {
  if (!content) return <p className="text-sm text-muted-foreground">No data available.</p>;

  let displayContent = content;
  if (typeof content === "string") {
    try {
      // Try to parse if it's a JSON string
      if (content.trim().startsWith("{") || content.trim().startsWith("[")) {
        displayContent = JSON.parse(content);
      }
    } catch (e) {
      // Keep as string if parsing fails
    }
  }

  if (typeof displayContent === "string") {
    return (
      <div className="prose prose-zinc dark:prose-invert max-w-none text-[15px] leading-[1.8]">
        <ReactMarkdown>{displayContent}</ReactMarkdown>
      </div>
    );
  }

  if (typeof displayContent === "object" && !Array.isArray(displayContent)) {
    const allExclude = [...INTEL_EXCLUDE_KEYS, ...excludeKeys];
    return (
      <div className="space-y-8">
        {Object.entries(displayContent)
          .filter(([key]) => !allExclude.map(k => k.toLowerCase()).includes(key.toLowerCase()))
          .map(([key, value]) => {
            const display = key.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase());
            
            // Special rendering for section containers
            if (key === "solutions" && Array.isArray(value)) {
               return (
                 <div key={key} className="space-y-4">
                   <div className="flex items-center gap-3">
                     <div className="h-px flex-1 bg-muted" />
                     <h4 className="text-[10px] font-semibold text-muted-foreground uppercase tracking-[0.3em]">{display}</h4>
                     <div className="h-px flex-1 bg-muted" />
                   </div>
                   <FieldValue value={value} />
                 </div>
               );
            }

            if (key === "fit_assessment") {
              const isPoor = String(value).includes("STOP") || String(value).includes("POOR");
              return (
                <div key={key} className={cn("p-4 rounded-xl flex items-center gap-3 border",
                  isPoor ? "bg-error/5 border-error/20 text-error"
                         : "bg-success/5 border-success/20 text-success")}>
                  {isPoor ? <ShieldAlert className="h-5 w-5" /> : <ShieldCheck className="h-5 w-5" />}
                  <span className="font-semibold text-lg uppercase">{String(value)}</span>
                </div>
              );
            }
            return (
              <div key={key} className="space-y-3">
                <div className="flex items-center gap-2">
                  <div className="h-1.5 w-1.5 rounded-full bg-primary/40 shrink-0" />
                  <h4 className="text-[10px] font-semibold text-muted-foreground uppercase tracking-[0.2em]">{display}</h4>
                </div>
                <div className="pl-4">
                  <FieldValue value={value} />
                </div>
              </div>
            );
          })}
      </div>
    );
  }
  return null;
}


// ─── Main component ───────────────────────────────────────────────────────────
export function ReportDisplayV2({ data, onRerun }: ReportDisplayV2Props) {
  const [activeTab, setActiveTab] = useState<"actions" | "intel" | "signals">("actions");
  const [activeIntelSection, setActiveIntelSection] = useState("synthesis");
  const [isProofOpen, setIsProofOpen] = useState(false);
  const [selectedVariantIndex, setSelectedVariantIndex] = useState(0);
  const [outreachStatus, setOutreachStatus] = useState<string>(data?.outreach_status || "not_started");
  const [isOutreachEdited, setIsOutreachEdited] = useState<boolean>(data?.is_outreach_edited || false);
  const [editDepthPercentage, setEditDepthPercentage] = useState<number>(data?.edit_depth_percentage || 0);

  useEffect(() => {
    if (data) {
      setOutreachStatus(data.outreach_status || "not_started");
      setIsOutreachEdited(data.is_outreach_edited || false);
      setEditDepthPercentage(data.edit_depth_percentage || 0);
    }
  }, [data]);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [isEditingOutreach, setIsEditingOutreach] = useState(false);
  const [isSavingOutreach, setIsSavingOutreach] = useState(false);
  const [activeOutreachTab, setActiveOutreachTab] = useState<"tactical" | "strategic">("tactical");
  const [editedOutreach, setEditedOutreach] = useState<any>({ linkedin_message: "", email_subject: "", email_body: "", hook: "", steps: [] });
  const [editedStrategicOutreach, setEditedStrategicOutreach] = useState({ linkedin_message: "", email_body: "" });
  const [isEditingJourney, setIsEditingJourney] = useState(false);
  const [isSavingJourney, setIsSavingJourney] = useState(false);
  const [editedJourney, setEditedJourney] = useState<any>(null);
  const [isEditingIntent, setIsEditingIntent] = useState(false);
  const [isSavingIntent, setIsSavingIntent] = useState(false);
  const [editedIntent, setEditedIntent] = useState<any>(null);
  const [isEditingIntentEmail, setIsEditingIntentEmail] = useState(false);
  const [isSavingIntentEmail, setIsSavingIntentEmail] = useState(false);
  const [editedIntentEmail, setEditedIntentEmail] = useState("");
  const [isEditingStrategicCommand, setIsEditingStrategicCommand] = useState(false);
  const [isSavingStrategic, setIsSavingStrategic] = useState(false);
  const [editedStrategicCommand, setEditedStrategicCommand] = useState<any[]>([]);
  const [selectedSubjectVariants, setSelectedSubjectVariants] = useState<Record<string, string>>({});
  const { toast } = useToast();

  React.useEffect(() => {
    if (!data) return;

    // Normalize variants for initial state
    const rawV = (() => {
      const p = data.personalized_outreach;
      if (Array.isArray(p) && p.length > 0) return p;
      if (p && typeof p === "object" && !Array.isArray(p)) return [p];
      const seqs = data.final_outreach_sequences || data.outreach_sequences || data.sales_research_report?.outreach_sequences;
      if (Array.isArray(seqs) && seqs.length > 0) return seqs;
      const legacy = data.campaign_outreach_variants || data.sales_research_report?.campaign_variants;
      if (Array.isArray(legacy) && legacy.length > 0) return legacy;
      if (p) return [p];
      return [];
    })();

    const campaignV = rawV.map((v: any) => {
      if (Array.isArray(v.steps) && v.steps.length > 0) return v;
      const steps: any[] = [];
      if (v.linkedin_message || v.hook) steps.push({ step_number: 1, engagement_type: "LI_DM", narrative_angle: "LinkedIn Request", draft: v.linkedin_message || v.hook, delay_days: 0, internal_note: "" });
      if (v.email_body) steps.push({ step_number: steps.length + 1, engagement_type: "EMAIL_DIRECT", narrative_angle: "Email Outreach", draft: v.email_body, email_subject: v.email_subject, delay_days: 2, internal_note: "" });
      return { ...v, steps };
    });

    const p = campaignV[selectedVariantIndex] || {};
    if (p) {
      setEditedOutreach({
        ...p,
        email_subject: p.email_subject || "",
        linkedin_message: p.linkedin_message || "",
        email_body: p.email_body || "",
        hook: p.hook || p.strategic_hook || "",
        steps: p.steps || []
      });
    }
    if (data.cso_strategic_briefing) {
      setEditedStrategicOutreach({ linkedin_message: data.cso_strategic_briefing.refined_linkedin_message || "", email_body: data.cso_strategic_briefing.refined_email_body || "" });
    }
    if (data.intent_analysis) {
      setEditedIntentEmail(data.intent_analysis.recommended_email || "");
      setEditedIntent({ ...data.intent_analysis });
    }
    if (data.buyer_journey_analysis) setEditedJourney({ ...data.buyer_journey_analysis });
    if (data.sales_research_report) setEditedStrategicCommand(data.sales_research_report.advanced_next_steps || []);
    setOutreachStatus(data.outreach_status || "not_started");
  }, [data, selectedVariantIndex, selectedSubjectVariants]);

  const handleUpdateStatus = async (newStatus: string) => {
    if (!data?.id) return;
    setIsUpdatingStatus(true);
    try {
      await updateOutreachStatus(data.id, newStatus);
      setOutreachStatus(newStatus);
      toast({ title: "Status Updated", description: `Changed to ${newStatus.replace(/_/g, " ")}` });
    } catch {
      toast({ variant: "destructive", title: "Error", description: "Failed to update status" });
    } finally { setIsUpdatingStatus(false); }
  };

  const handleSaveOutreach = async () => {
    if (!data?.id) return;
    setIsSavingOutreach(true);
    try {
      const isStrategic = activeOutreachTab === "strategic";
      const hasVariantsLocal = Array.isArray(data?.personalized_outreach) && (data.personalized_outreach as any[]).length > 0;
      const body = isStrategic
        ? { refined_linkedin_message: editedStrategicOutreach.linkedin_message, refined_email_body: editedStrategicOutreach.email_body }
        : { ...editedOutreach, ...(hasVariantsLocal ? { variant_index: selectedVariantIndex } : {}) };
      const endpoint = isStrategic ? "cso-outreach" : "outreach";
      const res = await axios.put(`${API_URL}/sales-research/reports/${data.id}/${endpoint}`, body);
      
      // Update local data to reflect changes immediately and include calculated metadata (like edit_depth_percentage)
      const respData = res.data?.data;
      if (respData) {
        // Sync the most important fields back to the prop object
        Object.assign(data, respData);
        
        // Also update local state derived from data
        if (respData.outreach_status) setOutreachStatus(respData.outreach_status);
        setIsOutreachEdited(respData.is_outreach_edited ?? data.is_outreach_edited);
        setEditDepthPercentage(respData.edit_depth_percentage ?? data.edit_depth_percentage);
      }

      toast({ title: "Saved", description: `${isStrategic ? "Strategic" : "Tactical"} outreach updated` });
      setIsEditingOutreach(false);
    } catch {
      toast({ variant: "destructive", title: "Error", description: "Failed to save outreach" });
    } finally { setIsSavingOutreach(false); }
  };

  const handleSaveStrategicCommand = async () => {
    if (!data?.id) return;
    setIsSavingStrategic(true);
    try {
      const res = await updateExecutiveBlueprint(data.id, { advanced_next_steps: editedStrategicCommand });
      const respData = res.data?.data || res.data;
      if (respData) Object.assign(data, respData);
      toast({ title: "Saved", description: "Strategic Command updated" });
      setIsEditingStrategicCommand(false);
    } catch {
      toast({ variant: "destructive", title: "Error", description: "Failed to save" });
    } finally { setIsSavingStrategic(false); }
  };

  const handleSaveIntent = async () => {
    if (!data?.id) return;
    setIsSavingIntent(true);
    try {
      const res = await updateIntentAnalysis(data.id, editedIntent);
      const respData = res.data?.data || res.data;
      if (respData) Object.assign(data, respData);
      toast({ title: "Saved", description: "Intent Analysis updated" });
      setIsEditingIntent(false);
    } catch {
      toast({ variant: "destructive", title: "Error", description: "Failed to save" });
    } finally { setIsSavingIntent(false); }
  };

  const handleSaveIntentEmail = async () => {
    if (!data?.id) return;
    setIsSavingIntentEmail(true);
    try {
      const res = await axios.put(`${API_URL}/sales-research/reports/${data.id}/intent-email`, { email_text: editedIntentEmail });
      const respData = res.data?.data;
      if (respData) Object.assign(data, respData);
      toast({ title: "Saved", description: "Follow-up email updated" });
      setIsEditingIntentEmail(false);
    } catch {
      toast({ variant: "destructive", title: "Error", description: "Failed to save email" });
    } finally { setIsSavingIntentEmail(false); }
  };

  const handleSaveJourney = async () => {
    if (!data?.id) return;
    setIsSavingJourney(true);
    try {
      const res = await updateBuyerJourney(data.id, editedJourney);
      const respData = res.data?.data || res.data;
      if (respData) Object.assign(data, respData);
      toast({ title: "Saved", description: "Buyer Journey updated" });
      setIsEditingJourney(false);
    } catch {
      toast({ variant: "destructive", title: "Error", description: "Failed to save" });
    } finally { setIsSavingJourney(false); }
  };

  if (!data) return null;

  // ── Identity ──────────────────────────────────────────────────────────────
  const getIdentity = () => {
    if (data.fullname) {
      const analysis = data.user_profile_analysis;
      let headline = "Target Profile";
      if (typeof analysis === "string") {
        const m = analysis.match(/(?:Headline|Title|Role):\s*\**([^\n\*]+)\**/i);
        if (m) headline = m[1].trim();
      } else if (analysis?.profile_summary || analysis?.headline) {
        headline = analysis.profile_summary || analysis.headline || headline;
      }
      return { name: data.fullname, headline };
    }
    const a = data.user_profile_analysis;
    if (a && typeof a === "object") return { name: a.name || a.fullname || "Prospect", headline: a.profile_summary || a.headline || "Target Profile" };
    const s = String(a || "");
    const nm = s.match(/(?:Name|Full Name):\s*\**([^\n\*]+)\**/i);
    const hm = s.match(/(?:Headline|Title|Role):\s*\**([^\n\*]+)\**/i);
    return { name: nm ? nm[1].trim() : "Prospect", headline: hm ? hm[1].trim() : "Target Profile" };
  };
  const identity = getIdentity();

  // ── Variant / outreach normalization (same logic as v1) ───────────────────
  const getRawVariants = () => {
    const p = data.personalized_outreach;
    if (Array.isArray(p) && p.length > 0) return p;
    if (p && typeof p === "object" && !Array.isArray(p)) return [p];
    const seqs = data.final_outreach_sequences || data.outreach_sequences || data.sales_research_report?.outreach_sequences;
    if (Array.isArray(seqs) && seqs.length > 0) return seqs;
    const legacy = data.campaign_outreach_variants || data.sales_research_report?.campaign_variants;
    if (Array.isArray(legacy) && legacy.length > 0) return legacy;
    if (p) return [p];
    return [];
  };

  // Derive effective contact fields — checks all possible locations in the data shape
  const effectiveEmail =
    data.email ||
    (data as any).email_id ||
    (data as any).input_lead_data?.email ||
    (data as any).extra_metadata?.email ||
    (typeof data.user_profile_analysis === "object" ? data.user_profile_analysis?.email : null) ||
    null;

  const rawVerificationStatus =
    data.email_verification_status ||
    (data as any).email_id_verification_status ||
    (data as any).input_lead_data?.email_verification_status ||
    (data as any).extra_metadata?.email_verification_status ||
    (typeof data.user_profile_analysis === "object" ? data.user_profile_analysis?.email_verification_status : null) ||
    null;
  // Normalize to lowercase so "Verified", "VERIFIED", "verified" all match
  const effectiveVerificationStatus = rawVerificationStatus?.toString().toLowerCase() || null;

  const effectiveLinkedin =
    data.linkedin_url ||
    (data as any).input_lead_data?.linkedin_url ||
    (typeof data.user_profile_analysis === "object" ? data.user_profile_analysis?.linkedin_url : null) ||
    null;

  const effectiveWebsite =
    data.website ||
    (data as any).input_lead_data?.website ||
    (typeof data.user_profile_analysis === "object" ? data.user_profile_analysis?.website : null) ||
    null;

  const rawVariants = getRawVariants();
  const campaignVariants = rawVariants.map((v: any) => {
    if (Array.isArray(v.steps) && v.steps.length > 0) return v;
    const steps: any[] = [];
    if (v.linkedin_message || v.hook) steps.push({ step_number: 1, engagement_type: "LI_DM", narrative_angle: "LinkedIn Request", draft: v.linkedin_message || v.hook, delay_days: 0, internal_note: "" });
    if (v.email_body) steps.push({ step_number: steps.length + 1, engagement_type: "EMAIL_DIRECT", narrative_angle: "Email Outreach", draft: v.email_body, email_subject: v.email_subject, delay_days: 2, internal_note: "" });
    return { ...v, steps, primary_pain_point: v.primary_pain_point || "Strategic Outreach", sequence_theme: v.sequence_theme || "Unified Touchpoints", exit_strategy: v.exit_strategy || v.fit_reasoning || "" };
  });

  const hasVariants = campaignVariants.length > 0;
  const isSequence = hasVariants && Array.isArray(campaignVariants[0]?.steps);
  const activeOutreach: any = hasVariants ? campaignVariants[selectedVariantIndex] : data.personalized_outreach;

  const tacticalActions = isSequence && activeOutreach
    ? (activeOutreach as any).steps.map((s: any) => ({
        type: s.engagement_type?.includes("EMAIL") ? "email" : "linkedin",
        title: `Step ${s.step_number || 1}: ${(s.narrative_angle || "").replace(/_/g, " ").toUpperCase()}`,
        content: s.draft || s.internal_note || "",
        icon: s.engagement_type?.includes("EMAIL") ? <Mail className="h-3.5 w-3.5" /> : <Linkedin className="h-3.5 w-3.5" />,
        sources: s.sources || [],
        ...s,
      }))
    : activeOutreach && typeof activeOutreach === "object"
      ? [
          activeOutreach.linkedin_message && { 
            type: "linkedin", 
            title: "LinkedIn Request", 
            content: activeOutreach.linkedin_message || activeOutreach.hook || "", 
            icon: <Linkedin className="h-3.5 w-3.5" />,
            sources: activeOutreach.sources || []
          },
          activeOutreach.email_subject && { 
            type: "email", 
            title: "Email Subject", 
            content: activeOutreach.email_subject || "", 
            icon: <Mail className="h-3.5 w-3.5" />,
            sources: activeOutreach.sources || []
          },
          activeOutreach.email_body && { 
            type: "email", 
            title: "Email Body", 
            content: activeOutreach.email_body || "", 
            icon: <FileText className="h-3.5 w-3.5" />,
            sources: activeOutreach.sources || []
          },
        ].filter(Boolean)
      : [];

  const briefing = data.cso_strategic_briefing;
  const strategicActions = briefing
    ? [
        briefing.refined_linkedin_message && { 
          type: "linkedin", 
          title: "LinkedIn Message", 
          content: briefing.refined_linkedin_message, 
          icon: <Linkedin className="h-3.5 w-3.5" />,
          _edit_depth: briefing._edit_depths?.refined_linkedin_message || 0,
          sources: briefing.unified_command?.sources || []
        },
        briefing.refined_email_body && { 
          type: "email", 
          title: "Refined Email", 
          content: briefing.refined_email_body, 
          icon: <FileText className="h-3.5 w-3.5" />,
          _edit_depth: briefing._edit_depths?.refined_email_body || 0,
          sources: briefing.unified_command?.sources || []
        },
      ].filter(Boolean)
    : [];

  const hook = activeOutreach?.hook || activeOutreach?.strategic_hook;

  // ── Intel sections config ─────────────────────────────────────────────────
  const extraMeta = data.extra_metadata || {};
  const inputLead = (data as any).input_lead_data || {};
  const discoverySource = extraMeta.discovery_source || inputLead.discovery_source;

  const INTEL_GROUPS = [
    {
      label: "Deal Context",
      sections: [
        { id: "synthesis", title: "Executive Blueprint", icon: <LayoutDashboard className="h-3.5 w-3.5" /> },
        { id: "cso-verdict", title: "CSO Verdict", icon: <ShieldCheck className="h-3.5 w-3.5" /> },
        ...(discoverySource === "competitor_comment" || discoverySource === "keyword_search" || discoverySource === "apollo_discovery"
          ? [{ id: "discovery", title: "Discovery Intelligence", icon: <Search className="h-3.5 w-3.5" /> }]
          : []),

      ],
    },
    {
      label: "Person & Company",
      sections: [
        { id: "profile", title: "Profile Intelligence", icon: <User className="h-3.5 w-3.5" /> },
        { id: "website", title: "Digital Footprint", icon: <Globe className="h-3.5 w-3.5" /> },
        { id: "viability", title: "ICP Viability", icon: <ShieldCheck className="h-3.5 w-3.5" /> },
      ],
    },
    {
      label: "Strategic Fit",
      sections: [
        { id: "pain-points", title: "Lead Pain Points", icon: <Zap className="h-3.5 w-3.5" /> },
        { id: "solutions", title: "Strategic Solutions", icon: <ArrowRight className="h-3.5 w-3.5" /> },
      ],
    },
    {
      label: "Scoring",
      sections: [
        { id: "lead-score", title: "Qualification", icon: <BarChart3 className="h-3.5 w-3.5" /> },
      ],
    },
  ];

  // ── Status helpers ────────────────────────────────────────────────────────
  const statusConfig: Record<string, { label: string; className: string }> = {
    not_started: { label: "Not Started", className: "bg-muted text-muted-foreground" },
    in_progress: { label: "In Progress", className: "bg-warning/10 text-warning" },
    completed: { label: "Completed", className: "bg-success/10 text-success" },
  };
  const currentStatus = statusConfig[outreachStatus] || statusConfig.not_started;

  // ═════════════════════════════════════════════════════════════════════════
  // RENDER
  // ═════════════════════════════════════════════════════════════════════════
  return (
    <div className="min-h-screen bg-muted/50">

      {/* ── PROFILE HERO ──────────────────────────────────────────────────── */}
      <div className="relative inverse overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(37,99,235,0.18),transparent_60%)]" />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent to-ink/30 pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-4 md:px-8 pt-8 pb-6">
          <div className="flex flex-col sm:flex-row sm:items-start gap-5">
            {/* Avatar */}
            <div className="relative shrink-0">
              {data.profile_picture_url ? (
                <img src={data.profile_picture_url} alt={identity.name}
                  className="h-20 w-20 rounded-2xl object-cover ring-2 ring-foreground/10 shadow-2xl" />
              ) : (
                <div className="h-20 w-20 rounded-2xl inverse-raised border border-foreground/5 flex items-center justify-center shadow-xl">
                  <User className="h-9 w-9 text-muted-foreground" />
                </div>
              )}
              <div className={cn(
                "absolute -bottom-1.5 -right-1.5 h-5 px-1.5 rounded-full border-2 border-border flex items-center text-[8px] font-semibold uppercase tracking-wide",
                (data.lead_score || 0) >= 75 ? "bg-success text-on-accent" :
                (data.lead_score || 0) >= 50 ? "bg-warning text-on-accent" : "bg-muted-foreground text-paper",
              )}>
                {(data.lead_score || 0) >= 75 ? "Hot" : (data.lead_score || 0) >= 50 ? "Warm" : "Cold"}
              </div>
            </div>

            {/* Name + headline + links */}
            <div className="flex-1 min-w-0 space-y-2.5">
              <div>
                <div className="flex flex-wrap items-center gap-2.5 mb-1">
                  <h1 className="text-2xl md:text-3xl font-semibold text-paper tracking-tight leading-tight">{identity.name}</h1>
                </div>

                <p className="text-muted-foreground text-sm leading-relaxed max-w-2xl">{identity.headline}</p>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                {data.linkedin_url && (
                  <a href={data.linkedin_url} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-2 text-muted-foreground hover:text-paper transition-colors group">
                    <div className="p-1.5 rounded-lg inverse-raised group-hover:bg-[#0077B5]/30 transition-all">
                      <Linkedin className="h-3.5 w-3.5" />
                    </div>
                    <span className="text-xs font-semibold">LinkedIn</span>
                    <ExternalLink className="h-2.5 w-2.5 opacity-0 group-hover:opacity-60 transition-all" />
                  </a>
                )}
                {data.website && (
                  <a href={ensureProtocol(data.website)} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-2 text-muted-foreground hover:text-paper transition-colors group">
                    <div className="p-1.5 rounded-lg inverse-raised group-hover:bg-primary/20 transition-all">
                      <Globe className="h-3.5 w-3.5" />
                    </div>
                    <span className="text-xs font-semibold truncate max-w-[160px]">{data.website}</span>
                    <ExternalLink className="h-2.5 w-2.5 opacity-0 group-hover:opacity-60 transition-all" />
                  </a>
                )}
                {effectiveEmail && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <div className="p-1.5 rounded-lg inverse-raised">
                      <Mail className="h-3.5 w-3.5" />
                    </div>
                    <div className="flex flex-col">
                      <span className="text-xs font-semibold text-paper/90 leading-none">{effectiveEmail}</span>
                      <div className="mt-1">
                        <VerificationBadge status={effectiveVerificationStatus} size="sm" />
                      </div>
                    </div>
                  </div>
                )}

              </div>
            </div>

            {onRerun && (
              <Button variant="outline" size="sm" onClick={onRerun}
                className="h-8 px-3 text-[10px] font-semibold uppercase bg-card/5 border-foreground/10 text-paper hover:bg-card/10 gap-1.5 shrink-0 self-start">
                <RotateCcw className="h-3 w-3" /> Re-run
              </Button>
            )}
          </div>
        </div>

        {/* Metrics strip */}
        <div className="relative border-t border-foreground/[0.07] bg-ink/30">
          <div className="max-w-7xl mx-auto px-4 md:px-8 py-3 flex items-center gap-5 overflow-x-auto scrollbar-none">
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-[9px] font-semibold uppercase text-paper/40 tracking-widest">Lead Score</span>
              <span className="text-xl font-semibold text-info leading-none">
                {data.lead_score || (typeof data.lead_score_analysis === "object" ? data.lead_score_analysis?.total_lead_score : "—")}
              </span>
            </div>
            <div className="h-4 w-px bg-card/10 shrink-0" />
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-[9px] font-semibold uppercase text-paper/40 tracking-widest">Heat</span>
              <span className="text-xl font-semibold text-warning leading-none">{data.buyer_journey_analysis?.sentiment_score || "—"}</span>
            </div>
            <div className="h-4 w-px bg-card/10 shrink-0" />
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-[9px] font-semibold uppercase text-paper/40 tracking-widest">Journey</span>
              <span className="text-[11px] font-semibold text-paper uppercase tracking-tight">
                {data.buyer_journey_analysis?.journey_stage || (data.post_engagements?.length ? "Consideration" : "Awareness")}
              </span>
            </div>
            <div className="h-4 w-px bg-card/10 shrink-0" />
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-[9px] font-semibold uppercase text-paper/40 tracking-widest">Status</span>
              <span className={cn("text-[10px] font-semibold uppercase",
                outreachStatus === "completed" ? "text-success" :
                outreachStatus === "in_progress" ? "text-warning" : "text-paper/60"
              )}>
                {currentStatus.label}
              </span>
            </div>
            {(data.extra_metadata?.lead_source || (data as any).input_lead_data?.lead_source) && (
              <>
                <div className="h-4 w-px bg-card/10 shrink-0" />
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[9px] font-semibold uppercase text-paper/40 tracking-widest">Source</span>
                  <span className="text-[10px] font-semibold text-paper/80 uppercase">
                    {(data.extra_metadata?.lead_source || (data as any).input_lead_data?.lead_source || "").replace(/_/g, " ")}
                  </span>
                </div>
              </>
            )}
            {discoverySource && (
              <>
                <div className="h-4 w-px bg-card/10 shrink-0" />
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[9px] font-semibold uppercase text-paper/40 tracking-widest">Discovery</span>
                  <span className="text-[10px] font-semibold text-warning uppercase">
                    {discoverySource.replace(/_/g, " ")}
                  </span>
                </div>
              </>
            )}
            {isOutreachEdited && (
              <>
                <div className="h-4 w-px bg-card/10 shrink-0" />
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[9px] font-semibold uppercase text-paper/40 tracking-widest">Edited</span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xl font-semibold text-warning leading-none">{editDepthPercentage}%</span>
                    <Edit2 className="h-3 w-3 text-warning/60" />
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* ── TAB BAR ───────────────────────────────────────────────────────── */}
      <div className="sticky top-0 z-30 bg-card/90 backdrop-blur-md border-b border-border">
        <div className="max-w-7xl mx-auto px-4 md:px-6 flex items-center justify-between">
          <div className="flex">
            {([
              { id: "actions", label: "Actions", icon: <Zap className="h-3.5 w-3.5" /> },
              { id: "intel", label: "Intel", icon: <Search className="h-3.5 w-3.5" /> },
              { id: "signals", label: "Signals", icon: <BarChart3 className="h-3.5 w-3.5" /> },
            ] as const).map(tab => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "flex items-center gap-2 px-4 py-3.5 text-[11px] font-semibold uppercase tracking-widest border-b-2 transition-all",
                  activeTab === tab.id
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground",
                )}>
                {tab.icon}{tab.label}
              </button>
            ))}
          </div>
          {/* Status pill always visible */}
          <div className="flex items-center gap-2">
            <Badge className={cn("text-[9px] font-semibold uppercase tracking-widest border-none px-2.5 h-6", currentStatus.className)}>
              {currentStatus.label}
            </Badge>
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          ACTIONS TAB
         ══════════════════════════════════════════════════════════════════════ */}
      {activeTab === "actions" && (
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-6 space-y-6">

          {/* Status action bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 rounded-xl bg-card border border-border">
            <div className="flex items-center gap-2">
              <div className={cn("h-2 w-2 rounded-full", outreachStatus === "completed" ? "bg-success" : outreachStatus === "in_progress" ? "bg-warning animate-pulse" : "bg-muted-foreground/40")} />
              <span className="text-[11px] font-semibold uppercase text-muted-foreground tracking-widest">{currentStatus.label}</span>
            </div>
            <div className="flex items-center gap-2">
              {outreachStatus === "not_started" && (
                <Button size="sm" onClick={() => handleUpdateStatus("in_progress")} disabled={isUpdatingStatus}
                  className="h-8 gap-1.5 text-[10px] font-semibold uppercase shadow-sm shadow-primary/20">
                  <Zap className="h-3 w-3" /> Start Outreach
                </Button>
              )}
              {outreachStatus === "in_progress" && (
                <Button size="sm" onClick={() => handleUpdateStatus("completed")} disabled={isUpdatingStatus}
                  className="h-8 gap-1.5 text-[10px] font-semibold uppercase bg-success hover:bg-success shadow-sm shadow-success/20">
                  <Check className="h-3 w-3" /> Mark Completed
                </Button>
              )}
              {outreachStatus === "completed" && (
                <Button size="sm" variant="outline" onClick={() => handleUpdateStatus("in_progress")} disabled={isUpdatingStatus}
                  className="h-8 gap-1.5 text-[10px] font-semibold uppercase">
                  <RotateCcw className="h-3 w-3" /> Re-open
                </Button>
              )}
            </div>
          </div>

          {/* CSO Strategic Command */}
          {briefing && (
            <div className="space-y-4">
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2.5">
                  <div className="h-7 w-7 rounded-lg bg-warning/10 border border-warning/20 flex items-center justify-center">
                    <ShieldCheck className="h-3.5 w-3.5 text-warning" />
                  </div>
                  <span className="text-sm font-semibold uppercase tracking-tight text-foreground">CSO Strategic Command</span>
                  <Badge variant="outline" className="border-warning/30 text-warning bg-warning/5 text-[9px] font-semibold uppercase h-5 px-2">Unified Verdict</Badge>
                </div>
                <Button size="sm" variant="ghost" onClick={() => setIsProofOpen(true)}
                  className="h-7 px-2.5 text-[10px] font-semibold uppercase text-muted-foreground hover:text-primary gap-1.5">
                  <BookOpen className="h-3 w-3" /> View Proofs
                </Button>
              </div>
              <div className="cursor-pointer" onClick={() => setIsProofOpen(true)}>
                <CSOCommandCard data={{ ...briefing.unified_command, strategic_pivot_usecase: briefing.strategic_pivot_usecase }} />
              </div>
              {briefing.advanced_strategic_pivots && briefing.advanced_strategic_pivots.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {briefing.advanced_strategic_pivots.map((pivot: string, i: number) => (
                    <div key={i} className="p-4 rounded-xl bg-warning/5 border border-warning/10 hover:border-warning/25 transition-all">
                      <div className="text-[13px] font-semibold text-foreground leading-relaxed">
                        <ReactMarkdown>{pivot}</ReactMarkdown>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Outreach section */}
          <div className="bg-card border border-border rounded-xl overflow-hidden">
            {/* Header */}
            <div className="px-5 py-4 border-b border-border flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-primary/10 text-primary"><Target className="h-4 w-4" /></div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-semibold uppercase tracking-tight text-foreground">Outreach Playbook</h2>
                    {(data?.strategic_rag_briefing || data?.extra_metadata?.strategic_rag_briefing) && (
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span className="cursor-help p-0.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors">
                              <Info className="h-3.5 w-3.5" />
                            </span>
                          </TooltipTrigger>
                          <TooltipContent className="max-w-md max-h-[400px] overflow-y-auto p-4 bg-card border border-border shadow-2xl rounded-lg">
                            <div className="space-y-2 text-left">
                              <h4 className="text-xs font-semibold uppercase tracking-wider text-primary border-b pb-1">Pinecone RAG Intelligence</h4>
                              <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-widest">Retrieved Playbooks & Narrative Context</p>
                              <div className="text-[11px] text-muted-foreground whitespace-pre-wrap font-sans leading-relaxed mt-2 bg-muted/50 p-2.5 rounded border border-border">
                                {data.strategic_rag_briefing || data.extra_metadata?.strategic_rag_briefing}
                              </div>
                            </div>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    )}
                  </div>
                  <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">
                    {isSequence ? "Multi-touch Sequence" : "Campaign Drafts"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {isOutreachEdited && (
                  <Badge variant="outline" className="h-7 px-2.5 gap-1.5 border-warning/30 text-warning bg-warning/5 text-[9px] font-semibold uppercase">
                    <Edit2 className="h-2.5 w-2.5" /> Edited · {editDepthPercentage}%
                  </Badge>
                )}
                {isEditingOutreach ? (
                  <div className="flex gap-2">
                    <Button size="sm" variant="ghost" onClick={() => setIsEditingOutreach(false)} disabled={isSavingOutreach}
                      className="h-8 gap-1.5 text-[10px] font-semibold uppercase">
                      <X className="h-3 w-3" /> Cancel
                    </Button>
                    <Button size="sm" onClick={handleSaveOutreach} disabled={isSavingOutreach}
                      className="h-8 gap-1.5 text-[10px] font-semibold uppercase">
                      {isSavingOutreach ? <RotateCcw className="h-3 w-3 animate-spin" /> : <Save className="h-3 w-3" />}
                      Save Draft
                    </Button>
                  </div>
                ) : (
                  <Button size="sm" variant="outline" onClick={() => setIsEditingOutreach(true)}
                    className="h-8 gap-1.5 text-[10px] font-semibold uppercase border-dashed">
                    <Edit2 className="h-3 w-3" /> Edit
                  </Button>
                )}
              </div>
            </div>

            {/* Variant selector */}
            {hasVariants && campaignVariants.length > 1 && (
              <div className="px-5 py-3 border-b border-border flex flex-wrap items-center gap-2">
                <span className="text-[9px] font-semibold uppercase text-muted-foreground tracking-widest mr-1">Variant</span>
                {campaignVariants.map((v: any, i: number) => (
                  <button key={i} onClick={() => setSelectedVariantIndex(i)}
                    className={cn("px-3 py-1 rounded-md text-[10px] font-semibold uppercase tracking-tight transition-all flex items-center gap-1.5",
                      selectedVariantIndex === i
                        ? "bg-primary text-on-accent"
                        : "bg-muted text-muted-foreground hover:bg-border")}>
                    {v.variant_name || `Variant ${i + 1}`}
                    {v._edit_depth > 0 && (
                        <span className="text-[8px] opacity-70">· {v._edit_depth}%</span>
                    )}
                  </button>
                ))}
                {activeOutreach?.primary_pain_point && (
                  <span className="ml-2 text-[11px] text-muted-foreground truncate hidden md:inline">
                    "{activeOutreach.primary_pain_point}"
                  </span>
                )}
              </div>
            )}

            {/* Tactical / Strategic tabs (only show strategic tab if CSO content exists) */}
            {strategicActions.length > 0 && (
              <div className="px-5 pt-3 flex gap-4 border-b border-border">
                {(["tactical", "strategic"] as const).map(t => (
                  <button key={t} onClick={() => setActiveOutreachTab(t)}
                    className={cn("pb-2.5 text-[10px] font-semibold uppercase tracking-widest border-b-2 transition-all",
                      activeOutreachTab === t ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground")}>
                    {t === "tactical" ? (isSequence ? "Full Sequence" : "Rapid Execution") : "CSO Strategic"}
                  </button>
                ))}
              </div>
            )}

            {/* Outreach content */}
            <div className="p-5">
              {/* Exit strategy / fit reasoning note */}
              {(activeOutreach?.exit_strategy || activeOutreach?.fit_reasoning) && (
                <div className="mb-4 flex items-start gap-2.5 p-3 rounded-lg bg-warning/5 border border-warning/10">
                  <Zap className="h-3.5 w-3.5 text-warning mt-0.5 shrink-0" />
                  <p className="text-[12px] font-medium text-foreground leading-relaxed">
                    "{activeOutreach.exit_strategy || activeOutreach.fit_reasoning}"
                  </p>
                </div>
              )}

              {/* Sequence steps (timeline) */}
              {activeOutreachTab === "tactical" && isSequence && (
                <div className="relative ml-3 pl-7 border-l-2 border-border space-y-4">
                  {tacticalActions.map((action: any, i: number) => (
                    <div key={i} className="relative">
                      {/* Timeline node */}
                      <div className={cn(
                        "absolute -left-[35px] top-3 h-6 w-6 rounded-full border-2 border-border flex items-center justify-center z-10 text-paper text-[9px] font-semibold shadow-sm",
                        action.type === "email" ? "inverse-raised" : "bg-primary",
                      )}>
                        {action.type === "email" ? <Mail className="h-2.5 w-2.5" /> : <Linkedin className="h-2.5 w-2.5" />}
                      </div>

                      <div className="bg-muted/50 border border-border rounded-xl p-4 hover:border-primary/30 transition-all">
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-tight">{action.title}</span>
                            <Badge className="bg-primary/10 text-primary border-none text-[8px] font-semibold uppercase h-4 px-1.5">
                              {action.narrative_angle || (action.type === "email" ? "Email" : "LinkedIn")}
                            </Badge>
                            {action.delay_days !== undefined && (
                              <Badge variant="outline" className="text-[8px] font-semibold text-muted-foreground h-4 px-1.5">
                                Day {action.delay_days}
                              </Badge>
                            )}
                            {action.trigger === "if_no_reply" && (
                              <Badge variant="outline" className="text-[8px] font-semibold text-warning border-warning/30 h-4 px-1.5">
                                If No Reply
                              </Badge>
                            )}
                            {action.cta_type && (
                              <Badge variant="outline" className="text-[8px] font-semibold text-info border-info/30 h-4 px-1.5 uppercase">
                                {action.cta_type.replace(/_/g, " ")}
                              </Badge>
                            )}
                            {/* Per-step edited indicator */}
                            {action._edit_depth > 0 && (
                                <Badge variant="outline" className="text-[8px] font-semibold text-success border-success/30 h-4 px-1.5 gap-1">
                                    <Edit2 className="h-2 w-2" /> {action._edit_depth}% Edited
                                </Badge>
                            )}
                          </div>
                          <CopyButton text={isEditingOutreach ? (editedOutreach.steps?.[i]?.draft || action.content) : action.content} label="Copy" />
                        </div>
                        {(action.email_subject || (isEditingOutreach && action.type === "email")) && (
                          <div className="flex flex-col gap-1.5 mb-3 py-2 px-3 rounded-md bg-card border border-border">
                            <span className="text-[9px] font-semibold text-muted-foreground uppercase">Subject:</span>
                            {isEditingOutreach ? (
                              <div className="space-y-2">
                                <Input
                                  value={editedOutreach.steps?.[i]?.email_subject || ""}
                                  onChange={(e) => {
                                    const newSteps = [...(editedOutreach.steps || [])];
                                    if (newSteps[i]) newSteps[i] = { ...newSteps[i], email_subject: e.target.value };
                                    setEditedOutreach((p: any) => ({ ...p, steps: newSteps }));
                                  }}
                                  className="h-8 text-[12px] font-semibold bg-transparent border-primary/20 focus:border-primary/50"
                                  placeholder="Enter email subject..."
                                />
                                <Input
                                  value={editedOutreach.steps?.[i]?.preview_text || ""}
                                  onChange={(e) => {
                                    const newSteps = [...(editedOutreach.steps || [])];
                                    if (newSteps[i]) newSteps[i] = { ...newSteps[i], preview_text: e.target.value };
                                    setEditedOutreach((p: any) => ({ ...p, steps: newSteps }));
                                  }}
                                  className="h-7 text-[10px] bg-transparent border-primary/10 focus:border-primary/30"
                                  placeholder="Mobile preview text..."
                                />
                                {action.subject_line_variants?.length > 0 && (
                                  <div className="pt-1 flex flex-wrap gap-2">
                                    {action.subject_line_variants.map((v: string, idx: number) => (
                                      <TooltipProvider key={idx}>
                                        <Tooltip>
                                          <TooltipTrigger asChild>
                                            <Badge 
                                              variant="secondary" 
                                              className="cursor-pointer bg-primary/10 text-primary border-primary/20 hover:bg-primary/20 text-[8px] font-semibold transition-colors"
                                              onClick={() => {
                                                const newSteps = [...(editedOutreach.steps || [])];
                                                if (newSteps[i]) newSteps[i] = { ...newSteps[i], email_subject: v };
                                                setEditedOutreach((p: any) => ({ ...p, steps: newSteps }));
                                              }}
                                            >
                                              Use Alt {idx + 1}
                                            </Badge>
                                          </TooltipTrigger>
                                          <TooltipContent>
                                            <p className="text-[11px]">{v}</p>
                                          </TooltipContent>
                                        </Tooltip>
                                      </TooltipProvider>
                                    ))}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <div className="space-y-1.5">
                                <span className="text-[12px] font-semibold text-foreground">
                                  {selectedSubjectVariants[`var_${selectedVariantIndex}_step_${i}`] || action.email_subject}
                                </span>
                                {action.preview_text && (
                                  <p className="text-[10px] text-muted-foreground font-medium truncate">
                                    Preview: {action.preview_text}
                                  </p>
                                )}
                                {action.subject_line_variants?.length > 0 && (
                                  <div className="pt-1 flex flex-wrap gap-2">
                                    {action.subject_line_variants.map((v: string, idx: number) => {
                                      const isSelected = selectedSubjectVariants[`var_${selectedVariantIndex}_step_${i}`] === v;
                                      return (
                                        <TooltipProvider key={idx}>
                                          <Tooltip>
                                            <TooltipTrigger asChild>
                                              <Badge 
                                                variant="secondary" 
                                                className={cn(
                                                  "cursor-pointer text-[8px] font-semibold transition-colors",
                                                  isSelected 
                                                    ? "bg-primary/20 text-primary border border-primary/30" 
                                                    : "bg-muted/50 hover:bg-muted"
                                                )}
                                                onClick={() => {
                                                  setSelectedSubjectVariants(prev => ({ 
                                                    ...prev, 
                                                    [`var_${selectedVariantIndex}_step_${i}`]: v 
                                                  }));
                                                  toast({
                                                    title: "Subject Swapped",
                                                    description: `Swapped to variant ${idx + 1}.`,
                                                  });
                                                }}
                                              >
                                                {isSelected ? `Active: Alt ${idx + 1}` : `Swap to Alt ${idx + 1}`}
                                              </Badge>
                                            </TooltipTrigger>
                                            <TooltipContent>
                                              <p className="text-[11px]">{v}</p>
                                            </TooltipContent>
                                          </Tooltip>
                                        </TooltipProvider>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                        {action.internal_note && (
                          <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-tight mb-2">Note: {action.internal_note}</p>
                        )}
                        <div className="prose prose-zinc dark:prose-invert max-w-none text-[13px] leading-relaxed font-medium text-foreground border-l-2 border-primary/10 pl-3">
                          {isEditingOutreach ? (
                            <div className="space-y-3">
                              <Textarea
                                value={editedOutreach.steps?.[i]?.draft || ""}
                                onChange={(e) => {
                                  const newSteps = [...(editedOutreach.steps || [])];
                                  if (newSteps[i]) newSteps[i] = { ...newSteps[i], draft: e.target.value };
                                  setEditedOutreach((p: any) => ({ ...p, steps: newSteps }));
                                }}
                                className="min-h-[120px] text-[13px] leading-relaxed resize-none bg-transparent border-primary/20 focus:border-primary/50"
                                placeholder="Enter draft content..."
                              />
                              <div className="pt-2 border-t border-border">
                                <span className="text-[9px] font-semibold text-muted-foreground uppercase mb-1 block">P.S. Line:</span>
                                <Input
                                  value={editedOutreach.steps?.[i]?.ps_line || ""}
                                  onChange={(e) => {
                                    const newSteps = [...(editedOutreach.steps || [])];
                                    if (newSteps[i]) newSteps[i] = { ...newSteps[i], ps_line: e.target.value };
                                    setEditedOutreach((p: any) => ({ ...p, steps: newSteps }));
                                  }}
                                  className="h-8 text-[11px] bg-transparent border-primary/10 focus:border-primary/30 text-primary"
                                  placeholder="Add a P.S. line..."
                                />
                              </div>
                            </div>
                          ) : (
                            <div className="space-y-3">
                              <ReactMarkdown>{action.draft || action.content || ""}</ReactMarkdown>
                              {action.ps_line && (
                                <div className="mt-4 pt-3 border-t border-border">
                                  <p className="text-[12px] font-semibold text-primary">
                                    <span className="text-[10px] uppercase tracking-widest mr-2 opacity-50">P.S.</span>
                                    {action.ps_line}
                                  </p>
                                </div>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Grounding Evidence / Sources for this step */}
                        {action.sources && action.sources.length > 0 && !isEditingOutreach && (
                          <div className="mt-4 pt-3 border-t border-border space-y-2">
                            <div className="flex items-center gap-2">
                              <BookOpen className="h-3 w-3 text-primary" />
                              <span className="text-[9px] font-semibold text-muted-foreground uppercase tracking-widest">Grounding Evidence / Playbook</span>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              {action.sources.map((src: any, idx: number) => (
                                <TooltipProvider key={idx}>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Badge variant="outline" className="cursor-help bg-card border-border text-[10px] font-semibold py-1 px-2.5 text-muted-foreground hover:text-primary transition-colors">
                                        {src.source}
                                      </Badge>
                                    </TooltipTrigger>
                                    <TooltipContent className="max-w-xs p-4 bg-card border border-border shadow-2xl">
                                      <div className="space-y-2">
                                        <p className="text-[9px] font-semibold uppercase text-primary tracking-widest">Verified Snippet</p>
                                        <p className="text-[11px] font-medium leading-relaxed text-foreground">"{src.snippet}"</p>
                                      </div>
                                    </TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Legacy non-sequence outreach (LinkedIn + Email cards) */}
              {activeOutreachTab === "tactical" && !isSequence && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {tacticalActions.map((action: any, i: number) => (
                    <div key={i} className={cn("rounded-xl p-5 space-y-3 border", action.type === "email" ? "inverse border-border" : "bg-muted/50 border-border")}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className={cn("p-1.5 rounded-lg", action.type === "email" ? "bg-primary/20 text-primary" : "bg-card border border-border text-primary shadow-sm")}>
                            {action.icon}
                          </div>
                          <span className={cn("text-[10px] font-semibold uppercase tracking-widest", action.type === "email" ? "text-muted-foreground" : "text-muted-foreground")}>
                            {action.title}
                          </span>
                        </div>
                        <CopyButton text={action.type === "linkedin" && isEditingOutreach ? editedOutreach.linkedin_message : action.type === "email" && action.title.includes("Subject") && isEditingOutreach ? editedOutreach.email_subject : action.type === "email" && isEditingOutreach ? editedOutreach.email_body : action.content} />
                      </div>
                      {isEditingOutreach ? (
                        <Textarea
                          value={action.title.toLowerCase().includes("subject") ? editedOutreach.email_subject : action.title.toLowerCase().includes("linkedin") ? editedOutreach.linkedin_message : editedOutreach.email_body}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (action.title.toLowerCase().includes("subject")) setEditedOutreach((p: any) => ({ ...p, email_subject: val }));
                            else if (action.title.toLowerCase().includes("linkedin")) setEditedOutreach((p: any) => ({ ...p, linkedin_message: val }));
                            else setEditedOutreach((p: any) => ({ ...p, email_body: val }));
                          }}
                          className={cn("min-h-[100px] text-[13px] leading-relaxed resize-none", action.type === "email" ? "inverse-raised border-muted-foreground/40 text-muted-foreground/70" : "")}
                        />
                      ) : (
                        <div className={cn("prose prose-zinc dark:prose-invert max-w-none text-[13px] leading-relaxed font-medium border-l-2 pl-3", action.type === "email" ? "text-muted-foreground/70 border-primary/20" : "text-foreground border-primary/10")}>
                          <ReactMarkdown>{action.content}</ReactMarkdown>
                        </div>
                      )}

                      {/* Grounding Evidence for standalone messages */}
                      {action.sources && action.sources.length > 0 && !isEditingOutreach && (
                        <div className="mt-4 pt-3 border-t border-border space-y-2">
                          <div className="flex items-center gap-2">
                            <BookOpen className="h-3 w-3 text-primary" />
                            <span className="text-[9px] font-semibold text-muted-foreground uppercase tracking-widest">Grounding Evidence / Playbook</span>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {action.sources.map((src: any, idx: number) => (
                              <TooltipProvider key={idx}>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Badge variant="outline" className={cn("cursor-help border-border text-[10px] font-semibold py-1 px-2.5 transition-colors", action.type === "email" ? "inverse-raised text-muted-foreground hover:text-primary" : "bg-card text-muted-foreground hover:text-primary")}>
                                      {src.source}
                                    </Badge>
                                  </TooltipTrigger>
                                  <TooltipContent className="max-w-xs p-4 bg-card border border-border shadow-2xl">
                                    <div className="space-y-2">
                                      <p className="text-[9px] font-semibold uppercase text-primary tracking-widest">Verified Snippet</p>
                                      <p className="text-[11px] font-medium leading-relaxed text-foreground">"{src.snippet}"</p>
                                    </div>
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Strategic (CSO) tab */}
              {activeOutreachTab === "strategic" && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {strategicActions.map((action: any, i: number) => (
                    <div key={i} className={cn("rounded-xl p-5 space-y-3 border", action.type === "email" ? "inverse border-border" : "bg-muted/50 border-border")}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className={cn("p-1.5 rounded-lg", action.type === "email" ? "bg-primary/20 text-primary" : "bg-card border border-border text-primary shadow-sm")}>
                            {action.icon}
                          </div>
                          <span className={cn("text-[10px] font-semibold uppercase tracking-widest", action.type === "email" ? "text-muted-foreground" : "text-muted-foreground")}>{action.title}</span>
                          <Badge variant="outline" className="text-[8px] font-semibold text-warning border-warning/30 h-4 px-1.5">CSO</Badge>
                          {action._edit_depth > 0 && (
                            <Badge variant="outline" className="text-[8px] font-semibold text-success border-success/30 h-4 px-1.5 gap-1">
                                <Edit2 className="h-2 w-2" /> {action._edit_depth}% Edited
                            </Badge>
                          )}
                        </div>
                        <CopyButton text={isEditingOutreach ? (action.type === "linkedin" ? editedStrategicOutreach.linkedin_message : editedStrategicOutreach.email_body) : action.content} />
                      </div>
                      {isEditingOutreach ? (
                        <Textarea
                          value={action.type === "linkedin" ? editedStrategicOutreach.linkedin_message : editedStrategicOutreach.email_body}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (action.type === "linkedin") setEditedStrategicOutreach((p: any) => ({ ...p, linkedin_message: val }));
                            else setEditedStrategicOutreach((p: any) => ({ ...p, email_body: val }));
                          }}
                          className={cn("min-h-[100px] text-[13px] leading-relaxed resize-none", action.type === "email" ? "inverse-raised border-muted-foreground/40 text-muted-foreground/70" : "")}
                        />
                      ) : (
                        <div className={cn("prose prose-zinc dark:prose-invert max-w-none text-[13px] leading-relaxed font-medium border-l-2 pl-3", action.type === "email" ? "text-muted-foreground/70 border-primary/20" : "text-foreground border-primary/10")}>
                          <ReactMarkdown>{action.content}</ReactMarkdown>
                        </div>
                      )}

                      {/* Grounding Evidence for strategic messages */}
                      {action.sources && action.sources.length > 0 && !isEditingOutreach && (
                        <div className="mt-4 pt-3 border-t border-border space-y-2">
                          <div className="flex items-center gap-2">
                            <BookOpen className="h-3 w-3 text-primary" />
                            <span className="text-[9px] font-semibold text-muted-foreground uppercase tracking-widest">Grounding Evidence / Playbook</span>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {action.sources.map((src: any, idx: number) => (
                              <TooltipProvider key={idx}>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Badge variant="outline" className={cn("cursor-help border-border text-[10px] font-semibold py-1 px-2.5 transition-colors", action.type === "email" ? "inverse-raised text-muted-foreground hover:text-primary" : "bg-card text-muted-foreground hover:text-primary")}>
                                      {src.source}
                                    </Badge>
                                  </TooltipTrigger>
                                  <TooltipContent className="max-w-xs p-4 bg-card border border-border shadow-2xl">
                                    <div className="space-y-2">
                                      <p className="text-[9px] font-semibold uppercase text-primary tracking-widest">Verified Snippet</p>
                                      <p className="text-[11px] font-medium leading-relaxed text-foreground">"{src.snippet}"</p>
                                    </div>
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Hook / strategic angle */}
              {hook && activeOutreachTab === "tactical" && (
                <div className="mt-4 flex items-start gap-3 p-4 rounded-xl bg-muted border border-border">
                  <div className="p-2 rounded-lg bg-card text-warning border border-warning/25 shrink-0">
                    <Zap className="h-4 w-4" />
                  </div>
                  <div className="space-y-1 flex-1 min-w-0">
                    <span className="text-[9px] font-semibold uppercase tracking-widest text-muted-foreground">Psychological Hook</span>
                    {isEditingOutreach ? (
                      <Textarea value={editedOutreach.hook} onChange={(e) => setEditedOutreach((p: any) => ({ ...p, hook: e.target.value }))}
                        className="min-h-[60px] text-[13px] resize-none" placeholder="Strategic hook..." />
                    ) : (
                      <p className="text-[14px] font-semibold text-foreground leading-snug">"{hook}"</p>
                    )}
                  </div>
                </div>
              )}

              {/* Primary proofs for sequence */}
              {activeOutreach?.sources && activeOutreach.sources.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2 items-center px-1">
                  <span className="text-[9px] font-semibold uppercase text-muted-foreground tracking-widest mr-1">Primary Proof Assets:</span>
                  {activeOutreach.sources.map((src: any, idx: number) => (
                    <Badge key={idx} variant="secondary" className="bg-primary/10 text-primary border-none text-[9px] font-semibold uppercase tracking-tight">
                      {src.source}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Buyer Journey */}
          {data.buyer_journey_analysis && (
              <div className="bg-card border border-border rounded-xl overflow-hidden">
                <div className="px-5 py-3.5 border-b border-border flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-primary" />
                    <span className="text-sm font-semibold uppercase tracking-tight">Buyer Journey</span>
                  </div>
                  {isEditingJourney ? (
                    <div className="flex gap-1.5">
                      <Button size="sm" variant="ghost" onClick={() => { setIsEditingJourney(false); setEditedJourney({ ...data.buyer_journey_analysis }); }} disabled={isSavingJourney} className="h-7 px-2.5 text-[10px] font-semibold uppercase gap-1">
                        <X className="h-2.5 w-2.5" /> Cancel
                      </Button>
                      <Button size="sm" onClick={handleSaveJourney} disabled={isSavingJourney} className="h-7 px-2.5 text-[10px] font-semibold uppercase gap-1">
                        {isSavingJourney ? <RotateCcw className="h-2.5 w-2.5 animate-spin" /> : <Save className="h-2.5 w-2.5" />} Save
                      </Button>
                    </div>
                  ) : (
                    <Button size="sm" variant="ghost" onClick={() => setIsEditingJourney(true)}
                      className="h-7 px-2.5 text-[10px] font-semibold uppercase text-muted-foreground gap-1.5">
                      <Edit2 className="h-3 w-3" /> Edit
                    </Button>
                  )}
                </div>
                <div className="p-4 space-y-3">
                  <div className="grid grid-cols-3 gap-3">
                    {/* Stage */}
                    <div className="p-3 rounded-xl inverse text-foreground col-span-1 space-y-2">
                      <div className="text-[9px] font-semibold uppercase text-muted-foreground tracking-widest">Stage</div>
                      {isEditingJourney ? (
                        <Input value={editedJourney?.journey_stage || ""} onChange={(e) => setEditedJourney((p: any) => ({ ...p, journey_stage: e.target.value }))} className="h-7 text-xs bg-card/10 border-foreground/20 text-paper uppercase" />
                      ) : (
                        <div className="text-sm font-semibold text-paper uppercase leading-tight">{data.buyer_journey_analysis.journey_stage || "Discovery"}</div>
                      )}
                      <div className="h-1 w-full bg-card/10 rounded-full overflow-hidden">
                        <div className="h-full bg-primary" style={{ width: `${(isEditingJourney ? editedJourney?.sentiment_score : data.buyer_journey_analysis.sentiment_score) || 50}%` }} />
                      </div>
                    </div>
                    {/* Heat */}
                    <div className="p-3 rounded-xl bg-muted/50 border border-border space-y-2">
                      <div className="text-[9px] font-semibold uppercase text-muted-foreground tracking-widest">Heat</div>
                      {isEditingJourney ? (
                        <Input type="number" min="0" max="100" value={editedJourney?.sentiment_score || 50}
                          onChange={(e) => setEditedJourney((p: any) => ({ ...p, sentiment_score: parseInt(e.target.value) }))}
                          className="h-7 text-lg font-semibold text-warning bg-warning/5 border-warning/20 w-full" />
                      ) : (
                        <div className="text-2xl font-semibold text-warning">{data.buyer_journey_analysis.sentiment_score || 50}</div>
                      )}
                      {isEditingJourney ? (
                        <select value={editedJourney?.urgency_level} onChange={(e) => setEditedJourney((p: any) => ({ ...p, urgency_level: e.target.value }))}
                          className="w-full text-[9px] font-semibold uppercase border rounded px-1 py-0.5 bg-card">
                          {["Low", "Medium", "High", "Critical"].map(u => <option key={u} value={u}>{u}</option>)}
                        </select>
                      ) : (
                        <Badge className={cn("text-[9px] font-semibold uppercase border-none px-1.5 h-4",
                          data.buyer_journey_analysis.urgency_level === "High" || data.buyer_journey_analysis.urgency_level === "Critical" ? "bg-error text-on-accent" : "bg-border text-muted-foreground")}>
                          {data.buyer_journey_analysis.urgency_level || "Normal"}
                        </Badge>
                      )}
                    </div>
                    {/* Optimal play */}
                    <div className="p-3 rounded-xl bg-success/5 border border-success/10 space-y-1.5">
                      <div className="text-[9px] font-semibold uppercase text-success/70 tracking-widest">Play</div>
                      {isEditingJourney ? (
                        <Textarea value={editedJourney?.optimal_play || ""} onChange={(e) => setEditedJourney((p: any) => ({ ...p, optimal_play: e.target.value }))} className="min-h-[60px] text-[11px] bg-success/5 border-success/20 resize-none" />
                      ) : (
                        <p className="text-[11px] font-semibold text-success leading-relaxed">"{data.buyer_journey_analysis.optimal_play}"</p>
                      )}
                    </div>
                  </div>
                  {/* Strategic reasoning */}
                  <div className="p-3 rounded-xl bg-muted/50 border border-border">
                    <div className="text-[9px] font-semibold uppercase text-muted-foreground tracking-widest mb-1.5 flex items-center gap-1.5">
                      <MessageSquareQuote className="h-3 w-3" /> Strategic Reasoning
                    </div>
                    {isEditingJourney ? (
                      <Textarea value={editedJourney?.strategic_reasoning || ""} onChange={(e) => setEditedJourney((p: any) => ({ ...p, strategic_reasoning: e.target.value }))} className="min-h-[60px] text-[12px] resize-none" />
                    ) : (
                      <p className="text-[13px] text-muted-foreground leading-relaxed">{data.buyer_journey_analysis.strategic_reasoning}</p>
                    )}
                  </div>
                </div>
              </div>
            )}
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          INTEL TAB
         ══════════════════════════════════════════════════════════════════════ */}
      {activeTab === "intel" && (
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-6 flex gap-6 items-start">
          {/* Left nav */}
          <aside className="w-52 shrink-0 sticky top-[106px]">
            <div className="bg-card border border-border rounded-xl overflow-hidden">
              {INTEL_GROUPS.map((group) => (
                <div key={group.label} className="border-b border-border last:border-0">
                  <div className="px-3 py-2 text-[9px] font-semibold uppercase tracking-widest text-muted-foreground bg-muted/50">
                    {group.label}
                  </div>
                  {group.sections.map((s) => (
                    <button key={s.id} onClick={() => setActiveIntelSection(s.id)}
                      className={cn(
                        "w-full flex items-center gap-2.5 px-3 py-2.5 text-[11px] font-semibold text-left transition-all",
                        activeIntelSection === s.id
                          ? "bg-primary/5 text-primary border-l-2 border-primary"
                          : "text-muted-foreground hover:bg-muted/50 border-l-2 border-transparent",
                      )}>
                      <span className={activeIntelSection === s.id ? "text-primary" : "text-muted-foreground"}>{s.icon}</span>
                      {s.title}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </aside>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="bg-card border border-border rounded-xl overflow-hidden">

              {/* Section header */}
              <div className="px-6 py-4 border-b border-border flex items-center justify-between">
                <div>
                  {INTEL_GROUPS.flatMap(g => g.sections).find(s => s.id === activeIntelSection) && (
                    <div className="flex items-center gap-2.5">
                      <span className="text-primary">{INTEL_GROUPS.flatMap(g => g.sections).find(s => s.id === activeIntelSection)!.icon}</span>
                      <h2 className="text-sm font-semibold uppercase tracking-tight text-foreground">
                        {INTEL_GROUPS.flatMap(g => g.sections).find(s => s.id === activeIntelSection)!.title}
                      </h2>
                    </div>
                  )}
                </div>
                {/* Edit button for strategic command */}
                {activeIntelSection === "synthesis" && data.sales_research_report?.advanced_next_steps && (
                  isEditingStrategicCommand ? (
                    <div className="flex gap-2">
                      <Button size="sm" variant="ghost" onClick={() => setIsEditingStrategicCommand(false)} disabled={isSavingStrategic}
                        className="h-7 px-2.5 text-[10px] font-semibold uppercase gap-1">
                        <X className="h-2.5 w-2.5" /> Cancel
                      </Button>
                      <Button size="sm" onClick={handleSaveStrategicCommand} disabled={isSavingStrategic}
                        className="h-7 px-2.5 text-[10px] font-semibold uppercase gap-1">
                        {isSavingStrategic ? <RotateCcw className="h-2.5 w-2.5 animate-spin" /> : <Save className="h-2.5 w-2.5" />} Save
                      </Button>
                    </div>
                  ) : (
                    <Button size="sm" variant="outline" onClick={() => { setEditedStrategicCommand(data.sales_research_report.advanced_next_steps); setIsEditingStrategicCommand(true); }}
                      className="h-7 px-2.5 text-[10px] font-semibold uppercase border-dashed gap-1">
                      <Edit2 className="h-2.5 w-2.5" /> Edit Steps
                    </Button>
                  )
                )}
              </div>

              {/* Section content */}
              <div className="p-6">
                {/* CSO Verdict */}
                {activeIntelSection === "cso-verdict" && briefing && (
                  <div className="space-y-6">
                    <div className="cursor-pointer" onClick={() => setIsProofOpen(true)}>
                      <CSOCommandCard data={{ 
                        ...briefing.unified_command, 
                        strategic_pivot_usecase: briefing.strategic_pivot_usecase,
                        selected_product_name: briefing.selected_product_name,
                        selected_product_justification: briefing.selected_product_justification,
                        strategic_proof_points: briefing.strategic_proof_points,
                        lookalike_peer: briefing.lookalike_peer
                      }} />
                    </div>
                    {briefing.executive_blueprint_summary && (
                      <div className="p-4 rounded-xl bg-muted/50 border border-border space-y-2">
                        <h4 className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">Executive Summary</h4>
                        <p className="text-[14px] text-foreground leading-relaxed">{briefing.executive_blueprint_summary}</p>
                      </div>
                    )}
                    {briefing.advanced_strategic_pivots?.length && (
                      <div className="space-y-3">
                        <h4 className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                          <Zap className="h-3 w-3 text-warning" /> Advanced Strategic Pivots
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {briefing.advanced_strategic_pivots.map((pivot, i) => (
                            <div key={i} className="p-4 rounded-xl bg-warning/5 border border-warning/10 text-[13px] font-semibold text-foreground leading-relaxed">
                              <ReactMarkdown>{pivot}</ReactMarkdown>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Executive Blueprint */}
                {activeIntelSection === "synthesis" && (
                  <div className="space-y-6">
                    {/* Advanced next steps with editing */}
                    {(data.sales_research_report?.advanced_next_steps || editedStrategicCommand.length > 0) && (
                      <div className="space-y-3 pb-6 border-b border-border">
                        <h3 className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                          <Zap className="h-3 w-3 text-primary" /> Advanced Next Steps
                        </h3>
                        <div className="relative pl-5 border-l-2 border-primary/20 space-y-3">
                          {(isEditingStrategicCommand ? editedStrategicCommand : data.sales_research_report?.advanced_next_steps || []).map((step: any, i: number) => (
                            <div key={i} className="relative">
                              <div className="absolute -left-[22px] top-3 h-4 w-4 rounded-full bg-card border-2 border-primary flex items-center justify-center text-[8px] font-semibold text-primary">{i + 1}</div>
                              {isEditingStrategicCommand ? (
                                <div className="space-y-1">
                                  <Textarea value={step} onChange={(e) => { const ns = [...editedStrategicCommand]; ns[i] = e.target.value; setEditedStrategicCommand(ns); }}
                                    className="min-h-[80px] text-[13px] font-semibold resize-none" />
                                  <Button size="sm" variant="ghost" onClick={() => setEditedStrategicCommand(editedStrategicCommand.filter((_, idx) => idx !== i))}
                                    className="h-5 text-[9px] text-error hover:text-error uppercase">Remove</Button>
                                </div>
                              ) : (
                                <div className="p-4 rounded-xl bg-muted/50 border border-border text-[13px] font-semibold text-foreground leading-relaxed">
                                  <ReactMarkdown>{String(step)}</ReactMarkdown>
                                </div>
                              )}
                            </div>
                          ))}
                          {isEditingStrategicCommand && (
                            <Button size="sm" variant="outline" onClick={() => setEditedStrategicCommand([...editedStrategicCommand, ""])}
                              className="h-7 text-[10px] font-semibold uppercase border-dashed gap-1 w-full">
                              <Plus className="h-3 w-3" /> Add Step
                            </Button>
                          )}
                        </div>
                      </div>
                    )}
                    <IntelContent content={data.sales_research_report} excludeKeys={["advanced_next_steps"]} />
                  </div>
                )}

                {/* Discovery Intelligence */}
                {activeIntelSection === "discovery" && (
                  <div className="space-y-6">
                    <div className="p-5 rounded-xl bg-card border border-border shadow-sm">
                      <div className="flex items-center gap-2 mb-3">
                        <Badge className="bg-primary/10 text-primary border-none text-[9px] font-semibold uppercase">{discoverySource}</Badge>
                      </div>
                      <div className="prose prose-zinc dark:prose-invert max-w-none text-[14px] leading-[1.8]">
                        <ReactMarkdown>{extraMeta.lead_extracted_data?.discovery_insights || inputLead.lead_extracted_data?.discovery_insights || "No discovery insights."}</ReactMarkdown>
                      </div>
                    </div>
                    {(extraMeta.discovery_context?.comments || inputLead.discovery_context?.comments) && (
                      <div className="space-y-2">
                        <h4 className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">Original Context</h4>
                        <ul className="space-y-2">
                          {((extraMeta.discovery_context?.comments || inputLead.discovery_context?.comments) as string[]).map((c, i) => (
                            <li key={i} className="text-[13px] text-muted-foreground border-l-2 border-primary/20 pl-3 py-1">"{c}"</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                {/* Profile */}
                {activeIntelSection === "profile" && <IntelContent content={data.user_profile_analysis} />}

                {/* Website */}
                {activeIntelSection === "website" && <IntelContent content={data.website_analysis} />}

                {/* Viability */}
                {activeIntelSection === "viability" && (
                  <IntelContent content={data.viability_analysis || "No viability analysis available."} />
                )}

                {/* Pain Points */}
                {activeIntelSection === "pain-points" && (
                  <IntelContent content={data.target_pain_points || "No pain point analysis available."} />
                )}

                {/* Strategic Solutions */}
                {activeIntelSection === "solutions" && (
                  <IntelContent content={data.strategic_solutions || "No strategic solutions available."} />
                )}

                {/* Lead Score */}
                {activeIntelSection === "lead-score" && data.lead_score_analysis && (
                  <div className="space-y-6">
                    {typeof data.lead_score_analysis === "object" ? (
                      <>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          {[
                            { label: "Firmographic", score: data.lead_score_analysis.score_breakdown?.firmographic_fit?.score || 0, color: "text-info", bg: "bg-info/5 border-info/10" },
                            { label: "Persona", score: data.lead_score_analysis.score_breakdown?.persona_alignment?.score || 0, color: "text-success", bg: "bg-success/5 border-success/10" },
                            { label: "Behavioral", score: data.lead_score_analysis.score_breakdown?.behavioral_engagement?.score || 0, color: "text-warning", bg: "bg-warning/5 border-warning/10" },
                            { label: "Intent", score: data.lead_score_analysis.score_breakdown?.strategic_intent?.score || 0, color: "text-error", bg: "bg-error/5 border-error/10" },
                          ].map((item) => (
                            <div key={item.label} className={cn("p-4 rounded-xl border flex flex-col items-center text-center", item.bg)}>
                              <div className={cn("text-2xl font-semibold", item.color)}>{item.score}</div>
                              <div className="text-[9px] font-semibold uppercase tracking-widest text-muted-foreground mt-1">{item.label}</div>
                            </div>
                          ))}
                        </div>
                        {data.lead_score_analysis.analysis && (
                          <div className="p-5 rounded-xl inverse text-muted-foreground/70 border border-border text-[14px] leading-relaxed">
                            {data.lead_score_analysis.analysis}
                          </div>
                        )}
                        {data.lead_score_analysis.lead_score_recommendations?.length > 0 && (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {data.lead_score_analysis.lead_score_recommendations.map((rec: string, i: number) => (
                              <div key={i} className="flex items-start gap-2.5 p-3.5 rounded-xl bg-primary/5 border border-primary/10">
                                <div className="h-1.5 w-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
                                <span className="text-[13px] font-semibold text-foreground">{rec}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </>
                    ) : (
                      <IntelContent content={data.lead_score_analysis} />
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          SIGNALS TAB
         ══════════════════════════════════════════════════════════════════════ */}
      {activeTab === "signals" && (() => {
        const prospectPosts = (() => {
          const pa = data.user_profile_analysis;
          if (pa && typeof pa === "object" && Array.isArray(pa.posts_analysis)) return pa.posts_analysis;
          return [];
        })();
        const conversionCount = [
          data.extra_metadata?.download_marketing_material,
          data.extra_metadata?.demo_requested,
          data.extra_metadata?.referral_partner_introduction,
        ].filter(Boolean).length;
        const hasTriggers = (data.company_news?.length || 0) + (data.hiring_data?.length || 0) > 0;

        return (
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-6 space-y-6">

          {/* Signal overview stats */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { label: "Social Signals", value: data.post_engagements?.length || 0, color: "text-primary", bg: "border-primary/10 bg-primary/5" },
              { label: "Emails Tracked", value: data.email_history?.length || 0, color: "text-success", bg: "border-success/10 bg-success/5" },
              { label: "Conversions", value: conversionCount, color: "text-warning", bg: "border-warning/10 bg-warning/5" },
              { label: "News Triggers", value: data.company_news?.length || 0, color: "text-info", bg: "border-info/10 bg-info/5" },
              { label: "Hiring Signals", value: data.hiring_data?.length || 0, color: "text-plum", bg: "border-plum/10 bg-plum/5" },
              { label: "Prospect Posts", value: prospectPosts.length, color: "text-error", bg: "border-error/10 bg-error/5" },
            ].map(stat => (
              <div key={stat.label} className={cn("rounded-xl p-3.5 border", stat.bg)}>
                <div className="text-[8px] font-semibold uppercase tracking-widest text-muted-foreground mb-1">{stat.label}</div>
                <div className={cn("text-2xl font-semibold leading-none", stat.color)}>{stat.value}</div>
              </div>
            ))}
          </div>

          {/* Intent Signals Waterfall & Strategic Angles */}
          <div className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-border flex items-center justify-between">
              <span className="text-sm font-semibold uppercase tracking-tight flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-primary" /> Intent Signals Waterfall & Strategic Angles
              </span>
              <Badge className="bg-primary/10 text-primary border-none text-[10px] font-semibold uppercase tracking-wider">
                Ranked by priority
              </Badge>
            </div>
            <div className="p-5 space-y-4">
              <p className="text-[12px] text-muted-foreground leading-relaxed">
                Our multi-tiered waterfall scans prospect and company channels to identify high-intent triggers. Standard buying angles are dynamically generated based on active signals.
              </p>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                {[
                  {
                    title: "Direct Inbound",
                    score: "90-100",
                    active: !!(data.extra_metadata?.demo_requested || data.extra_metadata?.download_marketing_material),
                    activeLabel: data.extra_metadata?.demo_requested ? "Demo Requested" : "Asset Downloaded",
                    placeholder: "Web demo request or asset download",
                    desc: "Prospect took explicit action on our owned assets, indicating immediate purchasing intent.",
                    angle: "Direct offer addressing their stated interest with automated meeting links.",
                    color: "amber",
                    icon: <Zap className="h-4 w-4 text-warning" />,
                  },
                  {
                    title: "Active Hiring",
                    score: "85",
                    active: !!(data.hiring_data && data.hiring_data.length > 0),
                    activeLabel: `${data.hiring_data?.length || 0} Jobs Open`,
                    placeholder: "Active hiring on key roles",
                    desc: "Active company recruitment in operational or back-office roles matching our templates.",
                    angle: `Hiring ${data.hiring_data?.[0]?.role || "operations"} - position our templates to absorb operational overhead.`,
                    color: "purple",
                    icon: <TrendingUp className="h-4 w-4 text-plum" />,
                  },
                  {
                    title: "Competitor Intercept",
                    score: "75",
                    active: !!(data.post_engagements?.some((e: any) => e.target?.toLowerCase() !== "self" && e.target?.toLowerCase() !== "our" && e.target?.toLowerCase() !== "")),
                    activeLabel: "Competitor Comment",
                    placeholder: "Interactions on competitor pages",
                    desc: "Prospect left a comment on a direct competitor's page, asking questions or discussing software.",
                    angle: "Direct interception presenting automated alternatives to competitor friction points.",
                    color: "blue",
                    icon: <MessageSquareQuote className="h-4 w-4 text-info" />,
                  },
                  {
                    title: "Topic/Keyword Match",
                    score: "75",
                    active: prospectPosts.length > 0,
                    activeLabel: `${prospectPosts.length} Recent Posts`,
                    placeholder: "LinkedIn keyword posting/chat",
                    desc: "Prospect is actively posting or commenting on relevant industry keywords and topics.",
                    angle: "Contextual hook framing our automation platform around their specific topic discussions.",
                    color: "rose",
                    icon: <Linkedin className="h-4 w-4 text-error" />,
                  },
                  {
                    title: "General ICP Fit",
                    score: "30",
                    active: !(data.sales_research_report?.is_fit === false || data.sales_research_report?.icp_fit === false),
                    activeLabel: "ICP Confirmed",
                    placeholder: "Standard profile fit match",
                    desc: "Corporate parameters (size, sector) and persona seniority map to our sweet spot.",
                    angle: "Standard persona-based value prop customized for their specific role and industry vertical.",
                    color: "emerald",
                    icon: <Target className="h-4 w-4 text-success" />,
                  },
                ].map((tier, idx) => {
                  const borderClass = tier.active
                    ? tier.color === "amber" ? "border-warning/30 bg-warning/[0.03]"
                      : tier.color === "purple" ? "border-plum/30 bg-plum/[0.03]"
                      : tier.color === "blue" ? "border-info/30 bg-info/[0.03]"
                      : tier.color === "rose" ? "border-error/30 bg-error/[0.03]"
                      : "border-success/30 bg-success/[0.03]"
                    : "border-border bg-muted/50 opacity-60";
                  
                  return (
                    <div key={idx} className={cn("p-4 rounded-xl border flex flex-col justify-between space-y-3 transition-all", borderClass)}>
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-semibold uppercase text-muted-foreground tracking-wider">Tier {idx + 1}</span>
                          <span className="text-[10px] font-semibold text-muted-foreground">Score {tier.score}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {tier.icon}
                          <span className="text-xs font-semibold text-foreground">{tier.title}</span>
                        </div>
                        <p className="text-[10px] text-muted-foreground leading-snug">{tier.desc}</p>
                      </div>
                      
                      <div className="pt-2 border-t border-border">
                        {tier.active ? (
                          <div className="space-y-1">
                            <Badge variant="outline" className={cn("text-[9px] font-semibold uppercase tracking-wide border-none px-1.5 h-4.5",
                              tier.color === "amber" ? "text-warning bg-warning/10"
                              : tier.color === "purple" ? "text-plum bg-plum/10"
                              : tier.color === "blue" ? "text-info bg-info/10"
                              : tier.color === "rose" ? "text-error bg-error/10"
                              : "text-success bg-success/10"
                            )}>
                              {tier.activeLabel}
                            </Badge>
                            <div className="text-[10px] font-semibold text-foreground leading-snug">
                              "{tier.angle}"
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-1">
                            <span className="text-[9px] font-semibold text-muted-foreground uppercase tracking-widest">Not Detected</span>
                            <div className="text-[9px] text-muted-foreground leading-snug">
                              {tier.placeholder}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Contact Readiness */}
          <div className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-border">
              <span className="text-sm font-semibold uppercase tracking-tight flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-success" /> Contact Readiness
              </span>
            </div>
            <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {/* Email */}
              <div className={cn("p-3 rounded-xl border space-y-1.5 sm:col-span-2 lg:col-span-1",
                effectiveVerificationStatus === "verified" ? "bg-success/5 border-success/15" :
                effectiveVerificationStatus === "invalid" ? "bg-error/5 border-error/15" :
                effectiveEmail ? "bg-warning/5 border-warning/15" : "bg-muted/50 border-border")}>
                <div className="flex items-center justify-between">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  {effectiveVerificationStatus === "verified" && <ShieldCheck className="h-3 w-3 text-success" />}
                  {effectiveVerificationStatus === "invalid" && <ShieldAlert className="h-3 w-3 text-error" />}
                  {effectiveEmail && !["verified","invalid"].includes(effectiveVerificationStatus || "") && <ShieldQuestion className="h-3 w-3 text-warning" />}
                </div>
                <div className="text-[9px] font-semibold uppercase text-muted-foreground tracking-widest">Email</div>
                {effectiveEmail ? (
                  <>
                    <div className="text-[12px] font-semibold text-foreground break-all leading-tight">
                      {effectiveEmail}
                    </div>
                    <div className="mt-1">
                      <VerificationBadge status={effectiveVerificationStatus} />
                    </div>
                  </>

                ) : (
                  <div className="text-[10px] font-semibold uppercase text-muted-foreground">Not Found</div>
                )}
              </div>
              {/* LinkedIn */}
              <div className={cn("p-3 rounded-xl border space-y-1.5",
                effectiveLinkedin ? "bg-[#0077B5]/5 border-[#0077B5]/15" : "bg-muted/50 border-border")}>
                <div className="flex items-center justify-between">
                  <Linkedin className="h-4 w-4 text-muted-foreground" />
                  {effectiveLinkedin && <Check className="h-3 w-3 text-[#0077B5]" />}
                </div>
                <div className="text-[9px] font-semibold uppercase text-muted-foreground tracking-widest">LinkedIn</div>
                <div className={cn("text-[10px] font-semibold uppercase", effectiveLinkedin ? "text-[#0077B5]" : "text-muted-foreground")}>
                  {effectiveLinkedin ? "Profile Found" : "Not Found"}
                </div>
              </div>
              {/* Website */}
              <div className={cn("p-3 rounded-xl border space-y-1.5",
                effectiveWebsite ? "bg-primary/5 border-primary/15" : "bg-muted/50 border-border")}>
                <div className="flex items-center justify-between">
                  <Globe className="h-4 w-4 text-muted-foreground" />
                  {effectiveWebsite && <Check className="h-3 w-3 text-primary" />}
                </div>
                <div className="text-[9px] font-semibold uppercase text-muted-foreground tracking-widest">Website</div>
                <div className={cn("text-[10px] font-semibold uppercase", effectiveWebsite ? "text-primary" : "text-muted-foreground")}>
                  {effectiveWebsite ? "Tracked" : "Not Found"}
                </div>
              </div>
              {/* Overall readiness score */}
              {(() => {
                const score = Math.round([effectiveEmail, effectiveLinkedin, effectiveWebsite].filter(Boolean).length / 3 * 100);
                return (
                  <div className={cn("p-3 rounded-xl border space-y-1.5",
                    score === 100 ? "bg-success/5 border-success/15" :
                    score >= 60 ? "bg-warning/5 border-warning/15" :
                    "bg-muted/50 border-border")}>
                    <div className="text-[9px] font-semibold uppercase text-muted-foreground tracking-widest">Reachability</div>
                    <div className={cn("text-2xl font-semibold leading-none",
                      score === 100 ? "text-success" :
                      score >= 60 ? "text-warning" : "text-muted-foreground")}>
                      {score}%
                    </div>
                    <div className="h-1 w-full bg-border rounded-full overflow-hidden">
                      <div className={cn("h-full transition-all rounded-full",
                        score === 100 ? "bg-success" : score >= 60 ? "bg-warning" : "bg-muted-foreground/40")}
                        style={{ width: `${score}%` }} />
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>

          {/* Lead Origin */}
          {(discoverySource || data.extra_metadata?.lead_source || (data as any).input_lead_data?.lead_source) && (
            <div className="bg-card border border-border rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-border">
                <span className="text-sm font-semibold uppercase tracking-tight flex items-center gap-2">
                  <Search className="h-4 w-4 text-warning" /> Lead Origin
                </span>
              </div>
              <div className="p-4 flex flex-wrap gap-4">
                {(data.extra_metadata?.lead_source || (data as any).input_lead_data?.lead_source) && (
                  <div className="space-y-1">
                    <div className="text-[9px] font-semibold uppercase text-muted-foreground tracking-widest">Source Channel</div>
                    <Badge className="bg-warning/10 text-warning border-none text-[10px] font-semibold uppercase px-3 h-6">
                      {(data.extra_metadata?.lead_source || (data as any).input_lead_data?.lead_source || "").replace(/_/g, " ")}
                    </Badge>
                  </div>
                )}
                {discoverySource && (
                  <div className="space-y-1">
                    <div className="text-[9px] font-semibold uppercase text-muted-foreground tracking-widest">Discovery Method</div>
                    <Badge className="bg-primary/10 text-primary border-none text-[10px] font-semibold uppercase px-3 h-6">
                      {discoverySource.replace(/_/g, " ")}
                    </Badge>
                  </div>
                )}
                {(data.extra_metadata?.discovery_context || (data as any).input_lead_data?.discovery_context) && (
                  <div className="flex-1 min-w-[200px] space-y-1">
                    <div className="text-[9px] font-semibold uppercase text-muted-foreground tracking-widest">Original Signal</div>
                    <p className="text-[12px] text-muted-foreground leading-relaxed border-l-2 border-primary/20 pl-3">
                      {typeof (data.extra_metadata?.discovery_context || (data as any).input_lead_data?.discovery_context) === "string"
                        ? (data.extra_metadata?.discovery_context || (data as any).input_lead_data?.discovery_context)
                        : (data.extra_metadata?.discovery_context?.comments?.[0] || (data as any).input_lead_data?.discovery_context?.comments?.[0] || "Signal captured")}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Intent analysis (if exists) */}
          {data.intent_analysis && (
            <div className="bg-card border border-border rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-border flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Target className="h-4 w-4 text-primary" />
                  <span className="text-sm font-semibold uppercase tracking-tight">Access & Intent</span>
                </div>
                {isEditingIntent ? (
                  <div className="flex gap-1.5">
                    <Button size="sm" variant="ghost" onClick={() => { setIsEditingIntent(false); setEditedIntent({ ...data.intent_analysis }); }} disabled={isSavingIntent} className="h-7 px-2.5 text-[10px] font-semibold uppercase gap-1"><X className="h-2.5 w-2.5" /> Cancel</Button>
                    <Button size="sm" onClick={handleSaveIntent} disabled={isSavingIntent} className="h-7 px-2.5 text-[10px] font-semibold uppercase gap-1">{isSavingIntent ? <RotateCcw className="h-2.5 w-2.5 animate-spin" /> : <Save className="h-2.5 w-2.5" />} Save</Button>
                  </div>
                ) : (
                  <Button size="sm" variant="ghost" onClick={() => setIsEditingIntent(true)} className="h-7 px-2.5 text-[10px] font-semibold uppercase text-muted-foreground gap-1"><Edit2 className="h-3 w-3" /> Edit</Button>
                )}
              </div>
              <div className="p-5 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-primary/5 border border-primary/10 space-y-2">
                    <span className="text-[9px] font-semibold uppercase tracking-widest text-primary/70">Detected Intent</span>
                    {isEditingIntent ? (
                      <Input value={editedIntent?.intent || ""} onChange={(e) => setEditedIntent((p: any) => ({ ...p, intent: e.target.value }))} className="bg-primary/10 border-primary/20 text-primary uppercase h-9" />
                    ) : (
                      <div className="text-xl font-semibold text-primary capitalize">{data.intent_analysis.intent.replace(/_/g, " ")}</div>
                    )}
                    <div className="flex flex-wrap gap-2">
                      {isEditingIntent ? (
                        <select value={editedIntent?.sentiment} onChange={(e) => setEditedIntent((p: any) => ({ ...p, sentiment: e.target.value }))}
                          className="border rounded px-2 py-0.5 text-[10px] uppercase font-semibold bg-card border-border">
                          {["positive", "neutral", "negative"].map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                      ) : (
                        <Badge variant="outline" className="text-[10px] uppercase font-semibold">{data.intent_analysis.sentiment}</Badge>
                      )}
                      {data.intent_analysis.post_topic_depth && (
                        <Badge className="bg-primary/10 text-primary border-none text-[9px] font-semibold uppercase">{data.intent_analysis.post_topic_depth.replace(/_/g, " ")}</Badge>
                      )}
                    </div>
                  </div>
                  <div className="p-4 rounded-xl bg-success/5 border border-success/10 space-y-2">
                    <span className="text-[9px] font-semibold uppercase tracking-widest text-success/70">Next Best Action</span>
                    {isEditingIntent ? (
                      <Textarea value={editedIntent?.next_steps || ""} onChange={(e) => setEditedIntent((p: any) => ({ ...p, next_steps: e.target.value }))} className="min-h-[60px] bg-success/5 border-success/20 text-sm resize-none" />
                    ) : (
                      <p className="text-[13px] font-semibold text-success leading-relaxed">"{data.intent_analysis.next_steps}"</p>
                    )}
                  </div>
                </div>

                {/* Follow-up email — rendered separately below intent block */}
                {data.intent_analysis.recommended_email && (
                  <div className="p-4 rounded-xl bg-success/5 border border-success/10 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[9px] font-semibold uppercase tracking-widest text-success/70 flex items-center gap-1.5"><Mail className="h-3 w-3" /> Recommended Follow-up</span>
                      {isEditingIntentEmail ? (
                        <div className="flex gap-1.5">
                          <Button size="sm" variant="ghost" onClick={() => { setIsEditingIntentEmail(false); setEditedIntentEmail(data.intent_analysis?.recommended_email ?? ""); }} disabled={isSavingIntentEmail} className="h-6 px-2 text-[9px] font-semibold uppercase gap-1">Cancel</Button>
                          <Button size="sm" onClick={handleSaveIntentEmail} disabled={isSavingIntentEmail} className="h-6 px-2 text-[9px] font-semibold uppercase gap-1">{isSavingIntentEmail ? "Saving..." : "Save"}</Button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <Button size="sm" variant="ghost" onClick={() => setIsEditingIntentEmail(true)} className="h-6 px-2 text-[9px] font-semibold uppercase text-muted-foreground gap-1"><Edit2 className="h-2.5 w-2.5" /> Edit</Button>
                          <CopyButton text={data.intent_analysis.recommended_email} />
                        </div>
                      )}
                    </div>
                    {isEditingIntentEmail ? (
                      <Textarea
                        value={editedIntentEmail}
                        onChange={(e) => setEditedIntentEmail(e.target.value)}
                        className="min-h-[150px] text-[13px] leading-relaxed resize-none bg-success/10 border-success/20"
                      />
                    ) : (
                      <div className="prose prose-zinc dark:prose-invert max-w-none text-[13px] leading-relaxed font-medium text-foreground border-l-2 border-success/20 pl-3">
                        <ReactMarkdown>{data.intent_analysis.recommended_email}</ReactMarkdown>
                      </div>
                    )}
                  </div>
                )}

                {/* Summary */}
                {data.intent_analysis.summary && (
                  <div className="p-4 rounded-xl bg-muted/50 border border-border">
                    <div className="text-[9px] font-semibold uppercase tracking-widest text-muted-foreground mb-2 flex items-center gap-1.5"><Info className="h-3 w-3" /> Conversation Summary</div>
                    {isEditingIntent ? (
                      <Textarea value={editedIntent?.summary || ""} onChange={(e) => setEditedIntent((p: any) => ({ ...p, summary: e.target.value }))} className="min-h-[80px] text-[13px] resize-none" />
                    ) : (
                      <p className="text-[13px] text-muted-foreground leading-relaxed">{data.intent_analysis.summary}</p>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}


          {/* Email History */}
          {data.email_history && data.email_history.length > 0 && (
            <div className="bg-card border border-border rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-border flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-success/10"><Mail className="h-4 w-4 text-success" /></div>
                  <span className="text-sm font-semibold uppercase tracking-tight">Email History</span>
                </div>
                <Badge className="bg-success/10 text-success border-none text-[9px] font-semibold">{data.email_history.length} threads</Badge>
              </div>
              <div className="divide-y divide-border">
                {data.email_history.map((email, i) => (
                  <EmailHistoryRow key={email.id || i} email={email} />
                ))}
              </div>
            </div>
          )}

          {/* Meeting notes */}
          {data.meeting_notes && (
            <div className="flex items-start gap-3 p-4 rounded-xl bg-warning/5 border border-warning/15">
              <div className="p-2 rounded-lg bg-warning/10 text-warning shrink-0"><MessageSquareQuote className="h-4 w-4" /></div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-semibold uppercase tracking-widest text-warning">Human Intelligence</span>
                  <Badge className="bg-warning text-on-accent border-none text-[8px] font-semibold uppercase h-4 px-1.5">Meeting Notes</Badge>
                </div>
                <p className="text-[14px] text-foreground leading-relaxed border-l-2 border-warning/30 pl-3">{data.meeting_notes}</p>
              </div>
            </div>
          )}

          {/* Merged timeline */}
          <div className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-border">
              <span className="text-sm font-semibold uppercase tracking-tight flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" /> Interaction Timeline
              </span>
            </div>
            <div className="p-5">
              <div className="relative pl-7 border-l-2 border-border ml-2 space-y-4">
                {[
                  ...(data.post_engagements?.map(e => ({ ...e, _type: "social", _sort: Infinity })) || []),
                  // email_history shown in dedicated section above
                  ...(data.company_news?.map(n => ({ ...n, _type: "news", _sort: n.date ? new Date(n.date).getTime() : 0 })) || []),
                  ...(data.hiring_data?.map(h => ({ ...h, _type: "hiring", _sort: 0 })) || []),
                  ...(data.extra_metadata?.demo_requested ? [{ _type: "conversion", title: "Demo Requested", _sort: 0 }] : []),
                  ...(data.extra_metadata?.download_marketing_material ? [{ _type: "conversion", title: "Marketing Download", _sort: 0 }] : []),
                ]
                  .sort((a: any, b: any) => b._sort - a._sort)
                  .map((item: any, idx: number) => {
                    const nodeConfig: Record<string, { color: string; bg: string; icon: React.ReactNode }> = {
                      social: { color: "border-primary", bg: "bg-primary text-on-accent", icon: <Linkedin className="h-3 w-3" /> },
                      email: { color: "border-success/40", bg: "bg-success text-on-accent", icon: <Mail className="h-3 w-3" /> },
                      news: { color: "border-info/40", bg: "bg-info text-on-accent", icon: <Globe className="h-3 w-3" /> },
                      hiring: { color: "border-plum/40", bg: "bg-plum text-on-accent", icon: <ShieldCheck className="h-3 w-3" /> },
                      conversion: { color: "border-warning/40", bg: "bg-warning text-on-accent", icon: <Zap className="h-3 w-3" /> },
                    };
                    const cfg = nodeConfig[item._type] || nodeConfig.conversion;
                    return (
                      <div key={idx} className="relative">
                        <div className={cn("absolute -left-[33px] top-2.5 h-6 w-6 rounded-full border-2 border-border flex items-center justify-center z-10 shadow-sm", cfg.bg)}>
                          {cfg.icon}
                        </div>
                        <div className="p-3.5 rounded-xl bg-muted/50 border border-border hover:border-border transition-all">
                          {item._type === "social" && (
                            <div className="space-y-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-semibold text-foreground capitalize">{item.type} on {item.target} post</span>
                                <Badge variant="outline" className="text-[8px] uppercase border-primary/30 text-primary h-4 px-1.5">High Intent</Badge>
                              </div>
                              <p className="text-[12px] text-muted-foreground">{item.reaction_type ? `Reacted: ${item.reaction_type}` : `Comment: "${item.comment_text}"`}</p>
                              {item.post_url && <a href={item.post_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[9px] font-semibold uppercase text-primary hover:underline mt-1"><ExternalLink className="h-2.5 w-2.5" /> View Post</a>}
                            </div>
                          )}
                          {item._type === "email" && (
                            <div className="space-y-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-semibold text-foreground">{item.from}</span>
                                <div className="flex items-center gap-2">
                                  <span className="text-[9px] text-muted-foreground uppercase">{new Date(item.date).toLocaleDateString()}</span>
                                  <Badge variant="secondary" className={cn("text-[9px] uppercase font-semibold h-4 px-1.5", item.direction === "received" ? "bg-success/10 text-success" : "")}>{item.direction}</Badge>
                                </div>
                              </div>
                              <p className="text-[12px] font-medium text-foreground">{item.subject}</p>
                              <p className="text-[11px] text-muted-foreground leading-relaxed line-clamp-2">{item.text}</p>
                            </div>
                          )}
                          {item._type === "news" && (
                            <div className="space-y-0.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-semibold text-foreground">Market Event: {item.source}</span>
                                <span className="text-[9px] text-muted-foreground uppercase">{item.date}</span>
                              </div>
                              <p className="text-[12px] text-muted-foreground">{item.title}</p>
                            </div>
                          )}
                          {item._type === "hiring" && (
                            <div className="flex items-center justify-between gap-2">
                              <div>
                                <span className="text-[11px] font-semibold text-foreground">Hiring: {item.role}</span>
                                <p className="text-[11px] text-muted-foreground">{item.location}</p>
                              </div>
                              <Badge variant="outline" className="text-[8px] uppercase border-plum/30 text-plum h-4 px-1.5">Growth</Badge>
                            </div>
                          )}
                          {item._type === "conversion" && (
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] font-semibold text-foreground">Converted: {item.title}</span>
                              <Badge className="bg-warning text-on-accent border-none text-[8px] font-semibold uppercase h-4 px-1.5">High Intent</Badge>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                {!data.post_engagements?.length && !data.email_history?.length && !data.company_news?.length && !data.hiring_data?.length && (
                  <p className="text-sm text-muted-foreground py-4">No signals recorded yet for this lead.</p>
                )}
              </div>
            </div>
          </div>

          {/* Prospect LinkedIn Posts */}
          {prospectPosts.length > 0 && (
            <div className="bg-card border border-border rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-border flex items-center justify-between">
                <span className="text-sm font-semibold uppercase tracking-tight flex items-center gap-2">
                  <Linkedin className="h-4 w-4 text-[#0077B5]" /> Prospect's LinkedIn Posts
                </span>
                <Badge variant="outline" className="text-[9px] font-semibold uppercase border-error/20 text-error bg-error/5">Intent Signals</Badge>
              </div>
              <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                {prospectPosts.slice(0, 6).map((post: any, i: number) => (
                  <div key={i} className="p-4 rounded-xl bg-muted/50 border border-border hover:border-primary/30 transition-all group space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <Badge variant="outline" className="text-[8px] font-semibold uppercase border-border text-muted-foreground shrink-0">
                        {post.posted_date || "Recent"}
                      </Badge>
                      {post.post_url && (
                        <a href={post.post_url} target="_blank" rel="noopener noreferrer"
                          className="opacity-0 group-hover:opacity-100 transition-all text-muted-foreground hover:text-primary">
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                    <p className="text-[12px] font-semibold text-foreground leading-snug line-clamp-2">
                      {post.post_title}
                    </p>
                    <p className="text-[11px] text-muted-foreground leading-relaxed line-clamp-3 border-l-2 border-primary/10 pl-2">
                      "{post.summary}"
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Trigger Events (company news + hiring) */}
          {hasTriggers && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {data.company_news && data.company_news.length > 0 && (
                <div className="bg-card border border-border rounded-xl overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-border flex items-center justify-between">
                    <span className="text-sm font-semibold uppercase tracking-tight flex items-center gap-2">
                      <Globe className="h-4 w-4 text-info" /> Market Triggers
                    </span>
                    <Badge className="bg-info/10 text-info border-none text-[9px] font-semibold">{data.company_news.length}</Badge>
                  </div>
                  <div className="divide-y divide-border">
                    {data.company_news.slice(0, 5).map((news, i) => (
                      <div key={i} className="px-5 py-3 hover:bg-muted/50 transition-all">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-[12px] font-semibold text-foreground leading-snug">{news.title}</p>
                            <span className="text-[10px] text-muted-foreground font-semibold uppercase">{news.source}</span>
                          </div>
                          <span className="text-[9px] text-muted-foreground shrink-0 mt-0.5">{news.date}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {data.hiring_data && data.hiring_data.length > 0 && (
                <div className="bg-card border border-border rounded-xl overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-border flex items-center justify-between">
                    <span className="text-sm font-semibold uppercase tracking-tight flex items-center gap-2">
                      <TrendingUp className="h-4 w-4 text-plum" /> Hiring Signals
                    </span>
                    <Badge className="bg-plum/10 text-plum border-none text-[9px] font-semibold">{data.hiring_data.length} active</Badge>
                  </div>
                  <div className="divide-y divide-border">
                    {data.hiring_data.slice(0, 5).map((job, i) => (
                      <div key={i} className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-muted/50 transition-all">
                        <div>
                          <p className="text-[12px] font-semibold text-foreground">{job.role}</p>
                          <span className="text-[10px] text-muted-foreground font-semibold uppercase">{job.location}</span>
                        </div>
                        <Badge variant="outline" className="text-[8px] font-semibold uppercase border-plum/20 text-plum shrink-0">
                          Growth
                        </Badge>
                      </div>
                    ))}
                  </div>
                  {data.hiring_data.length > 1 && (
                    <div className="px-5 py-2 bg-plum/5 border-t border-plum/10">
                      <p className="text-[10px] font-semibold text-plum uppercase tracking-widest">
                        {data.hiring_data.length} open roles → scaling signal
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

        </div>
        );
      })()}

      {/* Knowledge Proof Sheet */}
      <Sheet open={isProofOpen} onOpenChange={setIsProofOpen}>
        <SheetContent side="right" className="sm:max-w-xl w-full overflow-y-auto bg-card border-l border-border p-0">
          <div className="p-8 space-y-8">
            <SheetHeader className="space-y-3">
              <div className="h-12 w-12 rounded-2xl bg-warning/10 text-warning flex items-center justify-center">
                <BookOpen className="h-6 w-6" />
              </div>
              <SheetTitle className="text-2xl font-semibold uppercase">Knowledge Proofs</SheetTitle>
              <SheetDescription className="text-muted-foreground font-medium">Strategic assets synthesized by our CSO to validate this command.</SheetDescription>
            </SheetHeader>
            <div className="space-y-6">
              {data?.cso_strategic_briefing?.unified_command?.sources?.map((source, i) => (
                <div key={i} className="p-5 rounded-xl bg-muted/50 border border-border space-y-3">
                  <Badge variant="outline" className="text-[10px] font-semibold uppercase tracking-widest border-primary/20 text-primary bg-primary/5">Asset: {source.source}</Badge>
                  <div className="prose prose-zinc dark:prose-invert max-w-none text-[14px] font-medium border-l-2 border-primary/10 pl-4 leading-relaxed">
                    <ReactMarkdown>{source.snippet}</ReactMarkdown>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
