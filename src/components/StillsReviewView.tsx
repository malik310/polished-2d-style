import React, { useState } from 'react';
import { ExternalLink, Maximize2, Play, X } from 'lucide-react';

import type { ProjectId } from '../lib/toiRuntime';

type SceneGroup = 'flashback' | 'door' | 'hall_bed' | 'street_school' | 'clocks_tension' | 'finale';

interface StillItem {
  id: string;
  group: SceneGroup;
  title: string;
  timestamp: number;
  src: string;
  caption: string;
  projectId?: ProjectId;
}

const PART2_STILLS: StillItem[] = [
  {
    id: 'p2_01',
    group: 'door',
    title: '1 · Phone Party Photo (ECU · Gag #1)',
    timestamp: 6.95,
    src: '/assets/stills_part2/01_phone_photo_ecu.png',
    caption: 'Extreme close-up of Sam’s text sent 10s ago: silly crossed eyes, sprinkle frosting on his nose, goofy tongue, and red paper cup held cleanly.',
    projectId: 'rule_one_part2',
  },
  {
    id: 'p2_02',
    group: 'door',
    title: '2 · Whip Pan to Front Door',
    timestamp: 9.92,
    src: '/assets/stills_part2/02_whip_pan_door.png',
    caption: 'Fast cyan & gold motion-smear whip pan landing squarely on the front door with intact porch light underneath.',
    projectId: 'rule_one_part2',
  },
  {
    id: 'p2_03',
    group: 'door',
    title: '3 · “It Has No Face of Its Own” (Slow Push-In)',
    timestamp: 27.25,
    src: '/assets/stills_part2/03_mom_no_face.png',
    caption: 'Slow push-in on Mom as the sidelight turns deep violet behind her, warm orange lamp light balancing the room.',
    projectId: 'rule_one_part2',
  },
  {
    id: 'p2_04',
    group: 'hall_bed',
    title: '4 · Old Photo — Shaking Hands (CU)',
    timestamp: 49.6,
    src: '/assets/stills_part2/04_old_photo_hands.png',
    caption: 'Close-up of Mom’s trembling maroon cardigan cuffs gripping the bent Polaroid of two sisters holding hands, set against the dimmed living room.',
    projectId: 'rule_one_part2',
  },
  {
    id: 'p2_05',
    group: 'hall_bed',
    title: '5 · Old Photo — Two Sisters’ Faces (CU)',
    timestamp: 52.1,
    src: '/assets/stills_part2/05_old_photo_faces.png',
    caption: 'Earnest close-up of the two sisters with matching warm brown bobs, bows, and soulful eyes in front of a soft-focus suburban porch.',
    projectId: 'rule_one_part2',
  },
  {
    id: 'p2_06',
    group: 'clocks_tension',
    title: '6 · “She Does Not Have To” (ECU · Silence)',
    timestamp: 63.55,
    src: '/assets/stills_part2/06_mom_eyes_silence.png',
    caption: 'Extreme close-up of Mom’s sculpted round face, arched bangs, and glistening tear-filled indigo eyes held in dead silence.',
    projectId: 'rule_one_part2',
  },
  {
    id: 'p2_07',
    group: 'clocks_tension',
    title: '7 · “It Is Your Voice.” (Fast Zoom · Gag #2)',
    timestamp: 97.72,
    src: '/assets/stills_part2/07_your_voice_spikes.png',
    caption: 'Fast zoom with impact shake as Dovvi’s blue anime hair spikes shoot straight up against the glowing teal kitchen window.',
    projectId: 'rule_one_part2',
  },
  {
    id: 'p2_08',
    group: 'finale',
    title: '8 · Final Line & Comment Hook',
    timestamp: 116.4,
    src: '/assets/stills_part2/08_final_comment_hook.png',
    caption: 'Slow push from Mom’s eyes to Dovvi’s eyes with the violet Borrower still crying outside and editable “WHO WOULD YOU TRUST?” banner below their shoes.',
    projectId: 'rule_one_part2',
  },
];

