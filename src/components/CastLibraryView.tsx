import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Image as ImageIcon, Maximize2, Users } from 'lucide-react';
import { getShotList, getWorldLibrary, renderContactSheetCanvas } from '../lib/toiRuntime';
import { getCastDisplayName } from '../lib/toiNames';

const EXPRESSIONS = [
  'neutral',
  'sad',
  'worried',
  'shock',
  'smile',
  'soft',
  'smirk',
  'angry',
  'scared',
  'sly',
];

const TURNAROUND_VIEWS = [
  { label: 'FRONT', yaw: 0, bodyYaw: 0 },
  { label: 'THREE-QUARTER', yaw: 0.56, bodyYaw: 0.45 },
  { label: 'SIDE', yaw: 1.48, bodyYaw: Math.PI / 2 },
  { label: 'BACK', yaw: Math.PI, bodyYaw: Math.PI },
];

const DOVVI_SWATCHES = [
  { name: 'Skin', hex: '#F8F3F8' },
  { name: 'Hair', hex: '#1F5CD6' },
  { name: 'Mustard', hex: '#E5A823' },
  { name: 'Teal', hex: '#1F8A8A' },
  { name: 'Charcoal', hex: '#33363F' },
  { name: 'Red', hex: '#D9483B' },
  { name: 'White', hex: '#FFFFFF' },
];

const SHEET_W = 1600;
const SHEET_H = 1140;

const REF_W = 1600;
const REF_H = 900;

