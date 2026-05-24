import React, { useState, useRef, useCallback } from 'react';
import { Loader2, Zap, Terminal, Database, Play, ChevronDown, ChevronUp, X, Upload, Sparkles, CheckCircle, Copy, Check, RotateCcw, Link, Mic, ImageIcon, Key, Eye, EyeOff } from 'lucide-react';
import type { CompilationRequest, CompilationResponse } from './types';

// ─────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────
interface Beat {
  number: number;
  type: string;
  duration: number;
  anchorType: string;
  isChain: boolean;
  stateLedger: string;
  blockA: string;
  blockB: string;
}

interface CompilerStatus {
  characterLock: string;
  handLock: string;
  masterEnv: string;
  staticProp: string;
}

interface ParsedOutput {
  status: CompilerStatus | null;
  beats: Beat[];
  rawText: string;
}

// ─────────────────────────────────────────────
// Parser
// ─────────────────────────────────────────────
function parseOutput(raw: string): ParsedOutput {
  const charMatch = raw.match(/\*\*CHARACTER LOCK:\*\*\s*([^\n*]+)/i);
  const handMatch = raw.match(/\*\*HAND LOCK:\*\*\s*([^\n*]+)/i);
  const envMatch  = raw.match(/\*\*MASTER ENV:\*\*\s*([^\n*]+)/i);
  const propMatch = raw.match(/\*\*STATIC PROP:\*\*\s*([^\n*]+)/i);

  const status: CompilerStatus | null = (charMatch || handMatch || envMatch || propMatch) ? {
    characterLock: charMatch?.[1]?.trim() || '—',
    handLock:      handMatch?.[1]?.trim()  || '—',
    masterEnv:     envMatch?.[1]?.trim()   || '—',
    staticProp:    propMatch?.[1]?.trim()  || '—',
  } : null;

  const beats: Beat[] = [];
  const beatHeaderRegex = /###\s*BEAT\s*(\d+):\s*([^\(\n]+?)\s*\((\d+)\s*seconds?\)/gi;
  const positions: { index: number; number: number; type: string; duration: number }[] = [];
  let m: RegExpExecArray | null;

  while ((m = beatHeaderRegex.exec(raw)) !== null) {
    positions.push({ index: m.index, number: parseInt(m[1]), type: m[2].trim(), duration: parseInt(m[3]) });
  }

  for (let i = 0; i < positions.length; i++) {
    const start   = positions[i].index;
    const end     = i + 1 < positions.length ? positions[i + 1].index : raw.length;
    const section = raw.slice(start, end);

    const anchorMatch = section.match(/\*\*Anchor Type:\*\*\s*([^\n]+)/i);
    const ledgerMatch = section.match(/\*\*State Ledger:\*\*\s*([^\n]+)/i);
    const blockAMatch = section.match(/\*\*BLOCK A[^:]*:\*\*\s*\n([\s\S]*?)(?=\n\s*\n?\s*\*\*BLOCK B|\*\*BLOCK B)/i);
    const blockBMatch = section.match(/\*\*BLOCK B[^:]*:\*\*\s*\n([\s\S]*?)(?=\n---|\n>\s*[⚠️🎲🎙️*]|\s*$)/i);

    const anchorTypeStr = anchorMatch?.[1]?.trim() || '';

    beats.push({
      number:      positions[i].number,
      type:        positions[i].type,
      duration:    positions[i].duration,
      anchorType:  anchorTypeStr,
      isChain:     anchorTypeStr.toUpperCase().includes('CHAIN'),
      stateLedger: ledgerMatch?.[1]?.trim() || '',
      blockA:      blockAMatch?.[1]?.trim() || '',
      blockB:      blockBMatch?.[1]?.trim() || '',
    });
  }

  return { status, beats, rawText: raw };
}

// ─────────────────────────────────────────────
// useCopy hook
// ─────────────────────────────────────────────
function useCopy() {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copy = useCallback(async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const el = document.createElement('textarea');
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  }, []);
  return { copiedId, copy };
}

