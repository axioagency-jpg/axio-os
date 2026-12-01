"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, Send, Sparkles, Square, Target, History, PenSquare, Trash2, ArrowLeft, Volume2, VolumeX, AudioLines } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { streamPost, postJSON, getJSON, type StreamMsg } from "@/lib/client";
import { cn, relativeTime } from "@/lib/utils";

interface Msg {
  id: string;
  role: "user" | "brain";
  content: string;
  streaming?: boolean;
  activity?: string[];
}

interface SessionMeta {
  id: string;
  title: string;
  updatedAt: number;
  count: number;
  preview: string;
}

let _id = 0;
const nid = () => `m${++_id}`;

export function BrainConsole({ onMissions }: { onMissions?: () => void }) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [planning, setPlanning] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [sessions, setSessions] = useState<SessionMeta[]>([]);
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const recogRef = useRef<{ stop: () => void } | null>(null);

  // ── Voice output (TTS) + hands-free "Jarvis" mode ──
  const [voiceOut, setVoiceOut] = useState(false);
  const [handsFree, setHandsFree] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const voiceOutRef = useRef(false);
  const handsFreeRef = useRef(false);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const silenceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wantListenRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const load = () => {
      voicesRef.current = window.speechSynthesis.getVoices();
    };
    load();
    window.speechSynthesis.onvoiceschanged = load;
    return () => {
      window.speechSynthesis.cancel();
    };
  }, []);

  function pickVoice(): SpeechSynthesisVoice | null {
    const vs = voicesRef.current;
    return (
      vs.find((v) => /google us english/i.test(v.name)) ||
      vs.find((v) => /samantha|aria|jenny|natural/i.test(v.name)) ||
      vs.find((v) => v.lang === "en-US") ||
      vs.find((v) => v.lang.startsWith("en")) ||
      vs[0] ||
      null
    );
  }

  function cleanForSpeech(t: string): string {
    return t
      .replace(/```[\s\S]*?```/g, " ")
      .replace(/!\[.*?\]\(.*?\)/g, "")
      .replace(/\[(.*?)\]\(.*?\)/g, "$1")
      .replace(/https?:\/\/\S+/g, "the link")
      .replace(/<<<[^>]*>>>/g, "")
      .replace(/[*_`#>]/g, "")
      .replace(/^\s*[-•]\s*/gm, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function speak(text: string, onDone?: () => void) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      onDone?.();
      return;
    }
    const clean = cleanForSpeech(text);
    if (!clean) {
      onDone?.();
      return;
    }
    const synth = window.speechSynthesis;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(clean.slice(0, 4000));
    const v = pickVoice();
    if (v) u.voice = v;
    u.rate = 1.05;
    u.pitch = 1.0;
    let keepAlive: ReturnType<typeof setInterval> | null = null;
    u.onstart = () => {
      setSpeaking(true);
      // Chrome stops speaking after ~15s; pause+resume keeps it alive.
      keepAlive = setInterval(() => {
        try {
          synth.pause();
          synth.resume();
        } catch {
          /* ignore */
        }
      }, 9000);
    };
    const finish = () => {
      setSpeaking(false);
      if (keepAlive) clearInterval(keepAlive);
      onDone?.();
    };
    u.onend = finish;
    u.onerror = finish;
    // Chrome bug: cancel() immediately followed by speak() can no-op. Give it a tick.
    setTimeout(() => {
      try {
        synth.resume();
        synth.speak(u);
      } catch {
        finish();
      }
    }, 90);
  }

  function stopSpeaking() {
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    setSpeaking(false);
  }

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  async function loadSessions() {
    try {
      const d = await getJSON<{ sessions: SessionMeta[] }>("/api/sessions?agentId=brain");
      setSessions(d.sessions);
    } catch {
      /* ignore */
    }
  }

  function newChat() {
    abortRef.current?.abort();
    setMessages([]);
    setSessionId(null);
    setInput("");
    setBusy(false);
    setHistoryOpen(false);
  }

  async function openSession(id: string) {
    try {
      const d = await getJSON<{ session: { id: string; messages: { role: string; content: string }[] } }>(
        `/api/sessions?id=${id}`,
      );
      setMessages(
        d.session.messages.map((m) => ({
          id: nid(),
          role: m.role === "user" ? "user" : "brain",
          content: m.content,
        })),
      );
      setSessionId(d.session.id);
      setHistoryOpen(false);
    } catch {
      /* ignore */
    }
  }

  async function removeSession(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    setSessions((s) => s.filter((x) => x.id !== id));
    await fetch(`/api/sessions?id=${id}`, { method: "DELETE" }).catch(() => {});
    if (id === sessionId) newChat();
  }

  async function send(text: string) {
    const q = text.trim();
    if (!q || busy) return;
    setInput("");
    const userMsg: Msg = { id: nid(), role: "user", content: q };
    const brainMsg: Msg = { id: nid(), role: "brain", content: "", streaming: true, activity: [] };
    setMessages((m) => [...m, userMsg, brainMsg]);
    setBusy(true);
    let full = "";

    const ac = new AbortController();
    abortRef.current = ac;
    try {
      await streamPost(
        "/api/brain",
        { message: q, sessionId },
        (msg: StreamMsg) => {
          if (msg.type === "session" && typeof msg.sessionId === "string") {
            setSessionId(msg.sessionId);
            return;
          }
          if (msg.type === "text") full += msg.text || "";
          setMessages((cur) =>
            cur.map((m) => {
              if (m.id !== brainMsg.id) return m;
              if (msg.type === "text") return { ...m, content: m.content + (msg.text || "") };
              if (msg.type === "tool")
                return { ...m, activity: [...(m.activity || []), msg.text || ""].slice(-6) };
              if (msg.type === "error")
                return { ...m, content: m.content + `\n\n${msg.text}`, streaming: false };
              if (msg.type === "end") return { ...m, streaming: false };
              return m;
            }),
          );
        },
        ac.signal,
      );
    } catch (e) {
      setMessages((cur) =>
        cur.map((m) =>
          m.id === brainMsg.id
            ? { ...m, content: m.content || `Could not reach the Brain. ${(e as Error).message}`, streaming: false }
            : m,
        ),
      );
    } finally {
      setMessages((cur) => cur.map((m) => (m.id === brainMsg.id ? { ...m, streaming: false } : m)));
      setBusy(false);
      abortRef.current = null;
      const reply = full.trim();
      if (voiceOutRef.current && reply) {
        speak(reply, () => {
          if (handsFreeRef.current) startListening();
        });
      } else if (handsFreeRef.current) {
        startListening();
      }
    }
  }

  async function planMissions(text: string) {
    const q = text.trim();
    if (!q || busy) return;
    setInput("");
    setPlanning(true);
    setBusy(true);
    setMessages((m) => [
      ...m,
      { id: nid(), role: "user", content: q },
      { id: nid(), role: "brain", content: "Decomposing this goal into missions.", streaming: true, activity: [] },
    ]);
    try {
      const res = await postJSON<{ reply: string; missions: { title: string }[] }>("/api/brain/plan", { goal: q });
      setMessages((cur) => {
        const copy = [...cur];
        const last = copy[copy.length - 1];
        last.content =
          res.reply +
          `\n\nCreated ${res.missions.length} missions:\n` +
          res.missions.map((m, i) => `  ${i + 1}. ${m.title}`).join("\n");
        last.streaming = false;
        return copy;
      });
      onMissions?.();
    } catch (e) {
      setMessages((cur) => {
        const copy = [...cur];
        copy[copy.length - 1].content = `Could not plan missions. ${(e as Error).message}`;
        copy[copy.length - 1].streaming = false;
        return copy;
      });
    } finally {
      setPlanning(false);
      setBusy(false);
    }
  }

  function stop() {
    abortRef.current?.abort();
    setBusy(false);
  }

  function stopListening() {
    wantListenRef.current = false;
    if (silenceTimer.current) {
      clearTimeout(silenceTimer.current);
      silenceTimer.current = null;
    }
    try {
      recogRef.current?.stop();
    } catch {
      /* ignore */
    }
    setListening(false);
  }

  function startListening() {
    const w = window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionLike; SpeechRecognition?: new () => SpeechRecognitionLike };
    const SR = w.webkitSpeechRecognition || w.SpeechRecognition;
    if (!SR) {
      alert("Voice needs Chrome or Edge (the free Web Speech API).");
      return;
    }
    stopSpeaking(); // never transcribe our own voice
    wantListenRef.current = true;
    try {
      recogRef.current?.stop();
    } catch {
      /* ignore */
    }
    const r = new SR();
    r.continuous = true;
    r.interimResults = true;
    r.lang = "en-US";
    let finalText = input ? input + " " : "";
    r.onresult = (e: SpeechResultEvent) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) finalText += t + " ";
        else interim += t;
      }
      setInput((finalText + interim).trimStart());
      // Hands-free: after a ~1.5s pause, treat the utterance as done and send it.
      if (handsFreeRef.current) {
        if (silenceTimer.current) clearTimeout(silenceTimer.current);
        silenceTimer.current = setTimeout(() => {
          const toSend = (finalText + interim).trim();
          wantListenRef.current = false; // done capturing this turn
          try {
            r.stop();
          } catch {
            /* ignore */
          }
          setListening(false);
          if (toSend) send(toSend);
        }, 1500);
      }
    };
    r.onerror = (ev: { error?: string }) => {
      const err = ev?.error;
      if (err === "not-allowed" || err === "service-not-allowed") {
        wantListenRef.current = false;
        setListening(false);
        alert("Microphone is blocked. Click the mic/camera icon in Chrome's address bar, choose Allow, and try again.");
      }
      // "no-speech" / "aborted" / "network": let onend restart it
    };
    r.onend = () => {
      // Chrome ends recognition after a short silence even with continuous=true.
      // Restart it so it keeps listening until you explicitly stop.
      if (wantListenRef.current) {
        try {
          r.start();
        } catch {
          setTimeout(() => {
            if (wantListenRef.current) startListening();
          }, 250);
        }
      } else {
        setListening(false);
      }
    };
    try {
      r.start();
      recogRef.current = r;
      setListening(true);
    } catch {
      /* ignore */
    }
  }

  function toggleVoice() {
    if (listening) stopListening();
    else startListening();
  }

  function toggleVoiceOut() {
    const on = !voiceOut;
    voiceOutRef.current = on;
    setVoiceOut(on);
    if (on) speak("Spoken replies are on."); // user gesture: unlocks + confirms audio
    else stopSpeaking();
  }

  function toggleJarvis() {
    const on = !handsFree;
    handsFreeRef.current = on;
    setHandsFree(on);
    if (on) {
      voiceOutRef.current = true;
      setVoiceOut(true);
      // user gesture: speak a greeting (unlocks browser audio + confirms TTS), then listen
      speak("Voice mode on. I'm listening.", () => startListening());
    } else {
      stopListening();
      stopSpeaking();
    }
  }

  const empty = messages.length === 0;
  const active = busy || listening;

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      {/* Session toolbar */}
      <div className="flex items-center justify-between border-b border-[var(--glass-border)] px-4 py-2">
        <div className="min-w-0 flex items-center gap-2 text-[12px] text-ink-faint">
          <span className="status-dot" style={{ background: "var(--color-emerald-glow)" }} />
          <span className="truncate">{sessionId ? "Continuing session" : "New conversation"}</span>
        </div>
        <div className="flex items-center gap-1">
          <ToolbarBtn label="New chat" onClick={newChat} icon={<PenSquare size={15} />} />
          <ToolbarBtn
            label="History"
            onClick={() => {
              loadSessions();
              setHistoryOpen(true);
            }}
            icon={<History size={15} />}
          />
        </div>
      </div>

      {/* Transcript / hero */}
      <div ref={scrollRef} className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-5 py-5">
        {empty ? (
          <div className="flex h-full flex-col items-center justify-center gap-6 py-8">
            <Orb active={active} />
            <div className="text-center">
              <h2 className="text-xl font-semibold tracking-tight text-ink">Talk to the Brain</h2>
              <p className="mx-auto mt-1.5 max-w-sm text-[13px] leading-relaxed text-ink-soft">
                Your CEO. Give it a goal and it breaks the work into missions, then commands the team.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              {[
                "Get AXIO to $10k MRR",
                "Find 25 med spa leads in Miami",
                "Build a landing page for my SaaS",
                "Research my top 3 competitors",
              ].map((s) => (
                <button
                  key={s}
                  onClick={() => setInput(s)}
                  className="rounded-full border border-[var(--glass-border)] bg-white/[0.02] px-3.5 py-1.5 text-[12px] text-ink-soft transition-colors hover:border-[var(--glass-border-bright)] hover:text-ink"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="mx-auto flex max-w-2xl flex-col gap-4">
            <AnimatePresence initial={false}>
              {messages.map((m) => (
                <motion.div
                  key={m.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}
                >
                  <div
                    className={cn(
                      "max-w-[85%] rounded-2xl px-4 py-2.5 text-[13.5px] leading-relaxed",
                      m.role === "user"
                        ? "bg-axio-600/25 text-ink ring-1 ring-axio-500/30"
                        : "border border-[var(--glass-border)] bg-white/[0.03] text-ink-soft",
                    )}
                  >
                    {m.role === "brain" && (
                      <div className="label-mono mb-1 flex items-center gap-1.5 !text-axio-300">
                        <Sparkles size={11} /> AXIO Brain
                      </div>
                    )}
                    <div className="whitespace-pre-wrap">{m.content}</div>
                    {m.activity && m.activity.length > 0 && (
                      <div className="mt-2 space-y-0.5 border-t border-white/5 pt-2 font-mono text-[10.5px] text-ink-faint">
                        {m.activity.map((a, i) => (
                          <div key={i} className="truncate">{a}</div>
                        ))}
                      </div>
                    )}
                    {m.streaming && (
                      <span className="ml-0.5 inline-block h-3.5 w-1.5 translate-y-0.5 animate-pulse rounded-sm bg-axio-400" />
                    )}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Composer */}
      <div className="border-t border-[var(--glass-border)] p-4">
        <div className="flex items-end gap-2 rounded-2xl border border-[var(--glass-border)] bg-white/[0.03] p-2 pl-4 transition-colors focus-within:border-[var(--glass-border-bright)]">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send(input);
              }
            }}
            rows={1}
            aria-label="Message the Brain"
            placeholder={listening ? "Listening. Speak as long as you need." : "Command the Brain"}
            className="max-h-40 min-h-[2.2rem] flex-1 resize-none bg-transparent py-1.5 text-[14px] text-ink outline-none placeholder:text-ink-faint"
          />
          <button
            onClick={toggleVoiceOut}
            title={voiceOut ? "Spoken replies: ON (click to mute)" : "Spoken replies: OFF (click to have the Brain talk back)"}
            aria-label="Toggle spoken replies"
            className={cn(
              "grid h-9 w-9 place-items-center rounded-xl transition-colors",
              voiceOut ? "bg-axio-500/20 text-axio-300 ring-1 ring-axio-400/40" : "text-ink-faint hover:bg-white/5 hover:text-ink-soft",
            )}
          >
            {speaking ? (
              <span className="flex h-4 items-end gap-[2px]">
                {[0, 1, 2].map((i) => (
                  <span key={i} className="eq-bar h-4" style={{ animationDelay: `${i * 0.1}s` }} />
                ))}
              </span>
            ) : voiceOut ? (
              <Volume2 size={17} />
            ) : (
              <VolumeX size={17} />
            )}
          </button>
          <button
            onClick={toggleJarvis}
            title={handsFree ? "Hands-free voice mode: ON (click to stop)" : "Hands-free voice mode — talk, it replies out loud, repeat"}
            aria-label="Toggle hands-free voice mode"
            className={cn(
              "grid h-9 w-9 place-items-center rounded-xl transition-colors",
              handsFree
                ? "bg-emerald-glow/20 text-emerald-glow ring-1 ring-emerald-glow/40"
                : "text-ink-faint hover:bg-white/5 hover:text-ink-soft",
            )}
          >
            <AudioLines size={17} className={handsFree ? "animate-pulse" : ""} />
          </button>
          <button
            onClick={toggleVoice}
            title="Voice input"
            aria-label="Voice input"
            className={cn(
              "grid h-9 w-9 place-items-center rounded-xl transition-colors",
              listening
                ? "bg-rose-glow/20 text-rose-glow ring-1 ring-rose-glow/40"
                : "text-ink-faint hover:bg-white/5 hover:text-ink-soft",
            )}
          >
            {listening ? (
              <span className="flex h-4 items-end gap-[2px]">
                {[0, 1, 2, 3].map((i) => (
                  <span key={i} className="eq-bar h-4" style={{ animationDelay: `${i * 0.12}s` }} />
                ))}
              </span>
            ) : (
              <Mic size={17} />
            )}
          </button>
          <button
            onClick={() => planMissions(input)}
            disabled={busy || !input.trim()}
            title="Turn this goal into missions"
            aria-label="Plan missions from this goal"
            className="grid h-9 w-9 place-items-center rounded-xl text-amber-glow transition-colors hover:bg-amber-glow/10 disabled:opacity-30"
          >
            <Target size={17} />
          </button>
          {busy ? (
            <button onClick={stop} className="flex h-9 items-center gap-1.5 rounded-xl bg-white/10 px-4 text-[13px] font-medium text-ink transition-colors hover:bg-white/15">
              <Square size={13} /> Stop
            </button>
          ) : (
            <button
              onClick={() => send(input)}
              disabled={!input.trim()}
              className="flex h-9 items-center gap-1.5 rounded-xl bg-gradient-to-br from-axio-500 to-axio-700 px-4 text-[13px] font-semibold text-white shadow-[0_0_24px_-6px_rgba(139,92,246,0.8)] transition hover:brightness-110 disabled:opacity-40 disabled:shadow-none"
            >
              <Send size={14} /> Send
            </button>
          )}
        </div>
        <div className="label-mono mt-1.5 px-1 text-center !text-[9px]">
          {speaking
            ? "🔊 brain is speaking"
            : listening
              ? handsFree
                ? "🎙 listening · hands-free mode — just talk"
                : "🎙 listening · speak as long as you need"
              : planning
                ? "planning missions"
                : busy
                  ? "brain is thinking"
                  : handsFree
                    ? "hands-free mode on · waiting"
                    : "enter to send · 🔊 speaker = spoken replies · 〰 = hands-free voice"}
        </div>
      </div>

      {/* Session history overlay */}
      <AnimatePresence>
        {historyOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="absolute inset-0 z-20 flex flex-col bg-[var(--color-surface)]/92 backdrop-blur-xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--glass-border)] px-4 py-3">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setHistoryOpen(false)}
                  className="grid h-8 w-8 place-items-center rounded-lg text-ink-faint transition-colors hover:bg-white/5 hover:text-ink"
                  aria-label="Back"
                >
                  <ArrowLeft size={16} />
                </button>
                <div className="text-[14px] font-semibold text-ink">Session history</div>
              </div>
              <button
                onClick={newChat}
                className="flex items-center gap-1.5 rounded-lg border border-[var(--glass-border)] px-2.5 py-1.5 text-[12px] text-ink-soft transition-colors hover:border-[var(--glass-border-bright)] hover:text-ink"
              >
                <PenSquare size={13} /> New
              </button>
            </div>
            <div className="no-scrollbar flex-1 overflow-y-auto p-3">
              {sessions.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-ink-faint">
                  <History size={22} />
                  <div className="text-[13px]">No past conversations yet</div>
                  <div className="text-[11.5px] text-ink-faint/70">Your sessions with the Brain are saved here.</div>
                </div>
              ) : (
                <div className="flex flex-col gap-1.5">
                  {sessions.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => openSession(s.id)}
                      className={cn(
                        "group flex items-start gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors",
                        s.id === sessionId
                          ? "border-axio-500/40 bg-axio-500/10"
                          : "border-[var(--glass-border)] bg-white/[0.02] hover:border-[var(--glass-border-bright)]",
                      )}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[13px] font-medium text-ink">{s.title}</div>
                        <div className="truncate text-[11.5px] text-ink-faint">{s.preview}</div>
                        <div className="label-mono mt-1 !text-[8.5px]">
                          {relativeTime(s.updatedAt)} · {s.count} messages
                        </div>
                      </div>
                      <span
                        onClick={(e) => removeSession(s.id, e)}
                        className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-ink-faint opacity-0 transition group-hover:opacity-100 hover:bg-rose-glow/10 hover:text-rose-glow"
                        aria-label="Delete session"
                      >
                        <Trash2 size={13} />
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ToolbarBtn({ label, onClick, icon }: { label: string; onClick: () => void; icon: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      title={label}
      aria-label={label}
      className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] text-ink-faint transition-colors hover:bg-white/5 hover:text-ink"
    >
      {icon}
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}

/**
 * A calm, still presence. The sphere does not drift, breathe, or spin.
 * Subtle voice/activity bars appear only while the Brain is working.
 */
function Orb({ active }: { active: boolean }) {
  return (
    <div className="relative grid h-36 w-36 place-items-center">
      <div
        className="absolute inset-0 rounded-full opacity-55 blur-2xl"
        style={{ background: "radial-gradient(circle, rgba(139,92,246,0.6), transparent 65%)" }}
      />
      <div
        className="absolute h-28 w-28 rounded-full"
        style={{
          background: "radial-gradient(circle at 35% 30%, #e9d5ff, #8b5cf6 46%, #5b21b6 82%)",
          boxShadow: "0 0 56px -8px rgba(139,92,246,0.85), inset 0 0 38px rgba(255,255,255,0.22)",
        }}
      />
      <div className="absolute h-36 w-36 rounded-full border border-axio-500/15" />
      {active && (
        <div className="absolute bottom-3 flex h-5 items-end gap-[3px]">
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} className="eq-bar" style={{ height: "100%", animationDelay: `${i * 0.12}s` }} />
          ))}
        </div>
      )}
    </div>
  );
}

// ── minimal Web Speech typings (avoid `any`) ──
interface SpeechResultEvent {
  resultIndex: number;
  results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
}
interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: (e: SpeechResultEvent) => void;
  onend: () => void;
  onerror: (e: { error?: string }) => void;
  start: () => void;
  stop: () => void;
  abort?: () => void;
}