export const CastLibraryView: React.FC = () => {
  const world = useMemo(() => getWorldLibrary(), []);
  const castKeys = useMemo(() => Object.keys(world.CAST || {}), [world]);

  const [selected, setSelected] = useState<string>('hero');
  const [exp, setExp] = useState<string>('neutral');
  const [yaw, setYaw] = useState<number>(0);
  const [bodyYaw, setBodyYaw] = useState<number>(0);
  const [syncBody, setSyncBody] = useState<boolean>(true);
  const [pitch, setPitch] = useState<number>(0);
  const [tilt, setTilt] = useState<number>(0);
  const [blush, setBlush] = useState<number>(0);
  const [tear, setTear] = useState<number>(0);
  const [blink, setBlink] = useState<number>(1);
  const [mouthOpen, setMouthOpen] = useState<number>(0);
  const [pack, setPack] = useState<boolean>(false);
  const [zoomImg, setZoomImg] = useState<string | null>(null);

  const testSheetRef = useRef<HTMLCanvasElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const refCastRef = useRef<HTMLCanvasElement | null>(null);
  const refAllCastRef = useRef<HTMLCanvasElement | null>(null);
  const refLookRef = useRef<HTMLCanvasElement | null>(null);
  const refSetsRef = useRef<HTMLCanvasElement | null>(null);
  const [lookReady, setLookReady] = useState<boolean>(false);
  const [setsReady, setSetsReady] = useState<boolean>(false);

  // Render the single Dovvi test sheet (front, 3/4, side, back + all 10 expressions)
  useEffect(() => {
    const cv = testSheetRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    const bg = '#ECE8F6';
    const border = '#D2CBE4';
    const ink = '#24055c';
    const muted = '#5d5478';

    ctx.clearRect(0, 0, SHEET_W, SHEET_H);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, SHEET_W, SHEET_H);

    // Header
    ctx.fillStyle = ink;
    ctx.font = '800 32px "Fira Sans", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('DOVVI', 56, 52);

    ctx.fillStyle = muted;
    ctx.font = '500 16px "Fira Sans", system-ui, sans-serif';
    ctx.fillText('Anime-style blue spiky hair · round whitish head · fingered hands — 4 views + 10 expressions', 178, 54);

    // Palette swatches (top right)
    let sx = SHEET_W - 56;
    ctx.font = '500 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    for (let i = DOVVI_SWATCHES.length - 1; i >= 0; i--) {
      const sw = DOVVI_SWATCHES[i];
      ctx.fillStyle = muted;
      ctx.fillText(sw.hex, sx, 54);
      const tw = ctx.measureText(sw.hex).width;
      ctx.fillStyle = sw.hex;
      ctx.beginPath();
      ctx.arc(sx - tw - 11, 53, 7, 0, Math.PI * 2);
      ctx.fill();
      if (sw.hex === '#FFFFFF') {
        ctx.strokeStyle = '#CFC8B8';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      sx -= tw + 36;
    }

    // Header rule
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(56, 88);
    ctx.lineTo(SHEET_W - 56, 88);
    ctx.stroke();

    // Row 1: Turnaround section label
    ctx.fillStyle = muted;
    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('TURNAROUND VIEWS', 56, 118);

    const viewCols = 4;
    const viewAreaX = 56;
    const viewAreaW = SHEET_W - 112;
    const colW = viewAreaW / viewCols;
    const groundY = 536;
    const figScale = 0.415;

    TURNAROUND_VIEWS.forEach((v, idx) => {
      const cx = viewAreaX + colW * idx + colW / 2;

      if (idx > 0) {
        ctx.strokeStyle = border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(viewAreaX + colW * idx, 140);
        ctx.lineTo(viewAreaX + colW * idx, 582);
        ctx.stroke();
      }

      const sg = ctx.createRadialGradient(cx, groundY + 2, 6, cx, groundY + 2, 78);
      sg.addColorStop(0, 'rgba(36, 5, 92, 0.2)');
      sg.addColorStop(1, 'rgba(36, 5, 92, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.ellipse(cx, groundY + 2, 78, 13, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(cx, groundY);
      ctx.scale(figScale, figScale);
      world.C.figure(
        ctx,
        'hero',
        {
          exp: 'neutral',
          yaw: v.yaw,
          bodyYaw: v.bodyYaw,
          blink: 1,
          blush: 0,
        },
        figScale
      );
      ctx.restore();

      ctx.fillStyle = ink;
      ctx.font = '700 14px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(v.label, cx, 574);
    });

    // Divider between Turnaround and Expressions
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(56, 608);
    ctx.lineTo(SHEET_W - 56, 608);
    ctx.stroke();

    // Row 2 & 3: All 10 Expressions
    ctx.fillStyle = muted;
    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('ALL 10 EXPRESSIONS', 56, 640);

    const gridX = 56;
    const gridY = 664;
    const gridCols = 5;
    const cellGap = 16;
    const cellW = (SHEET_W - 112 - cellGap * (gridCols - 1)) / gridCols;
    const cellH = 204;
    const bustScale = 0.36;

    EXPRESSIONS.forEach((e, idx) => {
      const col = idx % gridCols;
      const row = Math.floor(idx / gridCols);
      const x = gridX + col * (cellW + cellGap);
      const y = gridY + row * (cellH + cellGap);
      const cx = x + cellW / 2;

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(x, y, cellW, cellH, 12);
      ctx.fill();
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x + 2, y + 2, cellW - 4, cellH - 36, 10);
      ctx.clip();

      const bustY = y + 104 + 662 * bustScale;
      const exprBlush = e === 'soft' ? 0.6 : e === 'smile' ? 0.35 : e === 'worried' ? 0.2 : 0;
      ctx.translate(cx, bustY);
      ctx.scale(bustScale, bustScale);
      world.C.figure(
        ctx,
        'hero',
        {
          exp: e,
          yaw: 0,
          bodyYaw: 0,
          blink: 1,
          blush: exprBlush,
        },
        bustScale
      );
      ctx.restore();

      ctx.fillStyle = ink;
      ctx.font = '700 13px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(e, cx, y + cellH - 18);
    });
  }, [world]);

  // Live Reference Sheet 1: Dovvi & Core Cast Model Sheet (replaces static cast.png)
  useEffect(() => {
    const cv = refCastRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#e4d7c4';
    ctx.fillRect(0, 0, REF_W, REF_H);

    const drawFig = (who: string, x: number, y: number, s: number, pose: Record<string, any>) => {
      if (!world.CAST?.[who]) return;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(s, s);
      try {
        world.C.figure(ctx, who, pose, s);
      } catch {
        // skip unsupported prop
      }
      ctx.restore();
    };

    // Top row: Dovvi (front, 3/4, side, back) + Marcus (front, side, back)
    drawFig('hero', 140, 442, 0.44, { exp: 'sad', yaw: 0, bodyYaw: 0 });
    drawFig('hero', 360, 442, 0.44, { exp: 'smile', yaw: 0.52, bodyYaw: 0.45, armR: { hand: [165, -455], pose: 'open' } });
    drawFig('hero', 575, 442, 0.44, { exp: 'neutral', yaw: 1.48, bodyYaw: Math.PI / 2 });
    drawFig('hero', 790, 442, 0.44, { exp: 'neutral', yaw: Math.PI, bodyYaw: Math.PI });

    drawFig('kabir', 1030, 446, 0.365, { exp: 'smirk', yaw: 0, bodyYaw: 0 });
    drawFig('kabir', 1245, 446, 0.365, { exp: 'angry', yaw: 1.48, bodyYaw: Math.PI / 2 });
    drawFig('kabir', 1455, 446, 0.365, { exp: 'neutral', yaw: Math.PI, bodyYaw: Math.PI });

    // Bottom row: core school cast
    const row2: [string, string, number][] = [
      ['meera', 'shock', 0.35],
      ['zoya', 'sad', 0.35],
      ['arjun', 'sly', 0.35],
      ['dev', 'worried', 0.35],
      ['sana', 'neutral', 0.35],
      ['rohan', 'smile', 0.35],
    ];
    row2.forEach(([who, e, s], i) => {
      drawFig(who, 118 + i * 172, 868, s, { exp: e, yaw: i === 0 ? 0.35 : i === 5 ? -0.35 : 0 });
    });

    // Big smiling Dovvi close-up bust (bottom right)
    ctx.save();
    ctx.beginPath();
    ctx.rect(1090, 470, 510, 430);
    ctx.clip();
    drawFig('hero', 1365, 1345, 1.0, { exp: 'smile', yaw: 0.14, bodyYaw: 0.1, blush: 0.35 });
    ctx.restore();
  }, [world]);

  // Live Reference Sheet 3: Full 24-Character Library Cast (replaces static library-cast.jpg)
  useEffect(() => {
    const cv = refAllCastRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#e4d7c4';
    ctx.fillRect(0, 0, REF_W, REF_H);

    const orderedKeys = [
      'hero', 'naya', 'maa', 'papa', 'nani', 'tinni', 'tmum', 'miss', 'sir', 'bhaiya', 'guard', 'uncle',
      'didi', 'sci', 'king', 'rani', 'debt', 'kabir', 'meera', 'zoya', 'arjun', 'dev', 'sana', 'rohan',
    ].filter((k) => world.CAST?.[k]);
    const extraKeys = Object.keys(world.CAST || {}).filter((k) => !orderedKeys.includes(k));
    const allKeys = [...orderedKeys, ...extraKeys].slice(0, 24);

    const cols = 12;
    const colW = (REF_W - 40) / cols;

    allKeys.forEach((key, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const cx = 20 + col * colW + colW / 2;
      const footY = row === 0 ? 390 : 830;
      const body = world.CAST[key]?.body;
      const s = body === 'tall' ? 0.27 : body === 'hero' ? 0.31 : 0.3;

      ctx.save();
      ctx.translate(cx, footY);
      ctx.scale(s, s);
      try {
        world.C.figure(ctx, key, { exp: 'neutral', yaw: 0, bodyYaw: 0 }, s);
      } catch {
        // skip
      }
      ctx.restore();

      ctx.fillStyle = '#24055c';
      ctx.font = '700 13px "Fira Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(getCastDisplayName(key), cx, footY + 26);
    });
  }, [world]);

  // Live Reference Sheets 2 & 4: Look & Lighting + Sets Library (deferred slightly so initial paint stays instant)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      // Sheet 2: Look & Lighting from demo_mann_ki_awaaz (featuring Dovvi)
      try {
        const shots = getShotList('demo_mann_ki_awaaz');
        const step = Math.max(1, shots.length / 12);
        const times = Array.from({ length: Math.min(12, shots.length) }, (_, i) => {
          const s = shots[Math.min(shots.length - 1, Math.floor(i * step))];
          return s.start + Math.min(s.duration * 0.55, 1.2);
        });
        const rendered = renderContactSheetCanvas('demo_mann_ki_awaaz', times, 4, 400, 225);
        const cv = refLookRef.current;
        if (cv) {
          const ctx = cv.getContext('2d');
          ctx?.clearRect(0, 0, cv.width, cv.height);
          ctx?.drawImage(rendered, 0, 0, cv.width, cv.height);
          setLookReady(true);
        }
      } catch {
        // ignore
      }

      // Sheet 4: Perspective Sets Library from example_mind_reader (featuring Dovvi)
      try {
        const shots = getShotList('example_mind_reader');
        const pickedIndices = [0, 3, 7, 12, 18, 25, 31, 38, 45, 52, 60, 66].map((i) =>
          Math.min(shots.length - 1, i)
        );
        const times = pickedIndices.map((idx) => {
          const s = shots[idx];
          return s.start + Math.min(s.duration * 0.5, 1.0);
        });
        const rendered = renderContactSheetCanvas('example_mind_reader', times, 4, 400, 225);
        const cv = refSetsRef.current;
        if (cv) {
          const ctx = cv.getContext('2d');
          ctx?.clearRect(0, 0, cv.width, cv.height);
          ctx?.drawImage(rendered, 0, 0, cv.width, cv.height);
          setSetsReady(true);
        }
      } catch {
        // ignore
      }
    }, 80);

    return () => window.clearTimeout(timer);
  }, []);

  // Render interactive single-character rig tester
  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, cv.width, cv.height);
    const g = ctx.createRadialGradient(cv.width / 2, cv.height - 76, 8, cv.width / 2, cv.height - 76, 150);
    g.addColorStop(0, 'rgba(36, 5, 92, 0.18)');
    g.addColorStop(1, 'rgba(36, 5, 92, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(cv.width / 2, cv.height - 76, 145, 24, 0, 0, Math.PI * 2);
    ctx.fill();

    const baseExp = world.C?.EXP?.[exp] || exp;
    const finalExp =
      mouthOpen > 0 && typeof baseExp === 'object' ? { ...baseExp, mo: mouthOpen } : exp;

    ctx.save();
    const scale = selected === 'hero' ? 0.65 : 0.6;
    ctx.translate(cv.width / 2, cv.height - 78);
    ctx.scale(scale, scale);
    try {
      world.C.figure(
        ctx,
        selected,
        {
          exp: finalExp,
          yaw,
          bodyYaw,
          pitch,
          tilt,
          blush,
          tear,
          blink,
          pack: pack ? 1 : 0,
        },
        scale
      );
    } catch {
      // ignore if a custom character needs extra props
    }
    ctx.restore();
  }, [world, selected, exp, yaw, bodyYaw, pitch, tilt, blush, tear, blink, mouthOpen, pack]);

  const charMeta = world.CAST?.[selected] || {};
  const displayName = getCastDisplayName(selected);

  const downloadCanvas = (cv: HTMLCanvasElement | null, filename: string) => {
    if (!cv) return;
    const a = document.createElement('a');
    a.download = filename;
    a.href = cv.toDataURL('image/png');
    a.click();
  };

  const openCanvasZoom = (cv: HTMLCanvasElement | null) => {
    if (!cv) return;
    setZoomImg(cv.toDataURL('image/png'));
  };

  const handleYawChange = (val: number) => {
    setYaw(val);
    if (syncBody) setBodyYaw(val);
  };

  return (
    <div className="space-y-8">
      {/* Dovvi Official Test Sheet */}
      <section className="rounded-2xl border border-white/10 bg-[#150f26] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-white/8 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-white">Dovvi — Test Sheet</h2>
            <p className="text-xs text-[#9a8ebc]">
              Front, three-quarter, side, and back views plus all 10 expressions (no video rendered yet).
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => openCanvasZoom(testSheetRef.current)}
              className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-medium text-[#d8d0ec] border border-white/10 flex items-center gap-1.5 transition"
            >
              <Maximize2 className="w-3.5 h-3.5" /> Zoom
            </button>
            <button
              onClick={() => downloadCanvas(testSheetRef.current, 'dovvi_test_sheet.png')}
              className="px-3 py-1.5 rounded-lg bg-[#0049cf] hover:bg-[#1960e5] text-xs font-semibold text-white flex items-center gap-1.5 transition"
            >
              <Download className="w-3.5 h-3.5" /> Download Sheet PNG
            </button>
          </div>
        </div>
        <div className="bg-[#dbd4eb] p-3 sm:p-5 flex justify-center">
          <canvas
            ref={testSheetRef}
            width={SHEET_W}
            height={SHEET_H}
            onClick={() => openCanvasZoom(testSheetRef.current)}
            className="w-full h-auto max-w-[1280px] rounded-xl shadow-lg cursor-zoom-in border border-black/10"
          />
        </div>
      </section>

      {/* Live Character Rig Tester */}
      <section className="grid grid-cols-1 lg:grid-cols-[440px_minmax(0,1fr)] gap-5">
        <div className="rounded-2xl border border-white/10 overflow-hidden bg-[#150f26] flex flex-col">
          <div className="cast-stage relative h-[520px] flex items-center justify-center">
            <canvas ref={canvasRef} width={640} height={740} className="w-full h-full object-contain" />
            <div className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-[#1E2340]/90 text-white text-xs font-semibold">
              {displayName}
            </div>
            <button
              onClick={() =>
                downloadCanvas(
                  canvasRef.current,
                  `cast_${displayName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${exp}.png`
                )
              }
              className="absolute top-3 right-3 px-2.5 py-1.5 rounded-md bg-[#1E2340]/90 hover:bg-[#0049cf] text-white text-xs font-medium flex items-center gap-1.5 transition"
            >
              <Download className="w-3.5 h-3.5" /> PNG
            </button>
          </div>
          <div className="px-4 py-3 border-t border-white/8 flex flex-wrap gap-3 text-[11px] font-mono-code text-[#b8add4]">
            <span>body: {charMeta.body === 'hero' ? 'lead' : charMeta.body || 'kid'}</span>
            <span>top: {charMeta.top === 'kurta' ? 'tunic' : charMeta.top || 'sweater'}</span>
            {charMeta.hair && <span>hair: {charMeta.hair}</span>}
            {charMeta.col && (
              <span className="flex items-center gap-1">
                <span className="w-3 h-3 rounded-sm border border-white/20" style={{ background: charMeta.col }} />
                {charMeta.col}
              </span>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#150f26] p-5 space-y-6">
          {/* Character picker */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Users className="w-4 h-4 text-[#49cbe8]" />
              Cast Library ({castKeys.length} live rigs)
            </div>
            <div className="flex flex-wrap gap-1.5">
              {castKeys.map((key) => {
                const col = world.CAST[key]?.col || '#49cbe8';
                const active = selected === key;
                return (
                  <button
                    key={key}
                    onClick={() => setSelected(key)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 border transition ${
                      active
                        ? 'bg-[#0049cf]/30 border-[#49cbe8] text-white'
                        : 'bg-white/[0.04] border-white/8 text-[#c9bee4] hover:bg-white/[0.08]'
                    }`}
                  >
                    <span className="w-2.5 h-2.5 rounded-full border border-white/30" style={{ background: col }} />
                    {getCastDisplayName(key)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Expression picker */}
          <div className="space-y-2.5">
            <h4 className="text-xs uppercase tracking-wider text-[#9a8ebc] font-semibold">Expression</h4>
            <div className="flex flex-wrap gap-1.5">
              {EXPRESSIONS.map((e) => (
                <button
                  key={e}
                  onClick={() => setExp(e)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono-code border transition ${
                    exp === e
                      ? 'bg-[#49cbe8]/20 border-[#49cbe8] text-[#9ee8f8]'
                      : 'bg-white/[0.04] border-white/8 text-[#b8add4] hover:bg-white/[0.08]'
                  }`}
                >
                  {e}
                </button>
              ))}
            </div>
          </div>

          {/* Turnaround quick presets */}
          <div className="space-y-2.5">
            <h4 className="text-xs uppercase tracking-wider text-[#9a8ebc] font-semibold">View Presets</h4>
            <div className="flex flex-wrap gap-1.5">
              {TURNAROUND_VIEWS.map((v) => (
                <button
                  key={v.label}
                  onClick={() => {
                    setYaw(v.yaw);
                    setBodyYaw(v.bodyYaw);
                  }}
                  className="px-3 py-1.5 rounded-lg text-xs font-mono-code border bg-white/[0.04] border-white/8 text-[#c9bee4] hover:bg-white/[0.08] transition"
                >
                  {v.label.toLowerCase()}
                </button>
              ))}
            </div>
          </div>

          {/* Pose sliders */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
            <Slider label="Head Yaw" value={yaw} min={-Math.PI} max={Math.PI} step={0.02} onChange={handleYawChange} />
            <Slider label="Body Yaw" value={bodyYaw} min={-Math.PI} max={Math.PI} step={0.02} onChange={setBodyYaw} />
            <Slider label="Head Pitch" value={pitch} min={-0.6} max={0.6} step={0.02} onChange={setPitch} />
            <Slider label="Head Tilt" value={tilt} min={-0.4} max={0.4} step={0.01} onChange={setTilt} />
            <Slider label="Eye Open (blink)" value={blink} min={0} max={1} step={0.05} onChange={setBlink} />
            <Slider label="Talking Mouth" value={mouthOpen} min={0} max={1} step={0.05} onChange={setMouthOpen} />
            <Slider label="Blush" value={blush} min={0} max={1} step={0.05} onChange={setBlush} />
            <Slider label="Tear" value={tear} min={0} max={1} step={0.05} onChange={setTear} />
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-white/8">
            <label className="flex items-center gap-2 text-xs text-[#d8d0ec] cursor-pointer">
              <input
                type="checkbox"
                checked={syncBody}
                onChange={(e) => setSyncBody(e.target.checked)}
                className="accent-[#49cbe8]"
              />
              Turn body with head
            </label>
            <label className="flex items-center gap-2 text-xs text-[#d8d0ec] cursor-pointer">
              <input
                type="checkbox"
                checked={pack}
                onChange={(e) => setPack(e.target.checked)}
                className="accent-[#49cbe8]"
              />
              Show backpack (Dovvi)
            </label>
            <button
              onClick={() => {
                setExp('neutral');
                setYaw(0);
                setBodyYaw(0);
                setPitch(0);
                setTilt(0);
                setBlush(0);
                setTear(0);
                setBlink(1);
                setMouthOpen(0);
                setPack(false);
              }}
              className="ml-auto px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-[#c9bee4] border border-white/10"
            >
              Reset Pose
            </button>
          </div>
        </div>
      </section>

      {/* Live Updated Reference Sheets (replacing all 4 old static sheets with Dovvi) */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <ImageIcon className="w-4 h-4 text-[#49cbe8]" />
          <h3 className="text-base font-semibold">Updated Reference Sheets (Live with Dovvi)</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <LiveRefCard
            title="Dovvi & Core Cast Model Sheet"
            desc="Updated live model sheet featuring Dovvi and the core school cast."
            canvasRef={refCastRef}
            width={REF_W}
            height={REF_H}
            onZoom={() => openCanvasZoom(refCastRef.current)}
            onDownload={() => downloadCanvas(refCastRef.current, 'dovvi_cast_sheet.png')}
          />
          <LiveRefCard
            title="Look & Lighting Reference"
            desc={lookReady ? 'Live lit frames with Dovvi showing ink weight, blur, and bloom.' : 'Rendering live frames...'}
            canvasRef={refLookRef}
            width={REF_W}
            height={REF_H}
            onZoom={() => openCanvasZoom(refLookRef.current)}
            onDownload={() => downloadCanvas(refLookRef.current, 'dovvi_look_sheet.png')}
          />
          <LiveRefCard
            title="Full Library Cast (24 Characters)"
            desc="All 24 characters rendered live with Dovvi and English names."
            canvasRef={refAllCastRef}
            width={REF_W}
            height={REF_H}
            onZoom={() => openCanvasZoom(refAllCastRef.current)}
            onDownload={() => downloadCanvas(refAllCastRef.current, 'dovvi_library_cast.png')}
          />
          <LiveRefCard
            title="Perspective Sets Library"
            desc={setsReady ? 'Classroom, kitchen, cafeteria, bus, rooftop, hall, and more with Dovvi.' : 'Rendering live sets...'}
            canvasRef={refSetsRef}
            width={REF_W}
            height={REF_H}
            onZoom={() => openCanvasZoom(refSetsRef.current)}
            onDownload={() => downloadCanvas(refSetsRef.current, 'dovvi_library_sets.png')}
          />
        </div>
      </section>

      {zoomImg && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-6 cursor-zoom-out"
          onClick={() => setZoomImg(null)}
        >
          <img src={zoomImg} alt="Sheet preview" className="max-w-full max-h-full rounded-xl shadow-2xl" />
        </div>
      )}
    </div>
  );
};

interface LiveRefCardProps {
  title: string;
  desc: string;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  width: number;
  height: number;
  onZoom: () => void;
  onDownload: () => void;
}

const LiveRefCard: React.FC<LiveRefCardProps> = ({
  title,
  desc,
  canvasRef,
  width,
  height,
  onZoom,
  onDownload,
}) => (
  <div className="group rounded-2xl border border-white/10 bg-[#150f26] overflow-hidden hover:border-[#49cbe8]/60 transition">
    <div className="aspect-video bg-[#0b0714] overflow-hidden relative">
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        onClick={onZoom}
        className="w-full h-full object-cover cursor-zoom-in group-hover:scale-[1.01] transition duration-300"
      />
      <button
        onClick={onDownload}
        className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-md bg-[#120d21]/85 hover:bg-[#0049cf] text-white text-[11px] font-medium flex items-center gap-1 transition"
      >
        <Download className="w-3 h-3" /> PNG
      </button>
    </div>
    <div className="px-4 py-3">
      <h4 className="text-sm font-semibold text-[#f3effc]">{title}</h4>
      <p className="text-xs text-[#9a8ebc] mt-0.5">{desc}</p>
    </div>
  </div>
);

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
}

const Slider: React.FC<SliderProps> = ({ label, value, min, max, step, onChange }) => (
  <label className="space-y-1.5 block">
    <div className="flex justify-between text-xs">
      <span className="text-[#c9bee4]">{label}</span>
      <span className="font-mono-code text-[#49cbe8]">{value.toFixed(2)}</span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-full accent-[#49cbe8] cursor-pointer"
    />
  </label>
);