const GROUPS: { id: SceneGroup; title: string; subtitle: string }[] = [
  {
    id: 'flashback',
    title: 'Soap Bubbles & Porch Flashback',
    subtitle: 'Shot 3 (both beats) · Fully rebuilt bathroom & suburban porch',
  },
  {
    id: 'door',
    title: 'Door Scene (New Brass Deadbolt & Lever)',
    subtitle: 'Shots 1, 2, 4, 5, 13, 15, 28 · Realistic lever handle & reach alignment',
  },
  {
    id: 'hall_bed',
    title: 'Hallways, Rules & Bedroom',
    subtitle: 'Shots 6, 7, 8, 11, 12 · Sconce hall, spotlight shadow, tucked-in bed & window knock',
  },
  {
    id: 'street_school',
    title: 'Party Street, Ages 6/10/13 & School Hall',
    subtitle: 'Shots 9, 10, 14 · Multi-house suburban street, walkway, sedan & locker corridor',
  },
  {
    id: 'clocks_tension',
    title: 'Clocks & Tension Close-Ups',
    subtitle: 'Shots 16–27 · Textured walls, connected shaking hands & outward friend wave',
  },
  {
    id: 'finale',
    title: 'Wrist Grab, Whisper & Finale',
    subtitle: 'Shots 29–31 · Clean grip ring, whisper close-up & unbroken porch light',
  },
];

