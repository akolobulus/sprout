import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Loader2,
  Mic,
  Send,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { WorkspaceSection } from '../types/sprout';

export interface VoiceAgentExecutionResult {
  transcript: string;
  reply: string;
  actionsSummary: string[];
}

interface AgentFeedItem {
  id: string;
  transcript: string;
  reply: string;
  actionsSummary: string[];
}

interface VoiceAgentWidgetProps {
  activeSection: WorkspaceSection;
  businessName?: string | null;
  onSendVoiceAudio: (
    base64: string,
    mimeType: string,
    speakReply: boolean
  ) => Promise<VoiceAgentExecutionResult>;
  onSendTextCommand: (
    text: string,
    speakReply: boolean
  ) => Promise<VoiceAgentExecutionResult>;
}

const SECTION_LABEL_BY_ID: Record<WorkspaceSection, string> = {
  overview: 'Today & Tasks',
  assessment: 'Check-in & Roadmap',
  compliance: 'Compliance Guide',
  ledger: 'Bookkeeping & Ledger',
  chat: 'AI Copilot',
  docs: 'Docs & Templates',
  readiness: 'Readiness Pack',
  experts: 'Vetted Experts',
  profile: 'Profile & Settings',
};

const QUICK_COMMANDS = [
  'Open Bookkeeping & Ledger',
  'Add a task to file today’s POS receipts',
  'Turn on dark mode',
];

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      if (!base64) {
        reject(new Error('Could not read recorded audio.'));
        return;
      }
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Failed to encode audio recording.'));
    reader.readAsDataURL(blob);
  });
}

