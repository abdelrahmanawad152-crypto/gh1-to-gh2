"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  Copy,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { searchGh2Client } from "@/lib/gh2-search-client";
import {
  BEAT_META,
  useOptionalJourneyScroll,
} from "@/components/journey/JourneyScrollContext";
import { useOptionalHopperWorkspace } from "@/components/hopper/HopperWorkspaceContext";

interface Citation {
  title: string;
  category: string;
  internalHref: string;
  officialUrl: string;
}

type HopperModelChoice = "gemini-helium" | "gemini-3.5-flash-lite";

interface ChatMessage {
  id: string;
  role: "user" | "hopper";
  mode?: "gemini-rag" | "local-grounded";
  model?: string | null;
  fallbackUsed?: boolean;
  text: string;
  equation?: string;
  citations?: Citation[];
  errorNotice?: string;
  retryQuestion?: string;
}

interface HopperAskDrawerProps {
  standaloneOpen?: boolean;
  onStandaloneClose?: () => void;
  standalonePendingQuestion?: string | null;
  onClearStandalonePending?: () => void;
  standaloneContextLabel?: string;
}

const STANDALONE_SUGGESTIONS = [
  "Where did Clean Tree go in GH2?",
  "How do I replace my GH1 UserDictionary hack in C#?",
  "How do Display Rules replace Custom Preview?",
];

const INITIAL_WELCOME_MESSAGE: ChatMessage = {
  id: "welcome",
  role: "hopper",
  equation: "GH1 Habits → 🍐 Pear<Geo, Meta>",
  text: "Hey — I'm **Hopper**, wired to all **2,031 official Rhino 9.4 GH2 docs** and **32 Rosetta mappings**. Ask about any GH1 node, plugin habit, `Display Rule` syntax, or C#/Python `Pick Pears` snippet.",
};

function renderFormattedInline(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*\n]+\*\*|`[^`\n]+`|\*[^*\n]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[#141517]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={idx}
          className="rounded bg-[#EAE8E1] px-1 py-0.5 font-mono text-[11px] text-[#047857]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (
      part.startsWith("*") &&
      part.endsWith("*") &&
      !part.startsWith("**") &&
      part.length > 2
    ) {
      return (
        <em key={idx} className="italic text-[#141517]/90">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function CodeBlockCard({ lang, code }: { lang: string; code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  return (
    <div className="overflow-hidden rounded-xl border border-[#141517]/18 bg-[#141517] text-[#F4F3EE]">
      <div className="flex items-center justify-between border-b border-white/10 px-2.5 py-1">
        <span className="font-mono text-[9.5px] uppercase tracking-wider text-emerald-300">
          {lang || "code"}
        </span>
        <button
          type="button"
          onClick={() => void handleCopy()}
          aria-label="Copy code snippet"
          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[9.5px] text-white/70 hover:bg-white/10 hover:text-white"
        >
          {copied ? <Check className="h-2.5 w-2.5 text-emerald-400" /> : <Copy className="h-2.5 w-2.5" />}
          <span>{copied ? "Copied" : "Copy"}</span>
        </button>
      </div>
      <pre
        data-lenis-prevent
        className="overflow-x-auto p-2.5 font-mono text-[11px] leading-relaxed text-[#F4F3EE]"
      >
        <code>{code}</code>
      </pre>
    </div>
  );
}

type MarkdownSegment =
  | { type: "code"; lang: string; code: string }
  | { type: "markdown"; text: string };

function splitCodeSegments(input: string): MarkdownSegment[] {
  const segments: MarkdownSegment[] = [];
  const fenceRegex = /```([a-zA-Z0-9#+-]*)\r?\n([\s\S]*?)```/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;

  while ((match = fenceRegex.exec(input)) !== null) {
    if (match.index > lastIdx) {
      const before = input.slice(lastIdx, match.index).trim();
      if (before) segments.push({ type: "markdown", text: before });
    }
    segments.push({
      type: "code",
      lang: match[1] || "code",
      code: match[2].replace(/\r?\n$/, ""),
    });
    lastIdx = match.index + match[0].length;
  }

  if (lastIdx < input.length) {
    const rest = input.slice(lastIdx).trim();
    if (rest) segments.push({ type: "markdown", text: rest });
  }

  return segments;
}

function MarkdownBlocks({ text }: { text: string }) {
  const lines = text.split(/\r?\n/);
  const blocks: React.ReactNode[] = [];
  let paraBuffer: string[] = [];
  let ulBuffer: string[] = [];
  let olBuffer: string[] = [];
  let keySeq = 0;

  const flushParagraph = () => {
    if (paraBuffer.length === 0) return;
    const joined = paraBuffer.join(" ");
    blocks.push(
      <p key={`p-${keySeq++}`} className="leading-relaxed">
        {renderFormattedInline(joined)}
      </p>
    );
    paraBuffer = [];
  };

  const flushUl = () => {
    if (ulBuffer.length === 0) return;
    blocks.push(
      <ul
        key={`ul-${keySeq++}`}
        className="list-disc space-y-1 pl-4 marker:text-[#059669]"
      >
        {ulBuffer.map((item, i) => (
          <li key={i} className="leading-relaxed">
            {renderFormattedInline(item)}
          </li>
        ))}
      </ul>
    );
    ulBuffer = [];
  };

  const flushOl = () => {
    if (olBuffer.length === 0) return;
    blocks.push(
      <ol
        key={`ol-${keySeq++}`}
        className="list-decimal space-y-1 pl-4 marker:font-mono marker:text-[11px] marker:text-[#059669]"
      >
        {olBuffer.map((item, i) => (
          <li key={i} className="leading-relaxed">
            {renderFormattedInline(item)}
          </li>
        ))}
      </ol>
    );
    olBuffer = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushParagraph();
      flushUl();
      flushOl();
      continue;
    }

    const headingMatch = line.match(/^#{1,4}\s+(.+)$/);
    if (headingMatch) {
      flushParagraph();
      flushUl();
      flushOl();
      blocks.push(
        <div
          key={`h-${keySeq++}`}
          className="pt-0.5 text-[12px] font-semibold tracking-tight text-[#141517]"
        >
          {renderFormattedInline(headingMatch[1])}
        </div>
      );
      continue;
    }

    const ulMatch = line.match(/^[-*•]\s+(.+)$/);
    if (ulMatch) {
      flushParagraph();
      flushOl();
      ulBuffer.push(ulMatch[1]);
      continue;
    }

    const olMatch = line.match(/^\d+[.)]\s+(.+)$/);
    if (olMatch) {
      flushParagraph();
      flushUl();
      olBuffer.push(olMatch[1]);
      continue;
    }

    flushUl();
    flushOl();
    paraBuffer.push(line);
  }

  flushParagraph();
  flushUl();
  flushOl();

  return <>{blocks}</>;
}

