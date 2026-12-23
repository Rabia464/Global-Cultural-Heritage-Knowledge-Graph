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
  AlertCircle,
  GitBranch,
  Link2,
  Database,
  Terminal,
} from 'lucide-react';

interface SceneManifestItem {
  id: string;
  title: string;
  audioUrl: string;
  duration: number;
  narration: string;
}

function playChime(muted: boolean) {
  if (muted) return;
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.04, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.3);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.32);
  } catch {
    // ignore
  }
}

export default function App() {
  const [scenes, setScenes] = useState<SceneManifestItem[]>([]);
  const [sceneIdx, setSceneIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [sceneTime, setSceneTime] = useState(0);
  const [captions, setCaptions] = useState(true);
  const [hasMp4, setHasMp4] = useState(false);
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

  const isRecordMode =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('record') === '1';

  useEffect(() => {
    fetch('/audio/manifest.json')
      .then((r) => r.json())
      .then((data: SceneManifestItem[]) => {
        setScenes(data);
        if (isRecordMode) setPlaying(true);
      })
      .catch(() => {});

    fetch('/Global_Cultural_Heritage_Explainer.mp4', { method: 'HEAD' })
      .then((r) => {
        if (r.ok) setHasMp4(true);
      })
      .catch(() => {});
  }, [isRecordMode]);

  const currentScene = scenes[sceneIdx];
  const totalDuration = scenes.reduce((s, x) => s + x.duration, 0);
  const elapsedBefore = scenes.slice(0, sceneIdx).reduce((s, x) => s + x.duration, 0);
  const globalTime = elapsedBefore + sceneTime;
  const progress = currentScene
    ? Math.min(1, sceneTime / Math.max(0.1, currentScene.duration))
    : 0;

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentScene) return;
    audio.src = currentScene.audioUrl;
    audio.muted = muted;
    audio.currentTime = 0;
    setSceneTime(0);
    if (playing) {
      playChime(muted);
      audio.play().catch(() => {});
    }
  }, [sceneIdx, currentScene?.id]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.muted = muted;
  }, [muted]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentScene) return;
    if (playing) audio.play().catch(() => {});
    else audio.pause();
  }, [playing, currentScene]);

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

  const jumpTo = (idx: number) => {
    setSceneIdx(idx);
    setSceneTime(0);
    setPlaying(true);
  };

  const restart = () => {
    setSceneIdx(0);
    setSceneTime(0);
    setPlaying(true);
  };

  const fmt = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  if (!currentScene) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-stone-950 text-sm text-stone-400">
        Loading explainer...
      </div>
    );
  }

  if (isRecordMode) {
    return (
      <div className="relative h-screen w-screen overflow-hidden bg-stone-950 text-stone-100">
        <audio ref={audioRef} preload="auto" muted />
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, rgba(245,158,11,0.28) 1px, transparent 0)',
            backgroundSize: '28px 28px',
          }}
        />
        <div className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-amber-500/10 blur-3xl" />
        <div className="pointer-events-none absolute -right-20 -bottom-24 h-80 w-80 rounded-full bg-sky-500/10 blur-3xl" />
        <div className="pointer-events-none absolute top-1/3 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-purple-500/10 blur-3xl" />
        <div className="absolute top-5 left-5 z-20 flex items-center gap-2.5 rounded-full border border-stone-800 bg-stone-900/90 px-3.5 py-1.5 text-xs font-semibold text-stone-200 shadow-xs backdrop-blur-md">
          <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-400" />
          <span>{currentScene.title}</span>
          <span className="font-mono-code text-[11px] text-stone-400">
            {sceneIdx + 1}/{scenes.length}
          </span>
        </div>
        <div className="relative z-10 flex h-full w-full items-center justify-center p-12">
          {sceneIdx === 0 && <Scene1 progress={progress} />}
          {sceneIdx === 1 && <Scene2 progress={progress} />}
          {sceneIdx === 2 && <Scene3 progress={progress} />}
          {sceneIdx === 3 && <Scene4 progress={progress} />}
          {sceneIdx === 4 && <Scene5 progress={progress} />}
          {sceneIdx === 5 && <Scene6 progress={progress} />}
          {sceneIdx === 6 && <Scene7 progress={progress} />}
        </div>
        {captions && (
          <div className="pointer-events-none absolute right-8 bottom-6 left-8 z-20 flex justify-center">
            <div className="max-w-3xl rounded-2xl border border-stone-800 bg-stone-900/92 px-5 py-2.5 text-center text-sm font-medium leading-relaxed text-stone-200 shadow-lg backdrop-blur-md">
              {currentScene.narration}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-950 px-4 py-6 text-stone-100 md:px-8">
      <audio ref={audioRef} preload="auto" />

      <div className="mx-auto max-w-6xl space-y-5">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-amber-500/40 bg-amber-500/15 text-amber-300 shadow-sm">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-stone-50">
                Global Cultural Heritage Knowledge Graph
              </h1>
              <p className="text-xs text-stone-400">
                Minimal Animated Explainer · {fmt(totalDuration)} narrated walkthrough
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setCaptions((c) => !c)}
              className={`rounded-full border px-3.5 py-2 text-xs font-semibold transition ${
                captions
                  ? 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                  : 'border-stone-800 bg-stone-900 text-stone-400'
              }`}
            >
              {captions ? 'Captions On' : 'Captions Off'}
            </button>

            {hasMp4 && (
              <button
                onClick={handleDownloadMp4}
                disabled={downloading}
                className="inline-flex items-center gap-2 rounded-full bg-amber-500 px-4 py-2 text-xs font-semibold text-stone-950 shadow-sm transition hover:bg-amber-400 disabled:opacity-60"
              >
                <Download className="h-3.5 w-3.5" />
                {downloading ? 'Downloading...' : 'Download MP4'}
              </button>
            )}
          </div>
        </header>

        <div className="relative aspect-video w-full overflow-hidden rounded-3xl border border-stone-800 bg-stone-950 shadow-2xl">
          <div
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'radial-gradient(circle at 1px 1px, rgba(245,158,11,0.28) 1px, transparent 0)',
              backgroundSize: '28px 28px',
            }}
          />
          <div className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-amber-500/10 blur-3xl" />
          <div className="pointer-events-none absolute -right-20 -bottom-24 h-80 w-80 rounded-full bg-sky-500/10 blur-3xl" />
          <div className="pointer-events-none absolute top-1/3 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-purple-500/10 blur-3xl" />

          <div className="absolute top-5 left-5 z-20 flex items-center gap-2.5 rounded-full border border-stone-800 bg-stone-900/90 px-3.5 py-1.5 text-xs font-semibold text-stone-200 shadow-xs backdrop-blur-md">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                playing ? 'animate-pulse bg-emerald-400' : 'bg-amber-400'
              }`}
            />
            <span>{currentScene.title}</span>
            <span className="font-mono-code text-[11px] text-stone-400">
              {sceneIdx + 1}/{scenes.length}
            </span>
          </div>

          <div className="relative z-10 flex h-full w-full items-center justify-center p-8 md:p-14">
            {sceneIdx === 0 && <Scene1 progress={progress} />}
            {sceneIdx === 1 && <Scene2 progress={progress} />}
            {sceneIdx === 2 && <Scene3 progress={progress} />}
            {sceneIdx === 3 && <Scene4 progress={progress} />}
            {sceneIdx === 4 && <Scene5 progress={progress} />}
            {sceneIdx === 5 && <Scene6 progress={progress} />}
            {sceneIdx === 6 && <Scene7 progress={progress} />}
          </div>

          {!playing && globalTime === 0 && (
            <button
              onClick={() => setPlaying(true)}
              className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-black/55 backdrop-blur-[3px] transition hover:bg-black/45"
            >
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-amber-500 text-stone-950 shadow-xl transition hover:scale-105">
                <Play className="ml-1 h-9 w-9 fill-current" />
              </div>
              <span className="rounded-full border border-stone-700 bg-stone-900/90 px-5 py-2 text-xs font-semibold text-stone-100 shadow-md">
                Play Animated Explainer ({fmt(totalDuration)})
              </span>
            </button>
          )}

          {captions && (
            <div className="pointer-events-none absolute right-8 bottom-5 left-8 z-20 flex justify-center">
              <div className="max-w-3xl rounded-2xl border border-stone-800 bg-stone-900/92 px-5 py-2.5 text-center text-xs font-medium leading-relaxed text-stone-200 shadow-lg backdrop-blur-md md:text-sm">
                {currentScene.narration}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-3.5 rounded-2xl border border-stone-800 bg-stone-900/60 p-4 shadow-xs">
          <div className="flex items-center gap-3">
            <span className="font-mono-code w-10 text-xs font-medium text-stone-400">
              {fmt(globalTime)}
            </span>
            <div className="flex h-2.5 flex-1 overflow-hidden rounded-full bg-stone-800">
              {scenes.map((s, idx) => {
                const widthPct = (s.duration / Math.max(1, totalDuration)) * 100;
                const fillPct =
                  idx < sceneIdx ? 100 : idx === sceneIdx ? progress * 100 : 0;
                return (
                  <button
                    key={s.id}
                    onClick={() => jumpTo(idx)}
                    style={{ width: `${widthPct}%` }}
                    className="h-full border-r border-stone-950 last:border-r-0"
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
            <span className="font-mono-code w-10 text-right text-xs font-medium text-stone-400">
              {fmt(totalDuration)}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPlaying((p) => !p)}
                className="inline-flex items-center gap-2 rounded-full bg-amber-500 px-5 py-2 text-xs font-semibold text-stone-950 shadow-xs transition hover:bg-amber-400"
              >
                {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {playing ? 'Pause' : 'Play'}
              </button>
              <button
                onClick={restart}
                className="inline-flex items-center gap-1.5 rounded-full border border-stone-700 bg-stone-950 px-3.5 py-2 text-xs font-semibold text-stone-200 hover:border-stone-600"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Restart
              </button>
              <button
                onClick={() => setMuted((m) => !m)}
                className="rounded-full border border-stone-700 bg-stone-950 p-2 text-stone-200 hover:border-stone-600"
                title={muted ? 'Unmute' : 'Mute'}
              >
                {muted ? (
                  <VolumeX className="h-4 w-4 text-rose-400" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {scenes.map((s, idx) => (
                <button
                  key={s.id}
                  onClick={() => jumpTo(idx)}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                    idx === sceneIdx
                      ? 'bg-amber-500 text-stone-950 shadow-xs'
                      : 'border border-stone-800 bg-stone-950 text-stone-400 hover:text-stone-200'
                  }`}
                >
                  {idx + 1}. {s.title.split('. ')[1]}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Dark Minimal Motion-Graphics Scenes ---------------- */