export function VoiceAgentWidget({
  activeSection,
  businessName,
  onSendVoiceAudio,
  onSendTextCommand,
}: VoiceAgentWidgetProps) {
  const [open, setOpen] = useState(false);
  const [speakReplies, setSpeakReplies] = useState(true);
  const [recording, setRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [busy, setBusy] = useState(false);
  const [commandInput, setCommandInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [feed, setFeed] = useState<AgentFeedItem[]>([]);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const feedEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!recording) {
      setElapsedSec(0);
      return;
    }
    const timer = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [recording]);

  useEffect(() => {
    if (open) {
      feedEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [feed, open]);

  useEffect(() => {
    return () => {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const stopTracks = () => {
    mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
    mediaStreamRef.current = null;
  };

  const startRecording = async () => {
    if (busy || recording) return;
    setErrorMsg(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
      setErrorMsg('Voice recording is not supported in this browser. Type a command below instead.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const preferredTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg',
      ];
      const mimeType = preferredTypes.find((type) => MediaRecorder.isTypeSupported(type)) ?? '';
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);

      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        stopTracks();
        const rawType = recorder.mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: rawType });
        chunksRef.current = [];

        if (blob.size < 256) {
          setErrorMsg('Recording was too short. Hold or speak clearly, then tap stop.');
          return;
        }

        setBusy(true);
        try {
          const base64 = await blobToBase64(blob);
          const result = await onSendVoiceAudio(base64, rawType, speakReplies);
          setFeed((prev) => [
            ...prev.slice(-7),
            {
              id: `va-${Date.now()}`,
              transcript: result.transcript,
              reply: result.reply,
              actionsSummary: result.actionsSummary,
            },
          ]);
        } catch (err) {
          setErrorMsg(err instanceof Error ? err.message : 'Voice agent could not run that command.');
        } finally {
          setBusy(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      stopTracks();
      setErrorMsg('Microphone permission is blocked or unavailable. Type a command below instead.');
    }
  };

  const stopRecording = () => {
    if (!recording || !mediaRecorderRef.current) return;
    setRecording(false);
    if (mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  const submitText = async (rawText: string) => {
    const clean = rawText.trim();
    if (!clean || busy) return;
    setErrorMsg(null);
    setBusy(true);
    try {
      const result = await onSendTextCommand(clean, speakReplies);
      setCommandInput('');
      setFeed((prev) => [
        ...prev.slice(-7),
        {
          id: `va-${Date.now()}`,
          transcript: result.transcript,
          reply: result.reply,
          actionsSummary: result.actionsSummary,
        },
      ]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not run command.');
    } finally {
      setBusy(false);
    }
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submitText(commandInput);
  };

  return (
    <>
      {open && (
        <section
          role="dialog"
          aria-label="Sprout Voice Agent"
          className="fixed bottom-20 right-4 sm:right-5 z-40 w-[calc(100vw-2rem)] max-w-[376px] rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] shadow-2xl overflow-hidden flex flex-col"
        >
          {/* Header */}
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 bg-[#FAFAFB] dark:bg-[#0B0F19]">
            <div className="min-w-0">
              <p className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                Sprout Voice Agent
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {businessName ? `${businessName} · ` : ''}
                {SECTION_LABEL_BY_ID[activeSection]}
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setSpeakReplies((prev) => !prev)}
                aria-label={speakReplies ? 'Mute voice replies' : 'Enable voice replies'}
                title={speakReplies ? 'Voice replies on' : 'Voice replies muted'}
                className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                {speakReplies ? (
                  <Volume2 className="w-4 h-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                ) : (
                  <VolumeX className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (recording) stopRecording();
                  setOpen(false);
                }}
                aria-label="Close Voice Agent"
                className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Voice Push-to-Talk Bar */}
          <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={() => (recording ? stopRecording() : void startRecording())}
              aria-label={recording ? 'Stop recording and run command' : 'Start voice command'}
              className={`min-h-[44px] flex-1 inline-flex items-center justify-center gap-2 rounded-xl text-xs font-semibold px-4 py-2.5 transition-colors disabled:opacity-60 ${
                recording
                  ? 'bg-red-600 hover:bg-red-700 text-white'
                  : 'bg-blue-600 hover:bg-blue-700 text-white'
              }`}
            >
              {busy ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  Running action...
                </>
              ) : recording ? (
                <>
                  <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                  Listening ({elapsedSec}s) · Tap to send
                </>
              ) : (
                <>
                  <Mic className="w-4 h-4" aria-hidden="true" />
                  Tap to speak a command
                </>
              )}
            </button>
          </div>

          {/* Activity Feed / Quick Starters */}
          <div className="px-4 py-3 space-y-3 max-h-[220px] overflow-y-auto">
            {errorMsg && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/40 px-3 py-2 text-xs text-red-700 dark:text-red-300"
              >
                {errorMsg}
              </div>
            )}

            {feed.length === 0 ? (
              <div className="space-y-2">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Navigate screens, add tasks, log Naira entries, reorder your roadmap, or draft docs.
                </p>
                <div className="flex flex-col gap-1.5">
                  {QUICK_COMMANDS.map((cmd) => (
                    <button
                      key={cmd}
                      type="button"
                      disabled={busy || recording}
                      onClick={() => void submitText(cmd)}
                      className="text-left rounded-lg border border-slate-200 dark:border-slate-700 hover:border-blue-400 dark:hover:border-blue-500 bg-[#FAFAFB] dark:bg-[#0B0F19] px-3 py-2 text-xs text-slate-700 dark:text-slate-200 transition-colors disabled:opacity-50"
                    >
                      “{cmd}”
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {feed.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-slate-100 dark:border-slate-800 bg-[#FAFAFB] dark:bg-[#0B0F19] p-3 space-y-1.5"
                  >
                    <p className="text-xs font-medium text-slate-900 dark:text-slate-100">
                      “{item.transcript}”
                    </p>
                    {item.actionsSummary.length > 0 && (
                      <ul className="space-y-1">
                        {item.actionsSummary.map((act, idx) => (
                          <li
                            key={`${item.id}-act-${idx}`}
                            className="flex items-start gap-1.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                            <span>{act}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                    {item.reply && (
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {item.reply}
                      </p>
                    )}
                  </div>
                ))}
                <div ref={feedEndRef} />
              </div>
            )}
          </div>

          {/* Type Command Fallback */}
          <form
            onSubmit={handleFormSubmit}
            className="px-3 py-2.5 border-t border-slate-200 dark:border-slate-800 bg-[#FAFAFB] dark:bg-[#0B0F19] flex items-center gap-2"
          >
            <label htmlFor="voice-agent-text-input" className="sr-only">
              Type a voice agent command
            </label>
            <input
              id="voice-agent-text-input"
              type="text"
              value={commandInput}
              onChange={(e) => setCommandInput(e.target.value)}
              disabled={busy || recording}
              placeholder="Or type any task or screen..."
              className="flex-1 min-w-0 min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={busy || recording || !commandInput.trim()}
              aria-label="Run command"
              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-slate-100 transition-colors disabled:opacity-40"
            >
              <Send className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </form>
        </section>
      )}

      {/* Floating Bottom-Right Trigger */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={open ? 'Close Sprout Voice Agent' : 'Open Sprout Voice Agent'}
        className={`fixed bottom-5 right-5 z-40 min-h-[48px] inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold shadow-lg transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 ${
          recording
            ? 'bg-red-600 hover:bg-red-700 text-white'
            : open
              ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
              : 'bg-blue-600 hover:bg-blue-700 text-white'
        }`}
      >
        <Mic className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{recording ? 'Listening...' : 'Voice Agent'}</span>
      </button>
    </>
  );
}
