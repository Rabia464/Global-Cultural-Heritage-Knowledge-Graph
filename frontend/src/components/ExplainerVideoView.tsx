import { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Download,
  Sparkles,
  CheckCircle2,
  AlertOctagon,
  Database,
  Link2,
  GitBranch,
  Terminal,
  Bot,
} from 'lucide-react';

interface SceneManifestItem {
  id: string;
  title: string;
  audioUrl: string;
  duration: number;
  narration: string;
}

function playTransitionChime(muted: boolean) {
  if (muted) return;
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(523.25, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(783.99, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.05, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
  } catch {
    // ignore audio context restrictions
  }
}

export function ExplainerVideoView() {
  const [scenes, setScenes] = useState<SceneManifestItem[]>([]);
  const [sceneIdx, setSceneIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [sceneTime, setSceneTime] = useState(0);
  const [showCaptions, setShowCaptions] = useState(true);
  const [downloading, setDownloading] = useState(false);

  const handleDownloadMp4 = async () => {
    setDownloading(true);
    try {
      const res = await fetch('/Global_Cultural_Heritage_Explainer.mp4');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'Global_Cultural_Heritage_Explainer.mp4';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } finally {
      setDownloading(false);
    }
  };

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    fetch('/audio/manifest.json')
      .then((r) => r.json())
      .then((data: SceneManifestItem[]) => setScenes(data))
      .catch(() => {});
  }, []);

  const currentScene = scenes[sceneIdx];
  const totalDuration = scenes.reduce((sum, s) => sum + s.duration, 0);
  const elapsedBeforeScene = scenes
    .slice(0, sceneIdx)
    .reduce((sum, s) => sum + s.duration, 0);
  const globalTime = elapsedBeforeScene + sceneTime;
  const sceneProgress = currentScene
    ? Math.min(1, sceneTime / Math.max(0.1, currentScene.duration))
    : 0;

  // Sync audio playback with sceneIdx & playing
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentScene) return;

    audio.src = currentScene.audioUrl;
    audio.muted = muted;
    audio.currentTime = 0;
    setSceneTime(0);

    if (playing) {
      playTransitionChime(muted);
      audio.play().catch(() => {});
    }
  }, [sceneIdx, currentScene?.id]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.muted = muted;
  }, [muted]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentScene) return;

    if (playing) {
      audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  }, [playing, currentScene]);

  // Smooth 60fps animation timer
  useEffect(() => {
    if (!playing || !currentScene) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      return;
    }

    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setSceneTime((prev) => {
        const audio = audioRef.current;
        const next =
          audio && !audio.paused && audio.currentTime > 0
            ? Math.max(prev + dt, audio.currentTime)
            : prev + dt;
        if (next >= currentScene.duration) {
          if (sceneIdx < scenes.length - 1) {
            setSceneIdx((i) => i + 1);
            return 0;
          } else {
            setPlaying(false);
            return currentScene.duration;
          }
        }
        return next;
      });
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [playing, sceneIdx, currentScene, scenes.length]);

  const jumpToScene = (idx: number) => {
    setSceneIdx(idx);
    setSceneTime(0);
    setPlaying(true);
  };

  const restart = () => {
    setSceneIdx(0);
    setSceneTime(0);
    setPlaying(true);
  };

  const formatSec = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  if (scenes.length === 0 || !currentScene) {
    return (
      <div className="rounded-2xl border border-stone-800 bg-stone-900/50 p-12 text-center text-sm text-stone-400">
        Loading animated explainer audio manifest...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <audio ref={audioRef} preload="auto" />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-1 inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-300">
            <Bot className="h-3.5 w-3.5" />
            Narrated Interactive Explainer · {formatSec(totalDuration)}
          </div>
          <h1 className="font-serif-display text-3xl text-stone-50">
            Project Video Explainer
          </h1>
          <p className="text-sm text-stone-400">
            Watch the 7-chapter animated walkthrough with synchronized voiceover narration.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleDownloadMp4}
            disabled={downloading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-semibold text-stone-950 transition hover:bg-amber-400 disabled:opacity-60"
          >
            <Download className="h-3.5 w-3.5" />
            {downloading ? 'Downloading...' : 'Download MP4'}
          </button>
          <button
            onClick={() => setShowCaptions((c) => !c)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
              showCaptions
                ? 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                : 'border-stone-800 bg-stone-900 text-stone-400'
            }`}
          >
            {showCaptions ? 'Captions: ON' : 'Captions: OFF'}
          </button>
        </div>
      </div>

      {/* 16:9 Animated Stage */}
      <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-stone-800 bg-stone-950 shadow-2xl">
        {/* Subtle animated grid background */}
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, rgba(245,158,11,0.25) 1px, transparent 0)',
            backgroundSize: '28px 28px',
          }}
        />

        {/* Top-left Agent Badge */}
        <div className="absolute top-4 left-4 z-20 flex items-center gap-2 rounded-full border border-stone-800 bg-stone-900/85 px-3 py-1.5 text-xs backdrop-blur-md">
          <span
            className={`h-2 w-2 rounded-full ${
              playing ? 'animate-pulse bg-emerald-400' : 'bg-amber-400'
            }`}
          />
          <span className="font-medium text-stone-200">{currentScene.title}</span>
          <span className="font-mono-code text-[11px] text-stone-400">
            {sceneIdx + 1}/{scenes.length}
          </span>
        </div>

        {/* Scene Visuals */}
        <div className="relative flex h-full w-full items-center justify-center p-6 md:p-12">
          {sceneIdx === 0 && <Scene1Intro progress={sceneProgress} />}
          {sceneIdx === 1 && <Scene2Data progress={sceneProgress} />}
          {sceneIdx === 2 && <Scene3Ontology progress={sceneProgress} />}
          {sceneIdx === 3 && <Scene4Rdf progress={sceneProgress} />}
          {sceneIdx === 4 && <Scene5Links progress={sceneProgress} />}
          {sceneIdx === 5 && <Scene6Reasoning progress={sceneProgress} />}
          {sceneIdx === 6 && <Scene7Sparql progress={sceneProgress} />}
        </div>

        {/* Play overlay when paused at start */}
        {!playing && globalTime === 0 && (
          <button
            onClick={() => setPlaying(true)}
            className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-black/50 backdrop-blur-[2px] transition hover:bg-black/40"
          >
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-amber-500 text-stone-950 shadow-xl transition hover:scale-105">
              <Play className="ml-1 h-9 w-9 fill-current" />
            </div>
            <span className="rounded-full border border-stone-700 bg-stone-900/90 px-4 py-1.5 text-sm font-medium text-stone-100">
              Play Narrated Explainer ({formatSec(totalDuration)})
            </span>
          </button>
        )}

        {/* Synchronized Captions */}
        {showCaptions && (
          <div className="pointer-events-none absolute right-6 bottom-5 left-6 z-20 flex justify-center">
            <div className="max-w-3xl rounded-xl border border-stone-800/90 bg-stone-950/85 px-4 py-2 text-center text-xs leading-relaxed text-stone-200 shadow-lg backdrop-blur-md md:text-sm">
              {currentScene.narration}
            </div>
          </div>
        )}
      </div>

      {/* Player Controls */}
      <div className="space-y-4 rounded-2xl border border-stone-800 bg-stone-900/60 p-4">
        {/* Progress Bar */}
        <div className="flex items-center gap-3">
          <span className="font-mono-code w-10 text-xs text-stone-400">
            {formatSec(globalTime)}
          </span>
          <div className="relative flex h-2 flex-1 overflow-hidden rounded-full bg-stone-800">
            {scenes.map((s, idx) => {
              const widthPct = (s.duration / Math.max(1, totalDuration)) * 100;
              const fillPct =
                idx < sceneIdx ? 100 : idx === sceneIdx ? sceneProgress * 100 : 0;
              return (
                <button
                  key={s.id}
                  onClick={() => jumpToScene(idx)}
                  style={{ width: `${widthPct}%` }}
                  className="relative h-full border-r border-stone-950 last:border-r-0"
                  title={s.title}
                >
                  <div
                    className="h-full bg-amber-500 transition-all duration-100"
                    style={{ width: `${fillPct}%` }}
                  />
                </button>
              );
            })}
          </div>
          <span className="font-mono-code w-10 text-right text-xs text-stone-400">
            {formatSec(totalDuration)}
          </span>
        </div>

        {/* Buttons & Chapters */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPlaying((p) => !p)}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-xs font-semibold text-stone-950 hover:bg-amber-400"
            >
              {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {playing ? 'Pause' : 'Play'}
            </button>
            <button
              onClick={restart}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-700 bg-stone-950 px-3 py-2 text-xs font-medium text-stone-200 hover:border-stone-600"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restart
            </button>
            <button
              onClick={() => setMuted((m) => !m)}
              className="rounded-xl border border-stone-700 bg-stone-950 p-2 text-stone-200 hover:border-stone-600"
              title={muted ? 'Unmute' : 'Mute'}
            >
              {muted ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4" />}
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {scenes.map((s, idx) => (
              <button
                key={s.id}
                onClick={() => jumpToScene(idx)}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                  idx === sceneIdx
                    ? 'border-amber-500/60 bg-amber-500/15 text-amber-300'
                    : 'border-stone-800 bg-stone-950 text-stone-400 hover:text-stone-200'
                }`}
              >
                {s.title}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Animated Scene Components ---------------- */

function Scene1Intro({ progress }: { progress: number }) {
  const aspects = [
    'Cuisine',
    'Clothing',
    'Festivals',
    'Landmarks',
    'History',
    'Sports People',
    'Sports Teams',
  ];
  return (
    <div className="grid w-full max-w-4xl items-center gap-8 md:grid-cols-2">
      <div className="space-y-4">
        <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs text-amber-300">
          <Sparkles className="h-3.5 w-3.5" />
          AI311 Knowledge Representation
        </div>
        <h2 className="font-serif-display text-4xl leading-tight text-stone-50 md:text-5xl">
          Global Cultural Heritage Knowledge Graph
        </h2>
        <p className="text-sm text-stone-300">
          Transforming flat cultural spreadsheets into a connected OWL 2 Knowledge Graph across{' '}
          <strong className="text-amber-300">29 countries</strong> and{' '}
          <strong className="text-amber-300">7 cultural aspects</strong>.
        </p>
      </div>

      <div className="relative flex h-64 items-center justify-center">
        <svg viewBox="0 0 320 260" className="h-full w-full">
          <circle
            cx="160"
            cy="130"
            r="38"
            fill="#f59e0b"
            fillOpacity="0.2"
            stroke="#f59e0b"
            strokeWidth="2"
          />
          <text x="160" y="134" textAnchor="middle" className="fill-amber-200 text-xs font-semibold">
            OWL 2 KG
          </text>
          {aspects.map((label, idx) => {
            const angle = (idx / aspects.length) * Math.PI * 2 + progress * 1.4;
            const x = 160 + Math.cos(angle) * 102;
            const y = 130 + Math.sin(angle) * 90;
            const visible = progress > idx * 0.08;
            return (
              <g key={label} opacity={visible ? 1 : 0.15} className="transition-opacity duration-500">
                <line
                  x1="160"
                  y1="130"
                  x2={x}
                  y2={y}
                  stroke="#f59e0b"
                  strokeOpacity="0.35"
                  strokeDasharray="4 4"
                />
                <rect
                  x={x - 42}
                  y={y - 13}
                  width="84"
                  height="26"
                  rx="13"
                  fill="#1c1917"
                  stroke="#f59e0b"
                  strokeOpacity="0.6"
                />
                <text x={x} y={y + 4} textAnchor="middle" className="fill-stone-100 text-[10px]">
                  {label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

function Scene2Data({ progress }: { progress: number }) {
  const steps = [
    { title: '7 Excel Workbooks', val: '203 country sheets · 18,870 rows', at: 0.05 },
    { title: 'clean_dataset.py', val: 'Unicode norm · ISO codes · Provenance', at: 0.35 },
    { title: '1 Invalid Record Filtered', val: 'Missing English item name excluded', at: 0.6 },
    { title: '18,869 Clean Records', val: 'dataset/cleaned_scale.csv', at: 0.78 },
  ];
  return (
    <div className="w-full max-w-4xl space-y-6">
      <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-amber-300 uppercase">
        <Database className="h-4 w-4" />
        SCALE Cultural Data Pipeline
      </div>
      <div className="grid gap-4 md:grid-cols-4">
        {steps.map((s, idx) => {
          const active = progress >= s.at;
          return (
            <div
              key={s.title}
              className={`rounded-xl border p-4 transition-all duration-500 ${
                active
                  ? idx === 2
                    ? 'translate-y-0 border-rose-500/50 bg-rose-950/30 opacity-100'
                    : 'translate-y-0 border-amber-500/50 bg-stone-900/90 opacity-100'
                  : 'translate-y-4 border-stone-800 bg-stone-950 opacity-30'
              }`}
            >
              <div className="font-mono-code text-xs text-amber-300">Step {idx + 1}</div>
              <div className="mt-1 text-sm font-semibold text-stone-100">{s.title}</div>
              <div className="mt-1.5 text-xs text-stone-400">{s.val}</div>
            </div>
          );
        })}
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-stone-800">
        <div
          className="h-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all duration-150"
          style={{ width: `${Math.min(100, progress * 115)}%` }}
        />
      </div>
    </div>
  );
}

function Scene3Ontology({ progress }: { progress: number }) {
  const badges = [
    { label: 'SharedArtifact (min 2 countries)', at: 0.45 },
    { label: 'AsianArtifact (intersection)', at: 0.6 },
    { label: 'NonSportsArtifact (complement)', at: 0.75 },
  ];
  return (
    <div className="w-full max-w-4xl space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-amber-500/40 bg-stone-900/80 p-4 text-center">
          <div className="font-mono-code text-3xl font-bold text-amber-300">21</div>
          <div className="mt-1 text-xs text-stone-300">Named OWL Classes</div>
        </div>
        <div className="rounded-xl border border-sky-500/40 bg-stone-900/80 p-4 text-center">
          <div className="font-mono-code text-3xl font-bold text-sky-300">9</div>
          <div className="mt-1 text-xs text-stone-300">Object Properties</div>
        </div>
        <div className="rounded-xl border border-emerald-500/40 bg-stone-900/80 p-4 text-center">
          <div className="font-mono-code text-3xl font-bold text-emerald-300">8</div>
          <div className="mt-1 text-xs text-stone-300">Datatype Properties</div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        {badges.map((b) => (
          <div
            key={b.label}
            className={`rounded-full border px-4 py-2 text-xs font-medium transition-all duration-500 ${
              progress >= b.at
                ? 'scale-100 border-amber-400/60 bg-amber-500/15 text-amber-200 opacity-100'
                : 'scale-95 border-stone-800 bg-stone-900 text-stone-500 opacity-30'
            }`}
          >
            {b.label}
          </div>
        ))}
      </div>
    </div>
  );
}

function Scene4Rdf({ progress }: { progress: number }) {
  const triples = Math.round(Math.min(1, progress * 1.4) * 190240);
  const artifacts = Math.round(Math.min(1, progress * 1.4) * 18823);
  return (
    <div className="grid w-full max-w-4xl items-center gap-8 md:grid-cols-2">
      <div className="space-y-4">
        <div className="rounded-xl border border-stone-800 bg-stone-900/80 p-4">
          <div className="text-xs text-stone-400">Generated RDF Triples</div>
          <div className="font-mono-code text-3xl font-bold text-amber-300">
            {triples.toLocaleString()}
          </div>
        </div>
        <div className="rounded-xl border border-stone-800 bg-stone-900/80 p-4">
          <div className="text-xs text-stone-400">CulturalArtifact Nodes</div>
          <div className="font-mono-code text-3xl font-bold text-emerald-300">
            {artifacts.toLocaleString()}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-amber-500/40 bg-stone-900/70 p-6 text-center">
        <GitBranch className="mx-auto h-8 w-8 text-amber-400" />
        <div className="mt-3 text-lg font-semibold text-stone-100">
          34 Shared Cross-Country Artifacts
        </div>
        <p className="mt-1 text-xs text-stone-400">
          Identical cuisine, clothing & landmark items merged across borders, plus{' '}
          <strong className="text-amber-300">9,924</strong> native-language names.
        </p>
      </div>
    </div>
  );
}

function Scene5Links({ progress }: { progress: number }) {
  const targets = [
    { name: 'Wikidata', detail: '29 countries · 27 artifacts', color: 'border-amber-500/50 text-amber-300', at: 0.2 },
    { name: 'DBpedia', detail: '29 countries · 16 artifacts', color: 'border-sky-500/50 text-sky-300', at: 0.45 },
    { name: 'GeoNames', detail: '29 country geographic URIs', color: 'border-emerald-500/50 text-emerald-300', at: 0.7 },
  ];
  return (
    <div className="w-full max-w-4xl space-y-6 text-center">
      <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-purple-300 uppercase">
        <Link2 className="h-4 w-4" />
        Linked Open Data (owl:sameAs)
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {targets.map((t) => (
          <div
            key={t.name}
            className={`rounded-2xl border bg-stone-900/80 p-6 transition-all duration-500 ${
              progress >= t.at ? `${t.color} scale-100 opacity-100` : 'border-stone-800 opacity-25 scale-95'
            }`}
          >
            <div className="font-serif-display text-2xl">{t.name}</div>
            <div className="mt-2 text-xs text-stone-300">{t.detail}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Scene6Reasoning({ progress }: { progress: number }) {
  const checks = [
    { name: 'FestivalOrHoliday', count: 2, at: 0.15 },
    { name: 'ClothingItem', count: 2, at: 0.28 },
    { name: 'SportsArtifact', count: 5, at: 0.4 },
    { name: 'NonSportsArtifact', count: 10, at: 0.52 },
    { name: 'AsianArtifact', count: 11, at: 0.64 },
    { name: 'SharedArtifact', count: 2, at: 0.76 },
  ];
  return (
    <div className="w-full max-w-4xl space-y-5">
      <div className="grid gap-3 sm:grid-cols-3">
        {checks.map((c) => {
          const ok = progress >= c.at;
          return (
            <div
              key={c.name}
              className={`flex items-center justify-between rounded-xl border px-4 py-3 transition-all duration-300 ${
                ok
                  ? 'border-emerald-500/50 bg-emerald-950/30 opacity-100'
                  : 'border-stone-800 bg-stone-900/40 opacity-30'
              }`}
            >
              <div>
                <div className="font-mono-code text-xs text-stone-200">ch:{c.name}</div>
                <div className="font-mono-code text-sm font-bold text-emerald-400">
                  {c.count} inferred
                </div>
              </div>
              <CheckCircle2 className="h-5 w-5 text-emerald-400" />
            </div>
          );
        })}
      </div>

      <div
        className={`flex items-center justify-center gap-3 rounded-xl border px-4 py-3 text-xs transition-opacity duration-500 ${
          progress >= 0.85
            ? 'border-rose-500/50 bg-rose-950/30 text-rose-200 opacity-100'
            : 'border-stone-800 opacity-25'
        }`}
      >
        <AlertOctagon className="h-4 w-4 text-rose-400" />
        Negative tests (neg_test_complement.owl & neg_test_functional.owl) triggered expected HermiT inconsistencies.
      </div>
    </div>
  );
}

function Scene7Sparql({ progress }: { progress: number }) {
  const queryText = 'SELECT ?group (COUNT(?a) AS ?count) WHERE { ... }';
  const typedLen = Math.floor(Math.min(1, progress * 2.2) * queryText.length);
  return (
    <div className="w-full max-w-4xl space-y-5">
      <div className="rounded-xl border border-stone-800 bg-stone-900/90 p-4">
        <div className="mb-2 flex items-center gap-2 text-xs text-amber-300">
          <Terminal className="h-4 w-4" />
          12 Competency Queries (CQ01–CQ12)
        </div>
        <div className="font-mono-code text-xs text-emerald-300">
          {queryText.slice(0, typedLen)}
          <span className="animate-pulse">|</span>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-stone-800 bg-stone-900/70 p-4">
          <div className="text-xs text-stone-400">CQ12 Breakdown</div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-sm text-orange-300">Sports: 5,800</span>
            <span className="text-sm text-emerald-300">Non-Sports: 13,023</span>
          </div>
          <div className="mt-2 flex h-2.5 overflow-hidden rounded-full bg-stone-800">
            <div className="bg-orange-500" style={{ width: '30.8%' }} />
            <div className="bg-emerald-500" style={{ width: '69.2%' }} />
          </div>
        </div>

        <div className="flex flex-col justify-center rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-center">
          <div className="font-serif-display text-2xl text-stone-50">
            Rabiah Ashraf & Emaan Swati
          </div>
          <div className="mt-1 text-xs text-amber-200">
            AI311 Knowledge Representation · Fall 2026
          </div>
        </div>
      </div>
    </div>
  );
}