function FormattedAnswer({ text }: { text: string }) {
  const segments = splitCodeSegments(text);
  return (
    <div className="space-y-2">
      {segments.map((seg, idx) =>
        seg.type === "code" ? (
          <CodeBlockCard key={idx} lang={seg.lang} code={seg.code} />
        ) : (
          <MarkdownBlocks key={idx} text={seg.text} />
        )
      )}
    </div>
  );
}

export function HopperAskDrawer({
  standaloneOpen = false,
  onStandaloneClose,
  standalonePendingQuestion = null,
  onClearStandalonePending,
  standaloneContextLabel = "GH2 Reference",
}: HopperAskDrawerProps) {
  const pathname = usePathname();
  const journey = useOptionalJourneyScroll();
  const hopperWorkspace = useOptionalHopperWorkspace();

  const closeJourney = journey?.closeAskHopper;
  const clearJourneyPending = journey?.clearPendingQuestion;

  const askDrawerOpen = journey ? journey.askDrawerOpen : standaloneOpen;
  const closeAskHopper = useCallback(() => {
    if (closeJourney) closeJourney();
    else onStandaloneClose?.();
  }, [closeJourney, onStandaloneClose]);

  const pendingQuestion = journey
    ? journey.pendingQuestion
    : standalonePendingQuestion;

  const clearPendingQuestion = useCallback(() => {
    if (clearJourneyPending) clearJourneyPending();
    else onClearStandalonePending?.();
  }, [clearJourneyPending, onClearStandalonePending]);

  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [selectedModel, setSelectedModel] =
    useState<HopperModelChoice>("gemini-helium");
  const [serviceMode, setServiceMode] = useState<"gemini-rag" | "local-grounded">(
    "gemini-rag"
  );
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_WELCOME_MESSAGE]);

  const messagesRef = useRef<ChatMessage[]>(messages);
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const inputRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  // Sync live service mode status when drawer opens
  useEffect(() => {
    if (!askDrawerOpen) return;
    let cancelled = false;
    fetch("/api/hopper")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { geminiConfigured?: boolean } | null) => {
        if (cancelled || !data) return;
        setServiceMode(data.geminiConfigured ? "gemini-rag" : "local-grounded");
      })
      .catch(() => {
        if (!cancelled) setServiceMode("local-grounded");
      });
    return () => {
      cancelled = true;
    };
  }, [askDrawerOpen]);

  const docMatch = pathname.match(/^\/docs\/([^/]+)\/([^/]+)$/);
  const docCategory = docMatch ? decodeURIComponent(docMatch[1]) : null;
  const docSlug = docMatch ? decodeURIComponent(docMatch[2]) : null;

  const activeBeat = journey?.activeBeat ?? (pathname.startsWith("/sandbox") ? "ch5-sandbox" : null);
  const activeDisplayRule = journey?.activeDisplayRule ?? null;
  const activeMeta = activeBeat ? BEAT_META[activeBeat] : null;

  const sandboxNodes = hopperWorkspace?.sandboxNodes;
  const activePinModifiers = hopperWorkspace?.activePinModifiers;
  const sandboxDisplayRule = hopperWorkspace?.sandboxDisplayRule ?? null;

  const liveDisplayRule =
    activeBeat === "ch2-optics" && journey
      ? `${journey.activeDisplayRule}\n${journey.ch2Scene.displayRules}`
      : sandboxDisplayRule
      ? sandboxDisplayRule
      : activeBeat === "ch5-sandbox" && journey
      ? journey.ch5Scene.displayRules
      : activeDisplayRule ?? undefined;

  const nodeCount = sandboxNodes?.length ?? 0;
  const pinModCount = activePinModifiers?.length ?? 0;

  const contextLine = activeMeta
    ? `${activeMeta.code} · ${activeMeta.label}${
        activeBeat === "ch2-optics" && activeDisplayRule
          ? ` · Rule: ${activeDisplayRule}`
          : activeBeat === "ch5-sandbox" && nodeCount > 0
          ? ` · ${nodeCount} nodes${pinModCount > 0 ? ` · ${pinModCount} pin mod` : ""}`
          : ""
      }`
    : docCategory && docSlug
    ? `Doc · ${docCategory}/${docSlug}`
    : standaloneContextLabel;

  const suggestions = activeMeta ? activeMeta.suggestedQuestions : STANDALONE_SUGGESTIONS;

  const askQuestion = useCallback(
    async (rawQuestion: string) => {
      const q = rawQuestion.trim();
      if (!q) return;

      const history = messagesRef.current
        .filter((m) => m.id !== "welcome" && m.text.trim().length > 0)
        .slice(-8)
        .map((m) => ({
          role: (m.role === "user" ? "user" : "assistant") as "user" | "assistant",
          content: m.text,
        }));

      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: "user",
        text: q,
      };
      setMessages((prev) => [...prev, userMsg]);
      setBusy(true);

      let requestErrorNotice: string | undefined;

      try {
        const res = await fetch("/api/hopper", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            question: q,
            model: selectedModel,
            history,
            context: {
              currentPath: pathname,
              currentChapter: activeMeta
                ? `${activeMeta.code} · ${activeMeta.label}`
                : pathname.startsWith("/sandbox")
                ? "05 · Full GH2 Sandbox"
                : pathname.startsWith("/rosetta")
                ? "Rosetta Stone Matrix"
                : docCategory && docSlug
                ? `GH2 Doc · ${docCategory}/${docSlug}`
                : standaloneContextLabel,
              currentTopic: activeMeta?.label ?? standaloneContextLabel,
              activeBeat,
              sandboxNodes: sandboxNodes ?? [],
              activePinModifiers: activePinModifiers ?? [],
              activeDisplayRule: liveDisplayRule,
              docCategory,
              docSlug,
            },
          }),
        });

        if (res.ok) {
          const payload = (await res.json()) as {
            mode?: "gemini-rag" | "local-grounded";
            model?: string | null;
            fallbackUsed?: boolean;
            answer?: string;
            iconEquation?: string;
            citations?: Citation[];
            geminiError?: string | null;
          };

          const nextMode = payload.mode ?? "local-grounded";
          setServiceMode(nextMode);

          setMessages((prev) => [
            ...prev,
            {
              id: `h-${Date.now()}`,
              role: "hopper",
              mode: nextMode,
              model: payload.model ?? null,
              fallbackUsed: Boolean(payload.fallbackUsed),
              equation: payload.iconEquation,
              text: payload.answer ?? "",
              citations: payload.citations ?? [],
              errorNotice: payload.geminiError ?? undefined,
              retryQuestion: payload.geminiError ? q : undefined,
            },
          ]);
          return;
        }

        const errBody = (await res.json().catch(() => null)) as {
          error?: string;
          answer?: string;
          iconEquation?: string;
        } | null;

        // Friendly Hopper safeguard replies (rate limit / oversized question)
        if ((res.status === 429 || res.status === 413) && errBody?.answer) {
          const friendlyAnswer = errBody.answer;
          setMessages((prev) => [
            ...prev,
            {
              id: `h-${Date.now()}`,
              role: "hopper",
              equation: errBody.iconEquation,
              text: friendlyAnswer,
              citations: [],
            },
          ]);
          return;
        }

        requestErrorNotice = `API ${res.status}: ${errBody?.error || res.statusText || "Request failed"} — showing offline docs fallback.`;
      } catch (err) {
        requestErrorNotice = `Network error reaching /api/hopper (${
          err instanceof Error ? err.message : "offline"
        }) — showing offline docs fallback.`;
      } finally {
        setBusy(false);
      }

      setServiceMode("local-grounded");

      const fallback = await searchGh2Client(q, 5, 3);
      const topRosetta = fallback.rosettaHits[0];
      const topDoc = fallback.docHits[0];

      const answerText = topRosetta
        ? `**${topRosetta.equation}**\n\n- **Your GH1 habit:** ${topRosetta.gh1}\n- **The GH2 move:** **${topRosetta.gh2}** — ${topRosetta.why}${
            topDoc ? `\n\nOfficial **${topDoc.title}** notes: ${topDoc.summary}` : ""
          }`
        : topDoc
        ? `From the official Rhino 9.4 **${topDoc.title}** (${topDoc.category}) documentation:\n\n${topDoc.summary}`
        : `I searched all ${fallback.totalDocs.toLocaleString("en-US")} official GH2 pages and didn't see an exact hit for "${q}". Try asking about **Pear**, **Meta Data**, **#**, **Pin Modifiers**, **Shout**, or **Display Rules**.`;

      setMessages((prev) => [
        ...prev,
        {
          id: `h-${Date.now()}`,
          role: "hopper",
          mode: "local-grounded",
          equation:
            topRosetta?.equation ??
            (topDoc ? `📖 ${topDoc.title}` : "🍐 2,031 GH2 Docs"),
          text: answerText,
          citations: fallback.docHits.slice(0, 4).map((d) => ({
            title: d.title,
            category: d.category,
            internalHref: `/docs/${d.category}/${d.slug}`,
            officialUrl: d.url,
          })),
          errorNotice: requestErrorNotice,
          retryQuestion: q,
        },
      ]);
    },
    [
      activeBeat,
      activeMeta,
      activePinModifiers,
      docCategory,
      docSlug,
      liveDisplayRule,
      pathname,
      sandboxNodes,
      selectedModel,
      standaloneContextLabel,
    ]
  );

  useEffect(() => {
    if (!askDrawerOpen) return;
    const t = window.setTimeout(() => inputRef.current?.focus(), 30);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeAskHopper();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [askDrawerOpen, closeAskHopper]);

  useEffect(() => {
    if (!askDrawerOpen || !pendingQuestion) return;
    const q = pendingQuestion;
    const t = window.setTimeout(() => {
      clearPendingQuestion();
      void askQuestion(q);
    }, 0);
    return () => window.clearTimeout(t);
  }, [askDrawerOpen, pendingQuestion, clearPendingQuestion, askQuestion]);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      Boolean(
        window.matchMedia &&
          window.matchMedia("(prefers-reduced-motion: reduce)").matches
      );
    endRef.current?.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth" });
  }, [messages, busy]);

  if (!askDrawerOpen) return null;

  return (
    <>
      {/* Mobile Bottom Sheet Backdrop */}
      <div
        data-lenis-prevent
        aria-hidden="true"
        onClick={closeAskHopper}
        className="fixed inset-0 z-50 bg-[#141517]/30 md:hidden"
      />

      <section
        role="dialog"
        aria-label="Ask Hopper AI Tutor"
        data-lenis-prevent
        className="fixed inset-x-0 bottom-0 z-50 w-full animate-sheet-up md:inset-x-auto md:bottom-20 md:right-6 md:w-[min(450px,calc(100vw-3rem))] md:animate-none"
      >
        <div className="liquid-glass-drawer hopper-sheet-shell">
          <div className="liquid-glass-drawer-inner flex h-[85dvh] max-h-[85dvh] flex-col bg-[#FAF9F5]/98 md:bg-white/88 border border-[#141517]/10 overflow-hidden md:h-auto md:max-h-[72vh]">
            {/* Mobile Bottom Sheet Handle */}
            <div
              aria-hidden="true"
              className="mx-auto mt-2.5 mb-0.5 h-1 w-10 shrink-0 rounded-full bg-[#141517]/20 md:hidden"
            />

            {/* Header */}
            <div className="border-b border-[#141517]/10 px-4 py-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Sparkles className="h-4 w-4 shrink-0 text-[#047857]" />
                  <span className="text-xs font-semibold text-[#141517] whitespace-nowrap">
                    Ask Hopper
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[9.5px] font-medium whitespace-nowrap ${
                      serviceMode === "gemini-rag"
                        ? "border-[#059669]/25 bg-[#059669]/10 text-[#047857]"
                        : "border-[#D97706]/30 bg-[#D97706]/10 text-[#B45309]"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        serviceMode === "gemini-rag" ? "bg-[#059669]" : "bg-[#D97706]"
                      }`}
                    />
                    <span>
                      {serviceMode === "gemini-rag" ? "Gemini Live" : "Offline Docs"}
                    </span>
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <div
                    role="group"
                    aria-label="Hopper model selector"
                    className="inline-flex items-center rounded-full border border-[#141517]/12 bg-[#F4F3EE]/85 p-0.5"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedModel("gemini-helium")}
                      aria-pressed={selectedModel === "gemini-helium"}
                      title="Smarter reasoning (gemini-helium · thinking_level: low)"
                      className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold transition-colors ${
                        selectedModel === "gemini-helium"
                          ? "bg-[#047857] text-white shadow-xs"
                          : "text-[#52555C] hover:text-[#141517]"
                      }`}
                    >
                      Helium
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedModel("gemini-3.5-flash-lite")}
                      aria-pressed={selectedModel === "gemini-3.5-flash-lite"}
                      title="Instant replies (gemini-3.5-flash-lite)"
                      className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold transition-colors ${
                        selectedModel === "gemini-3.5-flash-lite"
                          ? "bg-[#141517] text-[#F4F3EE] shadow-xs"
                          : "text-[#52555C] hover:text-[#141517]"
                      }`}
                    >
                      Flash-Lite
                    </button>
                  </div>

                  {messages.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setMessages([INITIAL_WELCOME_MESSAGE])}
                      title="Reset conversation thread"
                      aria-label="Reset conversation thread"
                      className="inline-flex h-8 w-8 md:h-7 md:w-7 items-center justify-center rounded-full text-[#52555C] hover:bg-[#141517]/10 hover:text-[#141517]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={closeAskHopper}
                    aria-label="Close Ask Hopper drawer"
                    className="inline-flex h-8 w-8 md:h-7 md:w-7 items-center justify-center rounded-full text-[#52555C] hover:bg-[#141517]/10 hover:text-[#141517]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="mt-1 flex items-center justify-between gap-2 pl-6">
                <div className="tabular-mono truncate text-[10px] text-[#52555C]">
                  Context: {contextLine}
                </div>
                <span className="tabular-mono shrink-0 text-[9.5px] font-medium text-[#047857]">
                  {selectedModel === "gemini-helium"
                    ? "gemini-helium · low"
                    : "gemini-3.5-flash-lite · instant"}
                </span>
              </div>
            </div>

            {/* Messages */}
            <div
              data-lenis-prevent
              className="flex-1 space-y-3 overflow-y-auto overscroll-contain px-3.5 py-3"
            >
            {messages.map((m) => (
              <div
                key={m.id}
                className={`rounded-[18px] px-3.5 py-2.5 text-xs leading-relaxed ${
                  m.role === "user"
                    ? "ml-6 bg-[#141517] text-[#F4F3EE]"
                    : "mr-2 border border-[#141517]/10 bg-white/95 text-[#141517]"
                }`}
              >
                {m.role === "hopper" && (m.equation || m.mode) && (
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1.5">
                    {m.equation && (
                      <span className="tabular-mono inline-block rounded-full bg-[#059669]/12 px-2 py-0.5 text-[10px] font-semibold text-[#047857]">
                        {m.equation}
                      </span>
                    )}
                    {m.mode && (
                      <span className="tabular-mono text-[9.5px] text-[#52555C]">
                        {m.mode === "gemini-rag"
                          ? m.model
                            ? m.fallbackUsed
                              ? `${m.model} · fallback`
                              : m.model
                            : "Gemini Live"
                          : "Offline Docs"}
                      </span>
                    )}
                  </div>
                )}

                {m.errorNotice && (
                  <div className="mb-2 flex items-start justify-between gap-2 rounded-xl border border-[#D97706]/35 bg-[#D97706]/10 px-2.5 py-1.5 text-[11px] text-[#92400E]">
                    <div className="flex items-start gap-1.5 min-w-0">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D97706]" />
                      <span className="break-words">{m.errorNotice}</span>
                    </div>
                    {m.retryQuestion && (
                      <button
                        type="button"
                        onClick={() => void askQuestion(m.retryQuestion!)}
                        disabled={busy}
                        className="shrink-0 rounded-full border border-[#D97706]/40 bg-white/80 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#92400E] hover:bg-white disabled:opacity-40"
                      >
                        Retry
                      </button>
                    )}
                  </div>
                )}

                {m.role === "user" ? (
                  <p className="whitespace-pre-wrap">{m.text}</p>
                ) : (
                  <FormattedAnswer text={m.text} />
                )}

                {m.citations && m.citations.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {m.citations.map((c) => (
                      <div
                        key={c.internalHref}
                        className="inline-flex items-center rounded-full border border-[#059669]/30 bg-[#059669]/10 font-mono text-[10px] text-[#047857]"
                      >
                        <Link
                          href={c.internalHref}
                          onClick={closeAskHopper}
                          className="px-2 py-0.5 hover:underline"
                        >
                          {c.title}
                        </Link>
                        <a
                          href={c.officialUrl}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`Open official Rhino doc for ${c.title}`}
                          className="border-l border-[#059669]/25 px-1.5 py-0.5 hover:bg-[#059669]/15 rounded-r-full"
                        >
                          <ArrowUpRight className="h-2.5 w-2.5" />
                        </a>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {busy && (
              <div className="mr-2 flex items-center gap-2 rounded-[18px] border border-[#141517]/10 bg-white/90 px-3.5 py-2.5 text-xs text-[#52555C]">
                <span className="inline-flex gap-1" aria-hidden="true">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#059669] animate-pulse" />
                  <span className="h-1.5 w-1.5 rounded-full bg-[#059669] animate-pulse [animation-delay:150ms]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-[#059669] animate-pulse [animation-delay:300ms]" />
                </span>
                <span>Retrieving 2,031 GH2 docs + synthesizing...</span>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Chapter-aware suggested pills */}
          <div
            data-lenis-prevent
            className="scroll-fade-right flex gap-1.5 overflow-x-auto no-scrollbar border-t border-[#141517]/10 pl-3.5 pr-7 py-2"
          >
            {suggestions.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => void askQuestion(q)}
                disabled={busy}
                className="shrink-0 rounded-full border border-[#141517]/15 bg-white/90 px-2.5 py-1 text-[10px] font-medium text-[#141517] hover:border-[#059669] hover:text-[#047857] disabled:opacity-50"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!input.trim() || busy) return;
              const next = input;
              setInput("");
              void askQuestion(next);
            }}
            className="flex items-center gap-2 border-t border-[#141517]/10 bg-white/85 px-3 py-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:pb-2.5"
          >
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={1200}
              placeholder="Ask about GH1 habits, Display Rules, C# Pick Pears..."
              className="w-full bg-transparent px-1 text-[15px] md:text-xs text-[#141517] placeholder:text-[#52555C] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim() || busy}
              aria-label="Send question to Hopper"
              className="inline-flex h-9 w-9 md:h-7 md:w-7 shrink-0 items-center justify-center rounded-full bg-[#047857] text-white disabled:opacity-40 hover:bg-[#065f46]"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      </div>
    </section>
    </>
  );
}