function Scene1({ progress }: { progress: number }) {
  const aspects = [
    { label: 'Cuisine', color: '#f59e0b' },
    { label: 'Clothing', color: '#f43f5e' },
    { label: 'Festivals', color: '#8b5cf6' },
    { label: 'Landmarks', color: '#10b981' },
    { label: 'History', color: '#38bdf8' },
    { label: 'Sports People', color: '#fb923c' },
    { label: 'Sports Teams', color: '#22d3ee' },
  ];
  return (
    <div className="grid w-full max-w-4xl items-center gap-10 md:grid-cols-2">
      <div className="space-y-4">
        <span className="inline-block rounded-full border border-amber-500/30 bg-amber-500/10 px-3.5 py-1 text-xs font-bold text-amber-300">
          AI311 · Knowledge Representation
        </span>
        <h2 className="text-4xl font-extrabold tracking-tight text-stone-50 md:text-5xl">
          Global Cultural Heritage <span className="text-amber-400">Knowledge Graph</span>
        </h2>
        <p className="text-sm leading-relaxed text-stone-300">
          Connecting <strong className="text-amber-300">29 countries</strong> and{' '}
          <strong className="text-amber-300">7 cultural aspects</strong> into a clean,
          machine-readable OWL 2 graph.
        </p>
      </div>

      <div className="relative flex h-64 items-center justify-center">
        <svg viewBox="0 0 340 270" className="h-full w-full">
          <circle
            cx="170"
            cy="135"
            r="40"
            fill="#f59e0b"
            fillOpacity="0.2"
            stroke="#f59e0b"
            strokeWidth="2"
          />
          <text
            x="170"
            y="139"
            textAnchor="middle"
            className="fill-amber-200 text-xs font-bold"
          >
            OWL 2 KG
          </text>
          {aspects.map((a, idx) => {
            const angle = (idx / aspects.length) * Math.PI * 2 + progress * 1.5;
            const x = 170 + Math.cos(angle) * 108;
            const y = 135 + Math.sin(angle) * 92;
            const show = progress > idx * 0.08;
            return (
              <g key={a.label} opacity={show ? 1 : 0.15} className="transition-opacity duration-500">
                <line
                  x1="170"
                  y1="135"
                  x2={x}
                  y2={y}
                  stroke={a.color}
                  strokeWidth="1.5"
                  strokeOpacity="0.45"
                  strokeDasharray="4 4"
                />
                <rect
                  x={x - 44}
                  y={y - 14}
                  width="88"
                  height="28"
                  rx="14"
                  fill="#1c1917"
                  stroke={a.color}
                  strokeWidth="1.5"
                />
                <text
                  x={x}
                  y={y + 4}
                  textAnchor="middle"
                  className="fill-stone-100 text-[10px] font-bold"
                >
                  {a.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

function Scene2({ progress }: { progress: number }) {
  const steps = [
    { title: '7 Workbooks', sub: '203 sheets · 18,870 rows', cls: 'border-sky-500/40 bg-sky-950/30', txt: 'text-sky-300', at: 0.05 },
    { title: 'clean_dataset.py', sub: 'Unicode & ISO codes', cls: 'border-amber-500/40 bg-amber-950/30', txt: 'text-amber-300', at: 0.32 },
    { title: '1 Excluded', sub: 'Missing English name', cls: 'border-rose-500/40 bg-rose-950/30', txt: 'text-rose-300', at: 0.56 },
    { title: '18,869 Clean', sub: 'cleaned_scale.csv', cls: 'border-emerald-500/40 bg-emerald-950/30', txt: 'text-emerald-300', at: 0.76 },
  ];
  return (
    <div className="w-full max-w-4xl space-y-6">
      <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-amber-300 uppercase">
        <Database className="h-4 w-4" />
        SCALE Cultural Data Pipeline
      </div>
      <div className="grid gap-4 md:grid-cols-4">
        {steps.map((s, idx) => (
          <div
            key={s.title}
            className={`rounded-2xl border p-5 transition-all duration-500 ${s.cls} ${
              progress >= s.at ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-25'
            }`}
          >
            <div className={`font-mono-code text-xs font-bold ${s.txt}`}>Step {idx + 1}</div>
            <div className="mt-1.5 text-base font-bold text-stone-100">{s.title}</div>
            <div className="mt-1 text-xs text-stone-400">{s.sub}</div>
          </div>
        ))}
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-stone-800">
        <div
          className="h-full rounded-full bg-gradient-to-r from-amber-500 via-sky-400 to-emerald-400"
          style={{ width: `${Math.min(100, progress * 115)}%` }}
        />
      </div>
    </div>
  );
}

function Scene3({ progress }: { progress: number }) {
  const axioms = [
    { label: 'SharedArtifact (min 2 countries)', color: 'border-amber-500/50 bg-amber-500/15 text-amber-300', at: 0.42 },
    { label: 'AsianArtifact (intersection)', color: 'border-sky-500/50 bg-sky-500/15 text-sky-300', at: 0.58 },
    { label: 'NonSportsArtifact (complement)', color: 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300', at: 0.74 },
  ];
  return (
    <div className="w-full max-w-4xl space-y-8">
      <div className="grid gap-5 md:grid-cols-3">
        <div className="rounded-3xl border border-stone-800 bg-stone-900/80 p-6 text-center">
          <div className="font-mono-code text-4xl font-extrabold text-amber-400">21</div>
          <div className="mt-1 text-xs font-semibold text-stone-300">Named OWL Classes</div>
        </div>
        <div className="rounded-3xl border border-stone-800 bg-stone-900/80 p-6 text-center">
          <div className="font-mono-code text-4xl font-extrabold text-sky-400">9</div>
          <div className="mt-1 text-xs font-semibold text-stone-300">Object Properties</div>
        </div>
        <div className="rounded-3xl border border-stone-800 bg-stone-900/80 p-6 text-center">
          <div className="font-mono-code text-4xl font-extrabold text-emerald-400">8</div>
          <div className="mt-1 text-xs font-semibold text-stone-300">Datatype Properties</div>
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-3">
        {axioms.map((ax) => (
          <span
            key={ax.label}
            className={`rounded-full border px-4 py-2 text-xs font-bold transition-all duration-500 ${ax.color} ${
              progress >= ax.at ? 'scale-100 opacity-100' : 'scale-90 opacity-25'
            }`}
          >
            {ax.label}
          </span>
        ))}
      </div>
    </div>
  );
}

function Scene4({ progress }: { progress: number }) {
  const triples = Math.round(Math.min(1, progress * 1.35) * 190240);
  const artifacts = Math.round(Math.min(1, progress * 1.35) * 18823);
  return (
    <div className="grid w-full max-w-4xl items-center gap-8 md:grid-cols-2">
      <div className="space-y-4">
        <div className="rounded-2xl border border-stone-800 bg-stone-900/80 p-5">
          <div className="text-xs font-semibold text-stone-400">RDF Triples</div>
          <div className="font-mono-code text-4xl font-extrabold text-amber-400">
            {triples.toLocaleString()}
          </div>
        </div>
        <div className="rounded-2xl border border-stone-800 bg-stone-900/80 p-5">
          <div className="text-xs font-semibold text-stone-400">Cultural Artifacts</div>
          <div className="font-mono-code text-4xl font-extrabold text-emerald-400">
            {artifacts.toLocaleString()}
          </div>
        </div>
      </div>

      <div className="rounded-3xl border border-amber-500/40 bg-amber-950/20 p-7 text-center">
        <GitBranch className="mx-auto h-9 w-9 text-amber-400" />
        <div className="mt-3 text-xl font-extrabold text-stone-100">
          34 Shared Artifacts
        </div>
        <p className="mt-2 text-xs leading-relaxed text-stone-300">
          Identical dishes, clothing, and landmarks across countries are merged, with{' '}
          <strong className="text-amber-300">9,924</strong> native-language names preserved.
        </p>
      </div>
    </div>
  );
}

function Scene5({ progress }: { progress: number }) {
  const targets = [
    { name: 'Wikidata', sub: '29 countries · 27 artifacts', cls: 'border-amber-500/40 bg-amber-950/20 text-amber-300', at: 0.2 },
    { name: 'DBpedia', sub: '29 countries · 16 artifacts', cls: 'border-sky-500/40 bg-sky-950/20 text-sky-300', at: 0.45 },
    { name: 'GeoNames', sub: '29 country URIs', cls: 'border-emerald-500/40 bg-emerald-950/20 text-emerald-300', at: 0.7 },
  ];
  return (
    <div className="w-full max-w-4xl space-y-6 text-center">
      <div className="inline-flex items-center gap-2 rounded-full border border-purple-500/40 bg-purple-500/15 px-3.5 py-1 text-xs font-bold text-purple-300">
        <Link2 className="h-3.5 w-3.5" />
        Linked Open Data (owl:sameAs)
      </div>
      <div className="grid gap-5 md:grid-cols-3">
        {targets.map((t) => (
          <div
            key={t.name}
            className={`rounded-3xl border p-6 transition-all duration-500 ${t.cls} ${
              progress >= t.at ? 'scale-100 opacity-100' : 'scale-95 opacity-25'
            }`}
          >
            <div className="text-2xl font-extrabold">{t.name}</div>
            <div className="mt-2 text-xs font-medium text-stone-300">{t.sub}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Scene6({ progress }: { progress: number }) {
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
              className={`flex items-center justify-between rounded-2xl border px-4 py-3.5 transition-all duration-300 ${
                ok
                  ? 'border-emerald-500/50 bg-emerald-950/30 opacity-100'
                  : 'border-stone-800 bg-stone-900/40 opacity-35'
              }`}
            >
              <div>
                <div className="font-mono-code text-xs font-semibold text-stone-200">
                  ch:{c.name}
                </div>
                <div className="font-mono-code text-sm font-extrabold text-emerald-400">
                  {c.count} inferred
                </div>
              </div>
              <CheckCircle2 className="h-5 w-5 text-emerald-400" />
            </div>
          );
        })}
      </div>
      <div
        className={`flex items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-xs font-semibold transition-opacity duration-500 ${
          progress >= 0.85
            ? 'border-rose-500/50 bg-rose-950/30 text-rose-200 opacity-100'
            : 'border-stone-800 opacity-30'
        }`}
      >
        <AlertCircle className="h-4 w-4 text-rose-400" />
        2 negative test ontologies triggered expected HermiT inconsistencies.
      </div>
    </div>
  );
}

function Scene7({ progress }: { progress: number }) {
  const q = 'SELECT ?group (COUNT(?a) AS ?count) WHERE { ... }';
  const len = Math.floor(Math.min(1, progress * 2.2) * q.length);
  return (
    <div className="w-full max-w-4xl space-y-5">
      <div className="rounded-2xl border border-stone-800 bg-stone-900/90 p-4">
        <div className="mb-1.5 flex items-center gap-2 text-xs font-bold text-amber-300">
          <Terminal className="h-4 w-4" />
          12 Competency Queries (CQ01–CQ12)
        </div>
        <div className="font-mono-code text-xs font-medium text-emerald-300">
          {q.slice(0, len)}
          <span className="animate-pulse text-amber-400">|</span>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-stone-800 bg-stone-900/80 p-5">
          <div className="text-xs font-semibold text-stone-400">CQ12 Breakdown</div>
          <div className="mt-2 flex justify-between text-sm font-bold">
            <span className="text-amber-400">Sports: 5,800</span>
            <span className="text-emerald-400">Non-Sports: 13,023</span>
          </div>
          <div className="mt-2.5 flex h-3 overflow-hidden rounded-full bg-stone-800">
            <div className="bg-amber-500" style={{ width: '30.8%' }} />
            <div className="bg-emerald-500" style={{ width: '69.2%' }} />
          </div>
        </div>

        <div className="flex flex-col justify-center rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5 text-center">
          <div className="text-xl font-extrabold text-stone-50">
            Rabiah Ashraf & Emaan Swati
          </div>
          <div className="mt-1 text-xs font-semibold text-amber-300">
            AI311 Knowledge Representation · Fall 2026
          </div>
        </div>
      </div>
    </div>
  );
}