// ─────────────────────────────────────────────
// CopyButton
// ─────────────────────────────────────────────
function CopyButton({ text, id, label = 'Copy', copiedId, onCopy, size = 'sm' }: {
  text: string; id: string; label?: string;
  copiedId: string | null; onCopy: (t: string, i: string) => void;
  size?: 'xs' | 'sm';
}) {
  const ok = copiedId === id;
  const base = size === 'xs'
    ? 'px-2 py-0.5 text-[9px] rounded gap-1'
    : 'px-2.5 py-1 text-[10px] rounded gap-1.5';
  return (
    <button
      onClick={(e) => { e.stopPropagation(); onCopy(text, id); }}
      className={`flex items-center font-semibold uppercase tracking-wider border transition-all duration-150 shrink-0 ${base} ${
        ok
          ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
          : 'bg-white/[0.04] text-white/40 border-white/[0.08] hover:bg-white/10 hover:text-white/80 hover:border-white/20'
      }`}
    >
      {ok ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
      {ok ? 'Copied!' : label}
    </button>
  );
}

// ─────────────────────────────────────────────
// TextBlock (copyable prompt block)
// ─────────────────────────────────────────────
function TextBlock({ label, color, text, copyId, copiedId, onCopy, chainNote }: {
  label: string; color: 'blue' | 'green';
  text: string; copyId: string;
  copiedId: string | null; onCopy: (t: string, i: string) => void;
  chainNote?: string;
}) {
  const dot   = color === 'blue' ? 'bg-[#3E63DD]' : 'bg-emerald-500';
  const title = color === 'blue' ? 'text-[#7B9FFF]/80' : 'text-emerald-400/80';
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className={`text-[10px] font-bold uppercase tracking-widest flex items-center gap-1.5 ${title}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
          {label}
        </span>
        <CopyButton text={text} id={copyId} label={color === 'blue' ? 'Copy A' : 'Copy B'} copiedId={copiedId} onCopy={onCopy} size="xs" />
      </div>
      <div
        onClick={() => onCopy(text, copyId)}
        className="relative group bg-black/40 border border-white/[0.04] rounded-lg p-3 cursor-pointer hover:border-white/10 hover:bg-black/60 transition-all duration-150"
        title="Click to copy"
      >
        <p className="text-[11.5px] text-white/65 leading-relaxed font-mono whitespace-pre-wrap break-words">
          {text || <span className="text-white/20 italic">—</span>}
        </p>
        <div className="absolute inset-0 rounded-lg opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity pointer-events-none">
          <span className="bg-black/70 text-white/50 text-[10px] px-2 py-0.5 rounded font-mono tracking-wider">click to copy</span>
        </div>
      </div>
      {chainNote && (
        <p className="text-[10px] text-purple-400/50 italic pl-1">{chainNote}</p>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// BeatCard
// ─────────────────────────────────────────────
const TYPE_COLORS: Record<string, string> = {
  HOOK:      'text-amber-400  bg-amber-400/10  border-amber-400/25',
  'DEMO-A':  'text-cyan-400   bg-cyan-400/10   border-cyan-400/25',
  'DEMO-B':  'text-sky-400    bg-sky-400/10    border-sky-400/25',
  DEMO:      'text-cyan-400   bg-cyan-400/10   border-cyan-400/25',
  BENEFIT:   'text-violet-400 bg-violet-400/10 border-violet-400/25',
  AUTHORITY: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/25',
  CTA:       'text-orange-400 bg-orange-400/10 border-orange-400/25',
};

function ChainWorkflowPanel({ prevBeat }: { prevBeat: number }) {
  const steps = [
    { step: 'A', label: 'Export last frame', desc: `In Flow, right-click Beat ${prevBeat} clip → export / screenshot the very last frame.` },
    { step: 'B', label: 'Upload as anchor',  desc: 'Upload that exported frame as the anchor image — replace the original ref photo.' },
    { step: 'C', label: 'Paste Block B only', desc: 'Paste Block B of this beat into Flow and generate. Skip Block A entirely — do NOT generate a new image.' },
  ];
  return (
    <div className="mx-4 mb-4 bg-purple-950/20 border border-purple-500/20 rounded-lg p-3 space-y-2">
      <p className="text-[9px] font-bold uppercase tracking-widest text-purple-400/70 flex items-center gap-1.5">
        <Link className="w-3 h-3" /> Chain Execution — Flow Workflow
      </p>
      <div className="space-y-1.5">
        {steps.map(s => (
          <div key={s.step} className="flex gap-2.5 items-start">
            <span className="w-4 h-4 rounded-full bg-purple-500/20 border border-purple-500/30 text-purple-400 text-[9px] font-bold flex items-center justify-center shrink-0 mt-0.5">{s.step}</span>
            <div>
              <span className="text-[10px] font-semibold text-purple-300/80">{s.label} — </span>
              <span className="text-[10px] text-white/40">{s.desc}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function BeatCard({ beat, copiedId, onCopy }: { beat: Beat; copiedId: string | null; onCopy: (t: string, i: string) => void }) {
  const typeKey   = Object.keys(TYPE_COLORS).find(k => beat.type.toUpperCase().includes(k)) || 'HOOK';
  const typeColor = TYPE_COLORS[typeKey];
  const copyAll   = beat.blockA && beat.blockB ? `${beat.blockA}\n\n${beat.blockB}` : beat.blockA || beat.blockB;

  return (
    <div className="bg-[#111214] border border-white/[0.06] rounded-xl overflow-hidden transition-all duration-200 hover:border-white/10 hover:shadow-lg hover:shadow-black/30">
      {/* Header */}
      <div className="flex items-center gap-2.5 px-4 py-2.5 bg-black/30 border-b border-white/[0.05]">
        <span className="text-[11px] font-mono text-white/25 shrink-0 w-12">BEAT {beat.number}</span>
        <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${typeColor}`}>
          {beat.type}
        </span>
        <span className="text-[9px] font-mono text-white/35 bg-white/[0.04] border border-white/[0.06] px-1.5 py-0.5 rounded">
          {beat.duration}s
        </span>
        {beat.isChain
          ? <span className="text-[9px] font-semibold uppercase tracking-wider text-purple-400 bg-purple-400/10 border border-purple-400/20 px-1.5 py-0.5 rounded-full flex items-center gap-1"><Link className="w-2.5 h-2.5" />CHAIN</span>
          : <span className="text-[9px] font-semibold uppercase tracking-wider text-blue-400/70 bg-blue-400/10 border border-blue-400/20 px-1.5 py-0.5 rounded-full flex items-center gap-1"><ImageIcon className="w-2.5 h-2.5" />STANDALONE</span>
        }
        <div className="flex-1" />
        <CopyButton text={copyAll} id={`beat-${beat.number}-all`} label="Copy Beat" copiedId={copiedId} onCopy={onCopy} size="xs" />
      </div>

      {/* State Ledger */}
      {beat.stateLedger && (
        <div className="px-4 py-1.5 border-b border-white/[0.04] bg-white/[0.01] flex items-center gap-2">
          <span className="text-[9px] font-mono text-white/25 uppercase tracking-widest shrink-0">Prop State →</span>
          <span className="text-[11px] text-white/45 italic truncate">{beat.stateLedger}</span>
        </div>
      )}

      {/* Blocks grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-0 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.04]">
        <div className="p-4">
          <TextBlock
            label="Block A — Image Anchor"
            color="blue"
            text={beat.blockA}
            copyId={`beat-${beat.number}-a`}
            copiedId={copiedId}
            onCopy={onCopy}
            chainNote={beat.isChain ? `⛓ Reference only — use last frame of Beat ${beat.number - 1} as anchor` : undefined}
          />
        </div>
        <div className="p-4">
          <TextBlock
            label="Block B — Motion Prompt"
            color="green"
            text={beat.blockB}
            copyId={`beat-${beat.number}-b`}
            copiedId={copiedId}
            onCopy={onCopy}
          />
        </div>
      </div>

      {/* Chain workflow guide */}
      {beat.isChain && <ChainWorkflowPanel prevBeat={beat.number - 1} />}
    </div>
  );
}

