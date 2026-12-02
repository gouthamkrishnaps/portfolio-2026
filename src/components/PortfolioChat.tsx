"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  MessageSquare,
  X,
  Send,
  Sparkles,
  RotateCcw,
  Maximize2,
  Minimize2,
  Copy,
  Check,
  Reply,
} from "lucide-react";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  replyTo?: string;
}

const STARTER_PROMPTS = [
  "What projects has Goutham built?",
  "Tell me about his tech stack",
  "Is he open to new roles?",
];

const INITIAL_MESSAGE: Message = {
  id: "welcome",
  role: "assistant",
  content:
    "Hey! I'm Goutham's Digital Twin. Ask me anything about his projects, experience, tech stack, or how to get in touch.",
};

function renderInlineMarkdown(text: string, keyPrefix: string): React.ReactNode[] {
  const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)]+\)|https?:\/\/[^\s)]+)/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    const key = `${keyPrefix}-${idx++}`;

    if (token.startsWith("**") && token.endsWith("**")) {
      parts.push(
        <strong key={key} className="font-semibold text-zinc-950 dark:text-white">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("`") && token.endsWith("`")) {
      parts.push(
        <code
          key={key}
          className="px-1.5 py-0.5 rounded bg-zinc-200/70 dark:bg-zinc-800 text-indigo-600 dark:text-indigo-300 font-mono text-[11px]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("[")) {
      const linkMatch = /^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/.exec(token);
      if (linkMatch) {
        parts.push(
          <a
            key={key}
            href={linkMatch[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="text-indigo-600 dark:text-indigo-400 underline underline-offset-2 hover:opacity-80"
          >
            {linkMatch[1]}
          </a>
        );
      } else {
        parts.push(token);
      }
    } else {
      parts.push(
        <a
          key={key}
          href={token}
          target="_blank"
          rel="noopener noreferrer"
          className="text-indigo-600 dark:text-indigo-400 underline underline-offset-2 hover:opacity-80 break-all"
        >
          {token}
        </a>
      );
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

function FormattedMessage({ content }: { content: string }) {
  const blocks = content.split(/\n\s*\n/).filter((b) => b.trim().length > 0);

  return (
    <div className="space-y-2.5 leading-relaxed">
      {blocks.map((block, bIdx) => {
        const lines = block.split("\n").map((l) => l.trimEnd());
        const isList = lines.every((l) => /^([-*•]|\d+\.)\s+/.test(l.trim()));

        if (isList) {
          return (
            <ul key={`b-${bIdx}`} className="space-y-1.5 pl-1">
              {lines.map((line, lIdx) => {
                const cleaned = line.trim().replace(/^([-*•]|\d+\.)\s+/, "");
                return (
                  <li key={`l-${bIdx}-${lIdx}`} className="flex items-start gap-2">
                    <span
                      aria-hidden="true"
                      className="mt-1.5 w-1.5 h-1.5 rounded-full bg-indigo-500 dark:bg-indigo-400 shrink-0"
                    />
                    <span className="flex-1">
                      {renderInlineMarkdown(cleaned, `li-${bIdx}-${lIdx}`)}
                    </span>
                  </li>
                );
              })}
            </ul>
          );
        }

        return (
          <div key={`b-${bIdx}`} className="space-y-1">
            {lines.map((line, lIdx) => {
              const trimmed = line.trim();
              if (/^([-*•]|\d+\.)\s+/.test(trimmed)) {
                const cleaned = trimmed.replace(/^([-*•]|\d+\.)\s+/, "");
                return (
                  <div key={`l-${bIdx}-${lIdx}`} className="flex items-start gap-2 pl-1">
                    <span
                      aria-hidden="true"
                      className="mt-1.5 w-1.5 h-1.5 rounded-full bg-indigo-500 dark:bg-indigo-400 shrink-0"
                    />
                    <span className="flex-1">
                      {renderInlineMarkdown(cleaned, `mix-${bIdx}-${lIdx}`)}
                    </span>
                  </div>
                );
              }
              return (
                <p key={`l-${bIdx}-${lIdx}`}>
                  {renderInlineMarkdown(trimmed, `p-${bIdx}-${lIdx}`)}
                </p>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

export default function PortfolioChat() {
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [messages, setMessages] = useState<Message[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [quotedMessage, setQuotedMessage] = useState<Message | null>(null);
  const [mobileBox, setMobileBox] = useState<{ top: number; height: number } | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const nextIdRef = useRef(0);

  useEffect(() => {
    if (!isOpen) return;

    const updateViewport = () => {
      if (window.innerWidth >= 640) {
        setMobileBox(null);
        return;
      }
      const vv = window.visualViewport;
      const vh = vv ? vv.height : window.innerHeight;
      const offsetTop = vv ? vv.offsetTop : 0;
      const topClearance = isExpanded ? 0 : 78;
      const bottomGap = isExpanded ? 0 : 12;
      setMobileBox({
        top: offsetTop + topClearance,
        height: Math.max(220, vh - topClearance - bottomGap),
      });
    };

    const rafId = requestAnimationFrame(updateViewport);
    const vv = window.visualViewport;
    vv?.addEventListener("resize", updateViewport);
    vv?.addEventListener("scroll", updateViewport);
    window.addEventListener("resize", updateViewport);

    return () => {
      cancelAnimationFrame(rafId);
      vv?.removeEventListener("resize", updateViewport);
      vv?.removeEventListener("scroll", updateViewport);
      window.removeEventListener("resize", updateViewport);
    };
  }, [isOpen, isExpanded]);

  useEffect(() => {
    if (!isOpen || !isExpanded || !mobileBox) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, isExpanded, mobileBox]);

  useEffect(() => {
    const handleOpen = () => {
      setIsOpen(true);
      requestAnimationFrame(() => inputRef.current?.focus());
    };
    window.addEventListener("open-portfolio-chat", handleOpen);
    return () => window.removeEventListener("open-portfolio-chat", handleOpen);
  }, []);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isLoading, isOpen]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;

    const cleanQuote = quotedMessage
      ? quotedMessage.content
          .replace(/\*\*([^*]+)\*\*/g, "$1")
          .replace(/`([^`]+)`/g, "$1")
          .replace(/\s+/g, " ")
          .trim()
      : undefined;

    const userMsg: Message = {
      id: `user-${++nextIdRef.current}`,
      role: "user",
      content: trimmed,
      replyTo: cleanQuote
        ? `${cleanQuote.slice(0, 120)}${cleanQuote.length > 120 ? "..." : ""}`
        : undefined,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput("");
    setQuotedMessage(null);
    setIsLoading(true);

    try {
      const apiMessages = nextHistory
        .filter((m) => m.id !== "welcome")
        .map((m) => ({
          role: m.role,
          content: m.replyTo ? `Regarding: "${m.replyTo}"\n\n${m.content}` : m.content,
        }));

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: apiMessages }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Something went wrong. Please try again.");
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${++nextIdRef.current}`,
          role: "assistant",
          content: data.reply,
        },
      ]);
    } catch (err) {
      const errorText =
        err instanceof Error
          ? err.message
          : "Unable to reach the assistant right now.";
      setMessages((prev) => [
        ...prev,
        {
          id: `error-${++nextIdRef.current}`,
          role: "assistant",
          content: errorText,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleReset = () => {
    setMessages([INITIAL_MESSAGE]);
    setInput("");
    setQuotedMessage(null);
  };

  const handleCopy = (msg: Message) => {
    navigator.clipboard?.writeText(msg.content);
    setCopiedId(msg.id);
    setTimeout(() => {
      setCopiedId((prev) => (prev === msg.id ? null : prev));
    }, 1500);
  };

  const handleQuote = (msg: Message) => {
    setQuotedMessage(msg);
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const showStarters = messages.length === 1 && !isLoading;

  return (
    <div
      className={`fixed flex flex-col items-end ${
        isOpen && mobileBox
          ? isExpanded
            ? "left-0 right-0 z-[70] sm:z-40 sm:left-auto sm:right-6 sm:bottom-6 sm:top-auto"
            : "left-3 right-3 z-40 sm:left-auto sm:right-6 sm:bottom-6 sm:top-auto"
          : "bottom-4 right-4 z-40 sm:bottom-6 sm:right-6"
      }`}
      style={isOpen && mobileBox ? { top: `${mobileBox.top}px` } : undefined}
    >
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            role="dialog"
            aria-label="Goutham's Twin"
            style={
              mobileBox
                ? { height: `${mobileBox.height}px`, maxHeight: `${mobileBox.height}px` }
                : undefined
            }
            className={`sm:mb-3 border-zinc-200/80 dark:border-zinc-800 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-xl shadow-2xl flex flex-col overflow-hidden transition-[width,height] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              isExpanded
                ? "w-full rounded-none border-0 sm:rounded-2xl sm:border sm:w-[min(92vw,720px)] sm:h-[calc(100dvh-11rem)] sm:max-h-[calc(100dvh-11rem)]"
                : "w-full rounded-2xl border sm:w-[440px] md:w-[480px] sm:h-[600px] sm:max-h-[calc(100dvh-11rem)]"
            }`}
          >
            {/* Header */}
            <div className="shrink-0 flex items-center justify-between px-4 py-3 border-b border-zinc-200/70 dark:border-zinc-800/80 bg-zinc-50/70 dark:bg-zinc-900/50">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                  <Sparkles size={15} />
                </div>
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-900 dark:text-zinc-100 leading-none">
                    Goutham&apos;s Twin
                  </h3>
                  <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                    Digital Twin · Portfolio Guide
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setIsExpanded((prev) => !prev)}
                  aria-label={isExpanded ? "Restore chat size" : "Enlarge chat window"}
                  title={isExpanded ? "Restore size" : "Enlarge window"}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-200/60 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                >
                  {isExpanded ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  aria-label="Reset conversation"
                  title="Reset chat"
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-200/60 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                >
                  <RotateCcw size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Close chat"
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-200/60 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div
              data-lenis-prevent
              className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 space-y-3"
            >
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`group flex flex-col ${
                    msg.role === "user" ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-xs sm:text-[13px] leading-relaxed ${
                      msg.role === "user"
                        ? "bg-indigo-600 text-white rounded-br-sm"
                        : "bg-zinc-100 dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 border border-zinc-200/70 dark:border-zinc-800 rounded-bl-sm"
                    }`}
                  >
                    {msg.replyTo && (
                      <div className="mb-2 px-2.5 py-1.5 rounded-lg border-l-2 border-cyan-300 bg-black/20 text-[11px] text-indigo-100/90 line-clamp-2">
                        {msg.replyTo}
                      </div>
                    )}
                    {msg.role === "user" ? (
                      <span className="whitespace-pre-wrap">{msg.content}</span>
                    ) : (
                      <FormattedMessage content={msg.content} />
                    )}
                  </div>

                  {/* Copy & Re-mention Actions */}
                  {msg.id !== "welcome" && (
                    <div className="mt-1 flex items-center gap-1 opacity-70 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-150">
                      <button
                        type="button"
                        onClick={() => handleCopy(msg)}
                        aria-label="Copy message"
                        title="Copy"
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-medium text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-200/60 dark:hover:bg-zinc-800/70 transition-colors cursor-pointer"
                      >
                        {copiedId === msg.id ? (
                          <>
                            <Check size={11} className="text-emerald-500" />
                            <span className="text-emerald-500">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy size={11} />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuote(msg)}
                        aria-label="Re-mention message"
                        title="Re-mention in follow-up"
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-medium text-zinc-500 dark:text-zinc-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-zinc-200/60 dark:hover:bg-zinc-800/70 transition-colors cursor-pointer"
                      >
                        <Reply size={11} />
                        <span>Reply</span>
                      </button>
                    </div>
                  )}
                </div>
              ))}

              {showStarters && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => sendMessage(prompt)}
                      className="text-[11px] px-2.5 py-1.5 rounded-xl border border-indigo-500/25 bg-indigo-500/5 hover:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 font-medium transition-colors text-left cursor-pointer"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              )}

              {isLoading && (
                <div className="flex justify-start">
                  <div className="px-3.5 py-2.5 rounded-2xl rounded-bl-sm bg-zinc-100 dark:bg-zinc-900 border border-zinc-200/70 dark:border-zinc-800 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-bounce" />
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-bounce"
                      style={{ animationDelay: "0.15s" }}
                    />
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-bounce"
                      style={{ animationDelay: "0.3s" }}
                    />
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Re-mention Preview Bar */}
            {quotedMessage && (
              <div className="px-3.5 py-2 border-t border-zinc-200/70 dark:border-zinc-800/80 bg-indigo-500/5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Reply size={12} className="text-indigo-500 shrink-0" />
                  <span className="text-[11px] text-zinc-600 dark:text-zinc-300 truncate">
                    {quotedMessage.content.replace(/\s+/g, " ")}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setQuotedMessage(null)}
                  aria-label="Cancel reply"
                  className="p-0.5 rounded text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer shrink-0"
                >
                  <X size={13} />
                </button>
              </div>
            )}

            {/* Input */}
            <form
              onSubmit={handleSubmit}
              className="p-3 border-t border-zinc-200/70 dark:border-zinc-800/80 flex items-center gap-2 bg-zinc-50/50 dark:bg-zinc-900/40"
            >
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                maxLength={500}
                placeholder="Ask about Goutham..."
                aria-label="Ask Goutham AI a question"
                className="flex-1 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl px-3 py-2 text-base sm:text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:border-indigo-500/60"
              />
              <button
                type="submit"
                disabled={isLoading || !input.trim()}
                aria-label="Send message"
                className="p-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <Send size={15} />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Launcher Button */}
      <button
        type="button"
        onClick={() => {
          setIsOpen((prev) => !prev);
          if (!isOpen) requestAnimationFrame(() => inputRef.current?.focus());
        }}
        aria-label={isOpen ? "Close Goutham's Twin" : "Open Goutham's Twin"}
        className={`group items-center gap-2 px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-full border border-indigo-500/30 bg-white/90 dark:bg-zinc-900/90 hover:border-indigo-500/60 text-zinc-900 dark:text-zinc-100 shadow-lg shadow-indigo-500/10 backdrop-blur-xl transition-all duration-300 hover:-translate-y-0.5 cursor-pointer focus-ring ${
          isOpen ? "hidden sm:flex" : "flex"
        }`}
      >
        {isOpen ? (
          <X size={17} className="text-indigo-500 dark:text-indigo-400" />
        ) : (
          <MessageSquare size={17} className="text-indigo-500 dark:text-indigo-400" />
        )}
        <span className="text-xs font-semibold tracking-wide">
          {isOpen ? "Close" : "Ask AI"}
        </span>
      </button>
    </div>
  );
}