const STILLS: StillItem[] = [
  // Soap bubbles & porch split
  {
    id: 'shot03',
    group: 'flashback',
    title: 'Shot 3a · Wash Your Hands (Dimmed Porch)',
    timestamp: 5.8,
    src: '/assets/stills/shot03_otherWash.png',
    caption: 'Sunlit tiled bathroom with gooseneck faucet, foam suds, 6 rising bubbles, and kid on step-stool reaching toward the sink. Right side uses a solid dim veil (no ghost figures).',
  },
  {
    id: 'shot03b',
    group: 'flashback',
    title: 'Shot 3b · Be Home on Time (Full Porch)',
    timestamp: 8.2,
    src: '/assets/stills/shot03b_otherTime.png',
    caption: 'Full yellow clapboard suburban house with pitched roof, chimney, dormer, shuttered window, brick steps, walkway, picket fence, trees, brass lever door handle, and 6:00 clock.',
  },

  // Door scene
  {
    id: 'shot01',
    group: 'door',
    title: 'Shot 1 · Intro & Living Room',
    timestamp: 1.2,
    src: '/assets/stills/shot01_intro.png',
    caption: 'Mom checks the brass deadbolt while Dovvi smirks foreground left in the layered living room.',
  },
  {
    id: 'shot02',
    group: 'door',
    title: 'Shot 2 · Mom Worried',
    timestamp: 3.5,
    src: '/assets/stills/shot02_momStrange.png',
    caption: 'Close-up of Mom anxiously looking toward the window with relaxed natural cardigan sleeves.',
  },
  {
    id: 'shot04',
    group: 'door',
    title: 'Shot 4 · Your Mom Has Rules',
    timestamp: 10.2,
    src: '/assets/stills/shot04_hasRules.png',
    caption: 'Clean smash cut with Dovvi shifted slightly left so the brass deadbolt & horizontal lever stay clearly visible. Random vertical bars removed.',
  },
  {
    id: 'shot05',
    group: 'door',
    title: 'Shot 5 · Rule 1 (No Door After 9)',
    timestamp: 12.9,
    src: '/assets/stills/shot05_rule1.png',
    caption: 'Rule 1 badge sits cleanly above the window rod as the brass deadbolt and lever glow red at 9:00.',
  },
  {
    id: 'shot13',
    group: 'door',
    title: 'Shot 13 · Tonight You Are Done',
    timestamp: 42.8,
    src: '/assets/stills/shot13_tonightDone.png',
    caption: 'Determined Dovvi stands beside the newly visible brass deadbolt and horizontal lever.',
  },
  {
    id: 'shot15',
    group: 'door',
    title: 'Shot 15 · Hand on the Lock (8:58)',
    timestamp: 47.65,
    src: '/assets/stills/shot15_handOnLock.png',
    caption: 'Dovvi’s right hand reaches directly onto the horizontal brass lever handle.',
  },
  {
    id: 'shot28',
    group: 'door',
    title: 'Shot 28 · Reaching for the Lock (9:00)',
    timestamp: 92.75,
    src: '/assets/stills/shot28_reachLock.png',
    caption: 'Smiling Dovvi reaches straight onto the horizontal brass lever as Mom steps in.',
  },

  // Hallways & bedroom
  {
    id: 'shot06',
    group: 'hall_bed',
    title: 'Shot 6 · Rule 2 (Unseen Voices)',
    timestamp: 17.4,
    src: '/assets/stills/shot06_rule2.png',
    caption: 'Dark upstairs hallway with glowing sconce lamp, wainscoting, console, bookshelf, runner rug, hinged door, sound arcs, and widened high-contrast badge.',
  },
  {
    id: 'shot07',
    group: 'hall_bed',
    title: 'Shot 7 · Rule 3 (Check Their Shadow)',
    timestamp: 20.8,
    src: '/assets/stills/shot07_rule3.png',
    caption: 'Physical overhead brass pendant casts a warm spotlight cone onto a friend with a missing dashed shadow outline.',
  },
  {
    id: 'shot08',
    group: 'hall_bed',
    title: 'Shot 8 · Rule 4 (Unseen Secret)',
    timestamp: 24.8,
    src: '/assets/stills/shot08_rule4.png',
    caption: 'Dovvi is tucked neatly under the folded sheet cuff and navy quilt in his bedroom. Random floating orb removed.',
  },
  {
    id: 'shot11',
    group: 'hall_bed',
    title: 'Shot 11a · Window Knock',
    timestamp: 36.6,
    src: '/assets/stills/shot11_windowKnock.png',
    caption: 'Friend taps outside the moonlit bedroom window with knock ripple on the glass.',
  },
  {
    id: 'shot11b',
    group: 'hall_bed',
    title: 'Shot 11b · Mom Pulls Dovvi Away',
    timestamp: 39.1,
    src: '/assets/stills/shot11b_windowPull.png',
    caption: 'Mom pulls Dovvi clear of the window while the friend waves naturally outside with downward elbow.',
  },
  {
    id: 'shot12',
    group: 'hall_bed',
    title: 'Shot 12 · Wanted to Disappear',
    timestamp: 40.9,
    src: '/assets/stills/shot12_disappear.png',
    caption: 'Moody dimmed bedroom close-up with Dovvi tearing up and blushing.',
  },

  // Party street & school
  {
    id: 'shot09',
    group: 'street_school',
    title: 'Shot 9a · Age 6 (Approved Living Room)',
    timestamp: 28.45,
    src: '/assets/stills/shot09_age6.png',
    caption: 'Young Dovvi points up-right beside Mom in the sunlit suburban living room.',
  },
  {
    id: 'shot09b',
    group: 'street_school',
    title: 'Shot 9b · Age 10 (Dining Room)',
    timestamp: 30.5,
    src: '/assets/stills/shot09b_age10.png',
    caption: 'Sunny dining room with breakfast table, pancakes, and milk tucked cleanly in the foreground corner (zero ankle overlap).',
  },
  {
    id: 'shot09c',
    group: 'street_school',
    title: 'Shot 9c · Age 13 (School Hall)',
    timestamp: 32.8,
    src: '/assets/stills/shot09c_age13.png',
    caption: 'American high-school steel locker corridor with overhead fluorescents, cork board, clock, and cleanly spaced classmates.',
  },
  {
    id: 'shot10',
    group: 'street_school',
    title: 'Shot 10 · Friends Laughed',
    timestamp: 34.9,
    src: '/assets/stills/shot10_laughed.png',
    caption: 'Four grounded laughing classmates spaced cleanly around embarrassed Dovvi.',
  },
  {
    id: 'shot14',
    group: 'street_school',
    title: 'Shot 14 · Party Three Streets Away',
    timestamp: 44.9,
    src: '/assets/stills/shot14_partyAway.png',
    caption: 'Three detailed suburban houses with pitched roofs, shutters, porches, picket fence walkway gap, string lights, streetlight, trees, detailed parked sedan, and walking friends.',
  },

  // Clocks & tension
  {
    id: 'shot16',
    group: 'clocks_tension',
    title: 'Shot 16 · Clock 8:58',
    timestamp: 49.3,
    src: '/assets/stills/shot16_clock858.png',
    caption: 'Wall clock close-up on textured striped wallpaper with crown molding, framed photos, and warm lamp wash.',
  },
  {
    id: 'shot17',
    group: 'clocks_tension',
    title: 'Shot 17 · Mom Behind You',
    timestamp: 52.0,
    src: '/assets/stills/shot17_momBehind.png',
    caption: 'Depth-of-field foreground Dovvi with Mom warning him using a smooth downward-elbow open gesture.',
  },
  {
    id: 'shot18',
    group: 'clocks_tension',
    title: 'Shot 18 · She Is Not Angry',
    timestamp: 56.2,
    src: '/assets/stills/shot18_notAngry.png',
    caption: 'Emotional close-up of Mom holding back tears in the dim entryway.',
  },
  {
    id: 'shot19',
    group: 'clocks_tension',
    title: 'Shot 19 · Her Hands Are Shaking',
    timestamp: 58.4,
    src: '/assets/stills/shot19_shakingHands.png',
    caption: 'Rebuilt close-up with real shoulder-connected cardigan sleeves, trembling clasped hands, and subtle vibration arcs.',
  },
  {
    id: 'shot20',
    group: 'clocks_tension',
    title: 'Shot 20 · Roll Your Eyes',
    timestamp: 60.0,
    src: '/assets/stills/shot20_rollEyes.png',
    caption: 'Dovvi smirks and rolls his eyes in front of the closed door.',
  },
  {
    id: 'shot21',
    group: 'clocks_tension',
    title: 'Shot 21 · Clock 8:59',
    timestamp: 64.2,
    src: '/assets/stills/shot21_clock859.png',
    caption: 'Minute hand snaps tightly to 8:59 against the dim living room wall.',
  },
  {
    id: 'shot22',
    group: 'clocks_tension',
    title: 'Shot 22 · Mom Can’t Tell You',
    timestamp: 69.5,
    src: '/assets/stills/shot22_momCant.png',
    caption: 'Close-up push-in on frightened Mom. Random dark floating ellipse removed.',
  },
  {
    id: 'shot23',
    group: 'clocks_tension',
    title: 'Shot 23 · Dovvi Laughs',
    timestamp: 73.2,
    src: '/assets/stills/shot23_dovviLaugh.png',
    caption: 'Dovvi laughs off her warning before the clock strikes nine.',
  },
  {
    id: 'shot24',
    group: 'clocks_tension',
    title: 'Shot 24 · Clock Strikes 9:00',
    timestamp: 77.6,
    src: '/assets/stills/shot24_clock900.png',
    caption: 'Dramatic shake and warm red glow as the wall clock hits 9:00.',
  },
  {
    id: 'shot25',
    group: 'clocks_tension',
    title: 'Shot 25 · Three Slow Knocks',
    timestamp: 81.8,
    src: '/assets/stills/shot25_firstKnock.png',
    caption: 'Impact ripples radiate directly from the wooden front door.',
  },
  {
    id: 'shot26',
    group: 'clocks_tension',
    title: 'Shot 26 · Mom Stops Breathing',
    timestamp: 83.2,
    src: '/assets/stills/shot26_momFreezes.png',
    caption: 'Tight horrified freeze-frame of Mom staring at the door.',
  },
  {
    id: 'shot27',
    group: 'clocks_tension',
    title: 'Shot 27 · Familiar Voice Outside',
    timestamp: 89.0,
    src: '/assets/stills/shot27_voiceDoor.png',
    caption: 'Warm voice waves emanate from the door with a joyful waving friend portrait (natural downward elbow).',
  },

  // Finale
  {
    id: 'shot29',
    group: 'finale',
    title: 'Shot 29 · Wrist Grab',
    timestamp: 93.9,
    src: '/assets/stills/shot29_wristGrab.png',
    caption: 'Mom catches Dovvi’s right wrist inside the impact ring with grounded shadows and zero clipping.',
  },
  {
    id: 'shot30',
    group: 'finale',
    title: 'Shot 30 · Whisper Four Words',
    timestamp: 98.2,
    src: '/assets/stills/shot30_whisper4.png',
    caption: 'Close-up in the darkened entryway as Mom whispers “Look under the door.”',
  },
  {
    id: 'shot31',
    group: 'finale',
    title: 'Shot 31 · Unbroken Porch Light',
    timestamp: 104.5,
    src: '/assets/stills/shot31_porchLine.png',
    caption: 'Low-angle finale showing raised door panels, brass kickplate, doormat, and a completely unbroken line of golden light.',
  },
];