// ─────────────────────────────────────────────
// StatusCard
// ─────────────────────────────────────────────
function StatusCard({ status }: { status: CompilerStatus }) {
  const rows = [
    { label: 'Character Lock', value: status.characterLock },
    { label: 'Hand Lock',      value: status.handLock },
    { label: 'Master ENV',     value: status.masterEnv },
    { label: 'Static Prop',    value: status.staticProp },
  ];
  return (
    <div className="bg-[#0E1117] border border-[#3E63DD]/20 rounded-xl p-4 grid grid-cols-2 lg:grid-cols-4 gap-3">
      {rows.map(r => (
        <div key={r.label} className="space-y-0.5">
          <p className="text-[9px] font-mono text-white/30 uppercase tracking-widest">{r.label}</p>
          <p className="text-[11px] text-white/70 leading-snug">{r.value}</p>
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────
// Main App
// ─────────────────────────────────────────────
export default function App() {
  const [formData, setFormData] = useState<CompilationRequest>({
    characterInput: '', characterImage: '', masterEnv: '',
    staticProp: '', voiceProfile: '', script: ''
  });
  const [loading,       setLoading]       = useState(false);
  const [autoDetecting, setAutoDetecting] = useState(false);
  const [detectToast,   setDetectToast]   = useState<string | null>(null);
  const [result,        setResult]        = useState<string | null>(null);
  const [error,         setError]         = useState<string | null>(null);
  const [inputOpen,     setInputOpen]     = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { copiedId, copy } = useCopy();

  const [hasDefaultKey, setHasDefaultKey] = useState<boolean>(false);
  const [apiKey, setApiKey] = useState<string>(() => localStorage.getItem('gemini_api_key') || '');
  const [showApiKey, setShowApiKey] = useState(false);
  const [keyDropdownOpen, setKeyDropdownOpen] = useState(false);

  React.useEffect(() => {
    fetch('/api/status')
      .then(res => res.json())
      .then((data: { hasDefaultKey: boolean }) => {
        setHasDefaultKey(data.hasDefaultKey);
      })
      .catch(err => console.error("Error fetching status:", err));
  }, []);

  const parsed = result ? parseOutput(result) : null;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(p => ({ ...p, [name]: value }));
  };

  const handleImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { alert('Image must be under 5MB'); return; }
    const reader = new FileReader();
    reader.onload = ev => setFormData(p => ({ ...p, characterImage: ev.target?.result as string }));
    reader.readAsDataURL(file);
  };

  const removeImage = () => {
    setFormData(p => ({ ...p, characterImage: undefined }));
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleAutoDetect = async () => {
    if (!formData.script.trim()) { setError('Paste a script first.'); return; }
    if (!apiKey.trim() && !hasDefaultKey) {
      setError('Gemini API key is required. Please configure it in the Header Settings (key icon at top right).');
      return;
    }
    setAutoDetecting(true); setDetectToast(null); setError(null);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (apiKey.trim()) {
        headers['x-api-key'] = apiKey.trim();
      }

      const res  = await fetch('/api/detect', { 
        method: 'POST', 
        headers, 
        body: JSON.stringify({ script: formData.script, characterImage: formData.characterImage }) 
      });
      
      let data: any = {};
      try { data = await res.json(); } catch { throw new Error('Server returned invalid response.'); }
      if (!res.ok) throw new Error(data.error || 'Detection failed.');
      setFormData(p => ({ ...p, masterEnv: data.masterEnv || p.masterEnv, staticProp: data.staticProp || p.staticProp, voiceProfile: data.voiceProfile || p.voiceProfile }));
      setDetectToast('✓ Fields auto-filled — review and adjust if needed');
      setTimeout(() => setDetectToast(null), 4000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setAutoDetecting(false);
    }
  };

  const handleCompile = async () => {
    if (!formData.script.trim()) { setError('Script is required.'); return; }
    if (!apiKey.trim() && !hasDefaultKey) {
      setError('Gemini API key is required. Please configure it in the Header Settings (key icon at top right).');
      return;
    }
    setLoading(true); setError(null); setResult(null); setInputOpen(false);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (apiKey.trim()) {
        headers['x-api-key'] = apiKey.trim();
      }

      const res  = await fetch('/api/compile', { 
        method: 'POST', 
        headers, 
        body: JSON.stringify(formData) 
      });
      const data: CompilationResponse = await res.json();
      if (!res.ok) throw new Error(data.error || 'Compilation failed.');
      setResult(data.result || 'No output generated.');
    } catch (err: any) {
      setError(err.message); setInputOpen(true);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => { setResult(null); setError(null); setInputOpen(true); };

  const inputClass = "w-full bg-black/40 border border-white/[0.08] rounded-lg p-2.5 text-sm text-white/80 focus:outline-none focus:border-[#3E63DD]/60 focus:ring-1 focus:ring-[#3E63DD]/30 transition-all placeholder:text-white/20 font-mono";

  return (
    <div className="min-h-screen bg-[#080A0C] text-[#E4E4E5] font-sans selection:bg-[#3E63DD]/40">
      {/* ── HEADER ── */}
      <header className="sticky top-0 z-50 border-b border-white/[0.05] bg-[#080A0C]/80 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-5 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-lg bg-[#3E63DD]/20 border border-[#3E63DD]/30 flex items-center justify-center">
              <Zap className="w-3.5 h-3.5 text-[#3E63DD]" />
            </div>
            <div>
              <h1 className="text-[12px] font-semibold tracking-widest text-white/80">MATRIX STORYBOARDER</h1>
              <p className="text-[9px] text-white/30 tracking-widest font-mono uppercase">v8.0 · Omni Flash Engine</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {result && (
              <button onClick={handleReset} className="flex items-center gap-1.5 text-[10px] text-white/40 hover:text-white/70 transition-colors font-mono uppercase tracking-wider">
                <RotateCcw className="w-3 h-3" /> New
              </button>
            )}

            {/* API Key settings dropdown */}
            <div className="relative">
              <button
                onClick={() => setKeyDropdownOpen(!keyDropdownOpen)}
                className={`flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider border rounded-lg transition-all duration-150 ${
                  keyDropdownOpen 
                    ? 'bg-white/10 text-white border-white/20' 
                    : 'bg-white/[0.03] text-white/50 border-white/[0.08] hover:bg-white/[0.06] hover:text-white/80'
                }`}
              >
                <Key className="w-3 h-3" />
                {apiKey ? (
                  <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-400">
                    Custom Key
                  </span>
                ) : hasDefaultKey ? (
                  <span className="text-[9px] font-bold uppercase tracking-wider text-white/40">
                    Server Key
                  </span>
                ) : (
                  <span className="text-[9px] font-bold uppercase tracking-wider text-rose-400 animate-pulse">
                    Key Required
                  </span>
                )}
              </button>
              
              {keyDropdownOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setKeyDropdownOpen(false)} />
                  <div className="absolute right-0 mt-2 w-72 bg-[#0E1117] border border-white/[0.08] rounded-xl shadow-2xl p-4 z-50 space-y-3 text-left">
                    <div className="space-y-1">
                      <h3 className="text-xs font-semibold text-white/90">Gemini API Key</h3>
                      <p className="text-[10px] text-white/40 leading-normal">
                        {hasDefaultKey 
                          ? "Using server's environment key by default. Enter your own key below to override it."
                          : "No default server key configured. Enter your Gemini API key from Google AI Studio."
                        }
                      </p>
                    </div>
                    
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[9px] font-mono text-white/30 uppercase tracking-wider">API Key</span>
                        <a 
                          href="https://aistudio.google.com/app/apikey" 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-[9px] text-[#3E63DD] hover:underline"
                        >
                          Get Key ↗
                        </a>
                      </div>
                      
                      <div className="relative flex items-center">
                        <input
                          type={showApiKey ? "text" : "password"}
                          value={apiKey}
                          onChange={(e) => {
                            const val = e.target.value;
                            setApiKey(val);
                            if (val.trim()) {
                              localStorage.setItem('gemini_api_key', val.trim());
                            } else {
                              localStorage.removeItem('gemini_api_key');
                            }
                          }}
                          placeholder={hasDefaultKey ? "Using server key..." : "AIzaSy..."}
                          className="w-full bg-black/40 border border-white/[0.08] rounded-lg pl-2.5 pr-8 py-1.5 text-xs text-white/80 focus:outline-none focus:border-[#3E63DD]/60 focus:ring-1 focus:ring-[#3E63DD]/30 transition-all font-mono"
                        />
                        <button
                          type="button"
                          onClick={() => setShowApiKey(!showApiKey)}
                          className="absolute right-2.5 text-white/30 hover:text-white/60 focus:outline-none"
                        >
                          {showApiKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                    
                    <div className="flex items-center justify-between pt-2 border-t border-white/[0.04] text-[9px] font-mono">
                      <span className="text-white/20">STORED IN BROWSER</span>
                      {apiKey && (
                        <button 
                          onClick={() => {
                            setApiKey('');
                            localStorage.removeItem('gemini_api_key');
                          }}
                          className="text-rose-400 hover:text-rose-300 transition-colors uppercase tracking-wider"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="flex items-center gap-1.5 text-[10px] font-mono text-white/30">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500/70 animate-pulse" />
              ONLINE
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-5 py-5 flex flex-col gap-4">

        {/* ── INPUT PANEL ── */}
        <div className="bg-[#0E1117] border border-white/[0.06] rounded-xl overflow-hidden shadow-xl">
          <button
            onClick={() => setInputOpen(v => !v)}
            className="w-full px-5 py-3.5 flex items-center justify-between hover:bg-white/[0.02] transition-colors focus:outline-none"
          >
            <span className="text-[10px] font-mono uppercase tracking-widest text-white/35 flex items-center gap-2">
              <Database className="w-3 h-3" /> Input Vectors
              {!inputOpen && formData.script && (
                <span className="text-[9px] bg-[#3E63DD]/15 text-[#3E63DD]/80 px-1.5 py-0.5 rounded border border-[#3E63DD]/20">LOADED</span>
              )}
            </span>
            {inputOpen ? <ChevronUp className="w-3.5 h-3.5 text-white/25" /> : <ChevronDown className="w-3.5 h-3.5 text-white/25" />}
          </button>

          {inputOpen && (
            <div className="border-t border-white/[0.05] px-5 pb-5 pt-4">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

                {/* Col 1: Character */}
                <div className="space-y-3">
                  <p className="text-[9px] font-mono uppercase tracking-widest text-white/30">Character Reference</p>
                  <input type="text" name="characterInput" value={formData.characterInput} onChange={handleChange}
                    placeholder="Optional text description…" className={inputClass} />
                  <div>
                    {formData.characterImage ? (
                      <div className="relative w-full h-28 bg-black/40 border border-white/[0.08] rounded-lg overflow-hidden group">
                        <img src={formData.characterImage} alt="ref" className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                          <button onClick={removeImage} className="bg-red-500/20 text-red-400 border border-red-500/30 p-1.5 rounded-full hover:bg-red-500/30">
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div onClick={() => fileInputRef.current?.click()}
                        className="w-full h-28 border-2 border-dashed border-white/[0.08] rounded-lg bg-black/20 hover:bg-black/40 hover:border-[#3E63DD]/40 cursor-pointer flex flex-col items-center justify-center text-white/30 transition-all gap-2">
                        <Upload className="w-4 h-4" />
                        <span className="text-[10px] uppercase tracking-wider">Upload Image Ref</span>
                      </div>
                    )}
                    <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImage} className="hidden" />
                  </div>
                </div>

                {/* Col 2: Meta fields */}
                <div className="space-y-3">
                  <button onClick={handleAutoDetect} disabled={autoDetecting || !formData.script.trim()}
                    className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg border border-[#3E63DD]/30 bg-[#3E63DD]/10 text-[#7B9FFF] text-[10px] font-semibold uppercase tracking-wider hover:bg-[#3E63DD]/20 disabled:opacity-35 disabled:cursor-not-allowed transition-all">
                    {autoDetecting ? <><Loader2 className="w-3 h-3 animate-spin" />Detecting…</> : <><Sparkles className="w-3 h-3" />Auto-detect from Script</>}
                  </button>

                  {detectToast && (
                    <div className="flex items-center gap-2 text-[10px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-3 py-2">
                      <CheckCircle className="w-3 h-3 shrink-0" />{detectToast}
                    </div>
                  )}

                  {[
                    { name: 'masterEnv',   label: 'Master Environment', placeholder: 'Clean kitchen counter, soft natural light…' },
                    { name: 'staticProp',  label: 'Static Prop',        placeholder: 'Clear glass mug…' },
                    { name: 'voiceProfile',label: 'Voice Profile',      placeholder: 'Confident, authoritative, conspiratorial…' },
                  ].map(f => (
                    <div key={f.name} className="space-y-1">
                      <label className="text-[9px] font-mono uppercase tracking-widest text-white/30">{f.label}</label>
                      <input type="text" name={f.name} value={(formData as any)[f.name]} onChange={handleChange}
                        placeholder={f.placeholder} className={inputClass} />
                    </div>
                  ))}
                </div>

                {/* Col 3: Script + Execute */}
                <div className="space-y-3 flex flex-col">
                  <div className="space-y-1 flex-1 flex flex-col">
                    <label className="text-[9px] font-mono uppercase tracking-widest text-white/30">
                      Production Script <span className="text-[#3E63DD]">*</span>
                    </label>
                    <textarea name="script" value={formData.script} onChange={handleChange}
                      placeholder="Paste raw dialogue and action script here…"
                      className={`${inputClass} resize-none flex-1 min-h-[130px] leading-relaxed`} />
                  </div>
                  <button onClick={handleCompile} disabled={loading}
                    className="w-full bg-white disabled:opacity-40 disabled:cursor-not-allowed hover:bg-white/90 text-black text-[12px] font-bold py-2.5 rounded-lg transition-all active:scale-[0.98] flex items-center justify-center gap-2 tracking-wider uppercase shrink-0">
                    {loading
                      ? <><Loader2 className="w-3.5 h-3.5 animate-spin" />Compiling…</>
                      : <><Play className="w-3.5 h-3.5 fill-black" />Execute Compilation</>
                    }
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ── ERROR ── */}
        {error && (
          <div className="p-3.5 rounded-xl bg-red-950/40 border border-red-500/20 text-red-400 text-[12px] flex items-start gap-2">
            <span className="font-mono font-bold text-red-500 shrink-0">ERR:</span>{error}
          </div>
        )}

        {/* ── LOADING ── */}
        {loading && (
          <div className="bg-[#0E1117] border border-white/[0.06] rounded-xl p-10 flex flex-col items-center gap-4">
            <Loader2 className="w-7 h-7 text-[#3E63DD] animate-spin" />
            <p className="text-[11px] font-mono text-white/30 animate-pulse tracking-widest uppercase">Running semantic compression…</p>
          </div>
        )}

        {/* ── OUTPUT ── */}
        {parsed && !loading && (
          <div className="space-y-4">

            {/* Top bar */}
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase tracking-widest text-white/30 flex items-center gap-2">
                <Terminal className="w-3 h-3" />
                {parsed.beats.length} Beat{parsed.beats.length !== 1 ? 's' : ''} Compiled
              </span>
              <CopyButton text={parsed.rawText} id="copy-all" label="Copy All Raw" copiedId={copiedId} onCopy={copy} />
            </div>

            {/* Compiler status */}
            {parsed.status && <StatusCard status={parsed.status} />}

            {/* Beat cards */}
            {parsed.beats.length > 0 ? (
              <div className="space-y-3">
                {parsed.beats.map(beat => (
                  <BeatCard key={beat.number} beat={beat} copiedId={copiedId} onCopy={copy} />
                ))}
              </div>
            ) : (
              /* Fallback: raw markdown if parsing failed */
              <div className="bg-[#0E1117] border border-white/[0.06] rounded-xl p-5">
                <pre className="text-[11px] text-white/60 whitespace-pre-wrap font-mono leading-relaxed">{parsed.rawText}</pre>
              </div>
            )}

            {/* Notes footer */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
              {[
                { icon: '🎲', title: 'SEED LOCK', body: 'Use the same seed in Flow for all STANDALONE eye-level beats — pins character face, skin tone, and lighting across sessions.' },
                { icon: '⚠️', title: 'SESSION RESET', body: 'After every 3rd beat: clear browser cache, open incognito tab, and re-upload anchor image to prevent style bleed.' },
                { icon: '🎙️', title: 'VOICE LOCK', body: 'Flow UI has no audio upload. Voice tone is controlled via the delivery: hint in Block B. Keep VOICE_PROFILE consistent across all beats.' },
              ].map(n => (
                <div key={n.title} className="bg-[#0E1117] border border-white/[0.05] rounded-xl p-3.5 space-y-1.5">
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-white/40 flex items-center gap-1.5">
                    <span>{n.icon}</span>{n.title}
                  </p>
                  <p className="text-[11px] text-white/40 leading-relaxed">{n.body}</p>
                </div>
              ))}
            </div>

          </div>
        )}

        {/* ── EMPTY STATE ── */}
        {!result && !loading && !error && (
          <div className="bg-[#0E1117] border border-white/[0.05] rounded-xl p-14 flex flex-col items-center justify-center gap-3 text-center">
            <div className="w-10 h-10 rounded-xl bg-white/[0.03] border border-white/[0.06] flex items-center justify-center">
              <Terminal className="w-4 h-4 text-white/20" />
            </div>
            <p className="text-[12px] text-white/30 leading-relaxed">
              Await transmission.<br />
              <span className="text-white/20 text-[11px]">Deploy parameters to compute matrix.</span>
            </p>
          </div>
        )}

      </main>
    </div>
  );
}