interface StillsReviewViewProps {
  onJumpToTime: (time: number, projectId?: ProjectId) => void;
}

export function StillsReviewView({ onJumpToTime }: StillsReviewViewProps) {
  const [expanded, setExpanded] = useState<StillItem | null>(null);
  const [activeGroup, setActiveGroup] = useState<SceneGroup | 'all'>('all');
  const [partTab, setPartTab] = useState<'part2' | 'part1'>('part2');

  const visibleGroups =
    activeGroup === 'all' ? GROUPS : GROUPS.filter((g) => g.id === activeGroup);

  return (
    <div className="space-y-7">
      {/* Part 2 / Part 1 Review Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#150f26] border border-white/10 rounded-2xl p-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPartTab('part2')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition ${
              partTab === 'part2'
                ? 'bg-[#7c3aed] text-white shadow'
                : 'text-[#c9bee4] hover:bg-white/5 hover:text-white'
            }`}
          >
            Part 2 · Required Stills (8)
          </button>
          <button
            type="button"
            onClick={() => setPartTab('part1')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition ${
              partTab === 'part1'
                ? 'bg-[#0049cf] text-white shadow'
                : 'text-[#c9bee4] hover:bg-white/5 hover:text-white'
            }`}
          >
            Part 1 · Full Film &amp; Stills
          </button>
        </div>
        <span className="px-3 text-xs text-[#b2a6cf]">
          {partTab === 'part2'
            ? 'Rendered 1920×1080 · 30 fps · 1:56.9 MP4 ready'
            : 'Rendered 1920×1080 · 30 fps · 1:51 MP4 ready'}
        </span>
      </div>

      {partTab === 'part2' && (
        <section className="space-y-6">
          {/* Full Part 2 Film (116.9s / 1:56.9, 1920x1080 30fps) */}
          <div className="bg-[#150f26] border border-[#7c3aed]/50 rounded-2xl overflow-hidden shadow-xl">
            <div className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 border-b border-white/10">
              <div>
                <div className="flex items-center gap-2">
                  <Play className="w-4 h-4 text-[#c084fc]" />
                  <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-white">
                    Part 2 · “The Borrower” — Full Film (1:56.9)
                  </h2>
                </div>
                <p className="text-xs text-[#b2a6cf] mt-1">
                  1920×1080 · 30 fps · 3,507 frames · H.264 + AAC · Synced SFX, music &amp; dead silence before “She does not have to.” Load your voiceover in Player to export a voiced MP4.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href="/assets/rule_one_part2_full.mp4"
                  download="rule_one_part2_full.mp4"
                  className="px-3 py-1.5 rounded-lg bg-[#7c3aed] hover:bg-[#8b5cf6] text-xs font-semibold text-white transition"
                >
                  Download Part 2 MP4 (90 MB)
                </a>
                <button
                  type="button"
                  onClick={() => onJumpToTime(0, 'rule_one_part2')}
                  className="px-3 py-1.5 rounded-lg bg-[#1d1533] hover:bg-[#271c45] border border-white/15 text-xs font-semibold text-white inline-flex items-center gap-1.5 transition"
                >
                  Open in Player
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <div className="bg-black">
              <video
                controls
                playsInline
                preload="none"
                poster="/assets/stills_part2/08_final_comment_hook.png"
                src="/assets/rule_one_part2_full.mp4"
                className="w-full max-h-[560px] mx-auto block"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-3">
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
                Approved Required Shots (8)
              </h1>
              <p className="text-sm text-[#b2a6cf] mt-1">
                All 8 required frames at 1920×1080 verified for poppy color, living motion, two gags only, and Quality rules. Click any still to inspect full-size.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {PART2_STILLS.map((item) => (
              <article
                key={item.id}
                className="bg-[#150f26] border border-[#7c3aed]/35 rounded-2xl overflow-hidden flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => setExpanded(item)}
                  className="group relative aspect-video w-full bg-black overflow-hidden text-left"
                  title="Click to inspect full 1920x1080 frame"
                >
                  <img
                    src={item.src}
                    alt={item.title}
                    className="w-full h-full object-cover transition duration-200 group-hover:scale-[1.03]"
                  />
                  <span className="absolute top-2.5 right-2.5 p-1.5 rounded-lg bg-black/65 text-white/90 opacity-0 group-hover:opacity-100 transition">
                    <Maximize2 className="w-3.5 h-3.5" />
                  </span>
                  <span className="absolute bottom-2.5 left-2.5 px-2 py-0.5 rounded bg-black/75 text-[11px] font-mono text-[#ffd84d]">
                    {item.timestamp.toFixed(2)}s
                  </span>
                </button>

                <div className="p-3.5 flex-1 flex flex-col gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold text-white leading-snug">{item.title}</h3>
                    <button
                      type="button"
                      onClick={() => onJumpToTime(item.timestamp, 'rule_one_part2')}
                      className="shrink-0 inline-flex items-center gap-1 text-[11px] font-semibold text-[#5fe0f5] hover:text-white transition"
                    >
                      Open
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  </div>
                  <p className="text-xs leading-relaxed text-[#b2a6cf]">{item.caption}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {partTab === 'part1' && (<>
      {/* Full Part 1 Film (111.0s / 1:51, 1920x1080 30fps) */}
      <section className="bg-[#150f26] border border-[#49cbe8]/40 rounded-2xl overflow-hidden shadow-xl">
        <div className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 border-b border-white/10">
          <div>
            <div className="flex items-center gap-2">
              <Play className="w-4 h-4 text-[#5fe0f5]" />
              <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-white">
                Part 1 · Full Film (1:51 / 111.0s)
              </h2>
            </div>
            <p className="text-xs text-[#b2a6cf] mt-1">
              1920×1080 · 30 fps · 3,330 frames · H.264 + AAC · Synced SFX, music &amp; silence reveals. Load your voiceover in the Player tab to export a voiced MP4.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/assets/rule_one_part1_full.mp4"
              download="rule_one_part1_full.mp4"
              className="px-3 py-1.5 rounded-lg bg-[#0049cf] hover:bg-[#105ae3] text-xs font-semibold text-white transition"
            >
              Download Full MP4 (84 MB)
            </a>
            <a
              href="/assets/preview_first_knock_15s.mp4"
              download="rule_one_first_knock_preview_15s.mp4"
              className="px-3 py-1.5 rounded-lg bg-[#1d1533] hover:bg-[#271c45] border border-white/15 text-xs font-semibold text-[#d9d0ee] transition"
            >
              15s Knock Clip
            </a>
            <button
              type="button"
              onClick={() => onJumpToTime(0, 'rule_one')}
              className="px-3 py-1.5 rounded-lg bg-[#1d1533] hover:bg-[#271c45] border border-white/15 text-xs font-semibold text-white inline-flex items-center gap-1.5 transition"
            >
              Open in Player
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        <div className="bg-black">
          <video
            controls
            playsInline
            preload="none"
            poster="/assets/stills/shot01_intro.png"
            src="/assets/rule_one_part1_full.mp4"
            className="w-full max-h-[560px] mx-auto block"
          />
        </div>
      </section>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
            Full Stills Review — All 31 Shots Upgraded
          </h1>
          <p className="text-sm text-[#a89cc8] mt-1">
            35 rendered 1920×1080 frames audited against the Quality &amp; Retention rules.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setActiveGroup('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition border ${
              activeGroup === 'all'
                ? 'bg-[#0049cf] border-[#49cbe8]/60 text-white'
                : 'bg-[#150f26] border-white/10 text-[#c9bee4] hover:bg-white/5'
            }`}
          >
            All ({STILLS.length})
          </button>
          {GROUPS.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setActiveGroup(g.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition border ${
                activeGroup === g.id
                  ? 'bg-[#0049cf] border-[#49cbe8]/60 text-white'
                  : 'bg-[#150f26] border-white/10 text-[#c9bee4] hover:bg-white/5'
              }`}
            >
              {g.title.split(' (')[0].split(',')[0]}
            </button>
          ))}
        </div>
      </div>

      {visibleGroups.map((group) => {
        const items = STILLS.filter((s) => s.group === group.id);
        return (
          <section key={group.id} className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-white/10 pb-2.5">
              <h2 className="text-base sm:text-lg font-bold tracking-tight text-white">
                {group.title}
              </h2>
              <span className="text-xs text-[#a89cc8]">{group.subtitle}</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {items.map((item) => (
                <article
                  key={item.id}
                  className="bg-[#150f26] border border-white/10 rounded-2xl overflow-hidden flex flex-col"
                >
                  <button
                    type="button"
                    onClick={() => setExpanded(item)}
                    className="group relative aspect-video w-full bg-black overflow-hidden text-left"
                    title="Click to inspect full 1920x1080 frame"
                  >
                    <img
                      src={item.src}
                      alt={item.title}
                      className="w-full h-full object-cover transition duration-200 group-hover:scale-[1.02]"
                    />
                    <span className="absolute top-2.5 right-2.5 p-1.5 rounded-lg bg-black/65 text-white/90 opacity-0 group-hover:opacity-100 transition">
                      <Maximize2 className="w-3.5 h-3.5" />
                    </span>
                    <span className="absolute bottom-2.5 left-2.5 px-2 py-0.5 rounded bg-black/70 text-[11px] font-mono text-[#e7e1f7]">
                      {item.timestamp.toFixed(2)}s
                    </span>
                  </button>

                  <div className="p-3.5 flex-1 flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-white">{item.title}</h3>
                      <button
                        type="button"
                        onClick={() => onJumpToTime(item.timestamp, item.projectId || 'rule_one')}
                        className="shrink-0 inline-flex items-center gap-1 text-[11px] font-semibold text-[#5fe0f5] hover:text-white transition"
                      >
                        Open
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    </div>
                    <p className="text-xs leading-relaxed text-[#b2a6cf]">{item.caption}</p>
                  </div>
                </article>
              ))}
            </div>
          </section>
        );
      })}
      </>)}

      {expanded && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
          onClick={() => setExpanded(null)}
        >
          <div
            className="relative max-w-6xl w-full bg-[#150f26] border border-white/15 rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
              <div>
                <h3 className="text-sm font-bold text-white">{expanded.title}</h3>
                <p className="text-xs text-[#a89cc8] font-mono">
                  {expanded.timestamp.toFixed(2)}s · 1920×1080
                </p>
              </div>
              <button
                type="button"
                onClick={() => setExpanded(null)}
                aria-label="Close preview"
                className="p-1.5 rounded-lg text-[#a89cc8] hover:text-white hover:bg-white/10 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <img src={expanded.src} alt={expanded.title} className="w-full h-auto block bg-black" />
            <div className="px-4 py-3 border-t border-white/10 text-xs text-[#c7bddc] leading-relaxed">
              {expanded.caption}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
