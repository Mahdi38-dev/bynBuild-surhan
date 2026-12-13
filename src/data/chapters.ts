import type { Chapter, LevelDef } from "../types";

interface LevelSpec {
  title: string;
  subtitle: string;
  objective: string;
  mechanic: string;
  feature: LevelDef["feature"];
}

function makeLevels(chapter: number, specs: LevelSpec[], seedBase: number): LevelDef[] {
  return specs.map((spec, i) => ({
    id: `${chapter}-${i + 1}`,
    chapter,
    number: i + 1,
    title: spec.title,
    subtitle: spec.subtitle,
    objective: spec.objective,
    seed: seedBase + i * 977 + chapter * 131,
    width: 3120 + chapter * 90 + i * 220,
    mechanic: spec.mechanic,
    shrines: 2 + ((chapter + i) % 3),
    deviceLevel: Math.min(chapter, 6),
    feature: spec.feature,
  }));
}

export const chapters: Chapter[] = [
  {
    number: 1,
    title: "The Silent Forest",
    arabicTitle: "الغابة الصامتة",
    subtitle: "Where the birds forgot",
    arabicSubtitle: "حيث نسيت الطيور",
    description:
      "Mira wakes beneath trees that have held their breath for a decade. A repeating tone trembles through the roots — and something in the dark is listening.",
    arabicDescription:
      "تستيقظ ميرا تحت أشجار حبست أنفاسها منذ عقد. نغمة متكررة ترتجف عبر الجذور، وشيء في العتمة ينصت.",
    biome: "forest",
    art: "/images/ch1.jpg",
    palette: {
      skyTop: "#071c1d",
      skyMid: "#0b2b29",
      skyBottom: "#173b34",
      fog: "#568f86",
      silhouette: "#0b2422",
      mid: "#102f2a",
      ground: "#0a1c19",
      groundTop: "#25463a",
      accent: "#9bded1",
      amber: "#d39a5e",
      glow: "#78c9b9",
    },
    particles: "spores",
    weather: "fog",
    deviceAbility: "First Pulse",
    levels: makeLevels(
      1,
      [
        {
          title: "A Path Without Birds",
          subtitle: "The forest keeps its first secret quietly.",
          objective: "Awaken the resonance shrines and reach the gate.",
          mechanic: "Movement · Echo pulse",
          feature: "traverse",
        },
        {
          title: "The Listening Grove",
          subtitle: "Some paths exist only after they are heard.",
          objective: "Recover the hidden shard and open the resonance gate.",
          mechanic: "Hidden geometry · Memory shards",
          feature: "hidden",
        },
        {
          title: "Amber Under Moss",
          subtitle: "An old mechanism still remembers a warmer season.",
          objective: "Wake the stone relay and cross the shuttered gate.",
          mechanic: "Pressure latch · Sonic relay",
          feature: "gate",
        },
        {
          title: "The Hunter's Blind",
          subtitle: "Do not let the hollow things hear you.",
          objective: "Slip past the listeners and awaken three shrines.",
          mechanic: "Stealth · Crouching · Enemy avoidance",
          feature: "stealth",
        },
        {
          title: "The First Echo",
          subtitle: "The signal has a name, and it knows hers.",
          objective: "Cross the deep grove and enter the first resonance gate.",
          mechanic: "Echo pulse · Hidden bridge · Listeners",
          feature: "finale",
        },
      ],
      1463
    ),
  },
  {
    number: 2,
    title: "The Abandoned Factory",
    arabicTitle: "المصنع المهجور",
    subtitle: "Machines that stopped mid-breath",
    arabicSubtitle: "آلات توقفت في منتصف النفس",
    description:
      "Below the roots, iron lungs wait in flooded halls. The factory was built to bottle sound. Its last shift never went home.",
    arabicDescription:
      "تحت الجذور، تنتظر رئات حديدية في قاعات غارقة. بُني المصنع ليحتجز الصوت. آخر وردية فيه لم تعُد إلى البيت.",
    biome: "factory",
    art: "/images/ch2.jpg",
    palette: {
      skyTop: "#061720",
      skyMid: "#0a2730",
      skyBottom: "#133e42",
      fog: "#4f8b8c",
      silhouette: "#071d24",
      mid: "#0b2830",
      ground: "#0a1d22",
      groundTop: "#385050",
      accent: "#8bd7d6",
      amber: "#d97845",
      glow: "#6cc6c3",
    },
    particles: "rain",
    weather: "rain",
    deviceAbility: "Echo Sight",
    levels: makeLevels(
      2,
      [
        {
          title: "Rust and Rain",
          subtitle: "The downpour has no voice left to give.",
          objective: "Activate the auxiliary relay and descend through the turbine hall.",
          mechanic: "Echo pulse · Moving platform",
          feature: "traverse",
        },
        {
          title: "The Waterwheel",
          subtitle: "A wheel turns for no one.",
          objective: "Reveal the hidden catwalks and reach the lower floor.",
          mechanic: "Echo Sight · Hidden platforms · Ladders",
          feature: "hidden",
        },
        {
          title: "Steam Without Voice",
          subtitle: "Every valve holds a held breath.",
          objective: "Open the pressure gates without falling into the channels.",
          mechanic: "Pressure plate · Timed gate · Climbing",
          feature: "gate",
        },
        {
          title: "The Foreman's Shadow",
          subtitle: "Some workers never received the order to stop.",
          objective: "Cross the assembly line unseen and restore the final shrine.",
          mechanic: "Stealth · Sonic repulsion · Moving hazard",
          feature: "stealth",
        },
        {
          title: "Turbine Heart",
          subtitle: "The machine's pulse is almost Mira's own.",
          objective: "Wake the turbine and pass through the amber gate.",
          mechanic: "Relay chain · Moving platform · Listener",
          feature: "finale",
        },
      ],
      2761
    ),
  },
  {
    number: 3,
    title: "The Drowned City",
    arabicTitle: "المدينة الغارقة",
    subtitle: "Streets that forgot the sky",
    arabicSubtitle: "شوارع نسيت السماء",
    description:
      "Once, this city tuned itself like an instrument. Now its towers listen from beneath black water. The signal is stronger here.",
    arabicDescription:
      "ذات يوم، كانت هذه المدينة تدوزن نفسها كآلة موسيقية. الآن تنصت أبراجها من تحت ماء أسود. الإشارة أقوى هنا.",
    biome: "drowned",
    art: "/images/ch3.jpg",
    palette: {
      skyTop: "#041923",
      skyMid: "#082b39",
      skyBottom: "#0a4051",
      fog: "#4a94a0",
      silhouette: "#06202a",
      mid: "#0b303c",
      ground: "#092028",
      groundTop: "#2f5656",
      accent: "#88dfe2",
      amber: "#d6a562",
      glow: "#5fd0d4",
    },
    particles: "bubbles",
    weather: "underwater",
    deviceAbility: "Resonance",
    levels: makeLevels(
      3,
      [
        {
          title: "Below the Waterline",
          subtitle: "The city holds its breath beautifully.",
          objective: "Swim through the flooded arcade and wake the street shrine.",
          mechanic: "Swimming · Echo pulse · Air pockets",
          feature: "traverse",
        },
        {
          title: "Streets of Glass",
          subtitle: "The reflection remembers a different sky.",
          objective: "Find the path behind the reflection and recover the deep shard.",
          mechanic: "Hidden platforms · Swimming · Memory trace",
          feature: "hidden",
        },
        {
          title: "The Bell That Drowned",
          subtitle: "Its note still moves through the water.",
          objective: "Resonate the drowned bell and open the pressure gate.",
          mechanic: "Pressure plate · Sonic relay · Underwater gate",
          feature: "gate",
        },
        {
          title: "Air Pocket",
          subtitle: "The dark adapts when it hears you.",
          objective: "Avoid the deep listeners and restore the archive shrine.",
          mechanic: "Stealth · Crouching · Deep water",
          feature: "stealth",
        },
        {
          title: "The Drowned Archive",
          subtitle: "Every memory sinks eventually.",
          objective: "Recover the archive signal and leave through the resonance gate.",
          mechanic: "Multiple shrines · Hidden bridge · Listener",
          feature: "finale",
        },
      ],
      3907
    ),
  },
  {
    number: 4,
    title: "The Temple of Echoes",
    arabicTitle: "معبد الأصداء",
    subtitle: "A song carved in stone",
    arabicSubtitle: "أغنية منقوشة في الحجر",
    description:
      "The first people did not build a temple to a god. They built a room where sound could live after them. It has been waiting.",
    arabicDescription:
      "لم يبنِ الأوائل معبدًا لإله، بل غرفة يظل فيها الصوت بعدهم. وهو ينتظر.",
    biome: "temple",
    art: "/images/ch4.jpg",
    palette: {
      skyTop: "#0e1617",
      skyMid: "#1b2825",
      skyBottom: "#2e3a30",
      fog: "#779484",
      silhouette: "#101b1a",
      mid: "#21302a",
      ground: "#151e1a",
      groundTop: "#4a5645",
      accent: "#a8e0cb",
      amber: "#d6a25f",
      glow: "#8dd4bd",
    },
    particles: "dust",
    weather: "fog",
    deviceAbility: "Memory Trace",
    levels: makeLevels(
      4,
      [
        {
          title: "Threshold of Sound",
          subtitle: "The stones ring when they are believed.",
          objective: "Awaken the entry choir and align the sonic bridges.",
          mechanic: "Echo pulse · Tunable stone · Ladders",
          feature: "traverse",
        },
        {
          title: "The Choir Stones",
          subtitle: "Six voices, one unfinished chord.",
          objective: "Find every hidden chord stone and recover the temple memory.",
          mechanic: "Hidden geometry · Memory trace · Climbing",
          feature: "hidden",
        },
        {
          title: "Hall of Resonators",
          subtitle: "The temple weighs every footstep.",
          objective: "Balance the plates and carry the resonance across the hall.",
          mechanic: "Pressure plates · Gate lock · Sonic relay",
          feature: "gate",
        },
        {
          title: "A Frequency Remembered",
          subtitle: "Listeners kneel in the house of sound.",
          objective: "Cross the inner sanctum without waking the keepers.",
          mechanic: "Stealth · Harmonic stun · Crouching",
          feature: "stealth",
        },
        {
          title: "The Quiet Priest",
          subtitle: "He has held the final note for an age.",
          objective: "Awaken the high shrine and open the resonance gate.",
          mechanic: "Multiple shrines · Hidden path · Listener",
          feature: "finale",
        },
      ],
      5023
    ),
  },
  {
    number: 5,
    title: "The Last Station",
    arabicTitle: "المحطة الأخيرة",
    subtitle: "No departure remains",
    arabicSubtitle: "لم تبقَ أي رحلة",
    description:
      "A railway built to carry the city's voices below the earth. One platform still glows. One train never left. One name is written on every ticket.",
    arabicDescription:
      "سكة حديد بنيت لتحمل أصوات المدينة تحت الأرض. رصيف واحد ما زال يتوهج. قطار واحد لم يرحل. وعلى كل تذكرة اسم واحد.",
    biome: "station",
    art: "/images/ch5.jpg",
    palette: {
      skyTop: "#07111a",
      skyMid: "#101f2a",
      skyBottom: "#1c3038",
      fog: "#54747c",
      silhouette: "#0a151c",
      mid: "#12232c",
      ground: "#0e181d",
      groundTop: "#31464a",
      accent: "#9dd3d1",
      amber: "#e6a35f",
      glow: "#78c4c2",
    },
    particles: "dust",
    weather: "fog",
    deviceAbility: "Harmonics",
    levels: makeLevels(
      5,
      [
        {
          title: "Last Departure",
          subtitle: "The clock stopped one minute before dawn.",
          objective: "Restore the platform signal and cross the empty tracks.",
          mechanic: "Moving platforms · Echo pulse · Timed gate",
          feature: "traverse",
        },
        {
          title: "The Empty Platform",
          subtitle: "Every arrival has already happened.",
          objective: "Find the hidden lost luggage and the memory inside.",
          mechanic: "Echo Sight · Hidden geometry · Ladders",
          feature: "hidden",
        },
        {
          title: "Signals in the Dark",
          subtitle: "Something rides between the stations.",
          objective: "Avoid the tunnel listener and reach the conductor's mechanism.",
          mechanic: "Stealth · Enemy avoidance · Pressure gate",
          feature: "stealth",
        },
        {
          title: "The Conductor's Key",
          subtitle: "Permission to go below.",
          objective: "Turn the three relays and lower the maintenance bridge.",
          mechanic: "Relay chain · Moving platform · Hidden path",
          feature: "gate",
        },
        {
          title: "One-Way Ticket",
          subtitle: "The train was never taking anyone home.",
          objective: "Awaken the final platform shrines and board the descent.",
          mechanic: "Multiple shrines · Listener · Resonance gate",
          feature: "finale",
        },
      ],
      6181
    ),
  },
  {
    number: 6,
    title: "The Memory Caves",
    arabicTitle: "كهوف الذاكرة",
    subtitle: "What the stone kept",
    arabicSubtitle: "ما احتفظ به الحجر",
    description:
      "The signal's origin is a cave that grows memories on its walls. Mira sees the day of the Great Silence — and her own face among the witnesses.",
    arabicDescription:
      "أصل الإشارة كهف تنمو الذكريات على جدرانه. ترى ميرا يوم الصمت الكبير، وترى وجهها بين الشهود.",
    biome: "caves",
    art: "/images/ch6.jpg",
    palette: {
      skyTop: "#0a0b18",
      skyMid: "#14152a",
      skyBottom: "#202c3d",
      fog: "#5b7391",
      silhouette: "#0b0d18",
      mid: "#151c2d",
      ground: "#0d1019",
      groundTop: "#313c4d",
      accent: "#a8c6ea",
      amber: "#df995d",
      glow: "#7ea8d8",
    },
    particles: "motes",
    weather: "clear",
    deviceAbility: "The Chorus",
    levels: makeLevels(
      6,
      [
        {
          title: "First Memory",
          subtitle: "The walls dream in someone else's hand.",
          objective: "Follow the painted echoes and recover the first memory.",
          mechanic: "Memory traces · Hidden platforms · Echo pulse",
          feature: "traverse",
        },
        {
          title: "Faces in the Stone",
          subtitle: "She knows none of them. They all know her.",
          objective: "Recover the lost shards without falling through the false floor.",
          mechanic: "Hidden geometry · Unstable floor · Memory trace",
          feature: "hidden",
        },
        {
          title: "The Day of Silence",
          subtitle: "A door that should never have opened.",
          objective: "Relive the memory and restore the broken resonance chain.",
          mechanic: "Echo puzzle · Gate lock · Silence zone",
          feature: "gate",
        },
        {
          title: "Echoes of Her Voice",
          subtitle: "The listener has her mother's shape.",
          objective: "Pass the memory keeper and recover the impossible shard.",
          mechanic: "Stealth · Harmonic stun · Crouching",
          feature: "stealth",
        },
        {
          title: "What the Cave Kept",
          subtitle: "The truth is smaller than the silence.",
          objective: "Wake the memory gate and descend toward the heart.",
          mechanic: "Multiple shrines · Hidden bridge · Listener",
          feature: "finale",
        },
      ],
      7349
    ),
  },
  {
    number: 7,
    title: "The Heart of Silence",
    arabicTitle: "قلب الصمت",
    subtitle: "The machine that unmade sound",
    arabicSubtitle: "الآلة التي ألغت الصوت",
    description:
      "Beneath everything waits the Sable Choir, a machine that did not steal the world's voice. It was asked to. Mira must decide who gets to remember why.",
    arabicDescription:
      "تحت كل شيء تنتظر جوقة السكون، آلة لم تسرق صوت العالم، بل طُلب منها ذلك. على ميرا أن تقرر من يحقّ له تذكّر السبب.",
    biome: "heart",
    art: "/images/ch7.jpg",
    palette: {
      skyTop: "#150c10",
      skyMid: "#211218",
      skyBottom: "#38201f",
      fog: "#8f635e",
      silhouette: "#140b0d",
      mid: "#2a1718",
      ground: "#19100f",
      groundTop: "#503a31",
      accent: "#f0b786",
      amber: "#f09a54",
      glow: "#e4a46f",
    },
    particles: "embers",
    weather: "ash",
    deviceAbility: "The Chorus",
    levels: makeLevels(
      7,
      [
        {
          title: "The Unmaking",
          subtitle: "Every sound leaves a scar.",
          objective: "Cross the shattered cradle and restore the first ring.",
          mechanic: "Moving platforms · Harmonic pulse · High falls",
          feature: "traverse",
        },
        {
          title: "Rings of the Old Machine",
          subtitle: "Still turning. Still listening.",
          objective: "Awaken the outer rings and uncover the hidden machine shard.",
          mechanic: "Echo Sight · Hidden geometry · Relays",
          feature: "hidden",
        },
        {
          title: "The Last Pulse",
          subtitle: "The machine has been waiting for hers.",
          objective: "Resonate the three counterweights and unlock the inner ring.",
          mechanic: "Pressure plates · Sonic relay · Moving hazard",
          feature: "gate",
        },
        {
          title: "Mira's Choice",
          subtitle: "No one can make it for her.",
          objective: "Reach the heart without yielding to the hollow chorus.",
          mechanic: "Stealth · Harmonics · Closing gates",
          feature: "stealth",
        },
        {
          title: "Heart of Silence",
          subtitle: "The first note of a new world.",
          objective: "Open the Heart and step into what waits beyond.",
          mechanic: "Multiple shrines · Resonance gate · The Chorus",
          feature: "finale",
        },
      ],
      8507
    ),
  },
  {
    number: 8,
    title: "Beyond the Silence",
    arabicTitle: "ما وراء الصمت",
    subtitle: "A world that might listen again",
    arabicSubtitle: "عالم قد ينصت مجددًا",
    description:
      "The way out is not a tunnel but a question. What does a world sound like when no one is left to remember quiet? The three silences wait at the shore.",
    arabicDescription:
      "المخرج ليس نفقًا بل سؤال. كيف يبدو عالم حين لا يبقى أحد ليتذكّر الهدوء؟ الصمتات الثلاث تنتظر عند الشاطئ.",
    biome: "beyond",
    art: "/images/ch8.jpg",
    palette: {
      skyTop: "#5e777a",
      skyMid: "#8b9b92",
      skyBottom: "#c6bca2",
      fog: "#b6c4ba",
      silhouette: "#44575a",
      mid: "#697c76",
      ground: "#3b4b46",
      groundTop: "#879379",
      accent: "#e2f1e8",
      amber: "#f4d39c",
      glow: "#d5eee3",
    },
    particles: "motes",
    weather: "clear",
    deviceAbility: "The Chorus",
    levels: makeLevels(
      8,
      [
        {
          title: "Ash and Light",
          subtitle: "The first open sky in fourteen years.",
          objective: "Cross the shore and let the device hear the horizon.",
          mechanic: "Echo pulse · Wide platforms · The Chorus",
          feature: "traverse",
        },
        {
          title: "The Quiet Sea",
          subtitle: "Water remembers every reflection.",
          objective: "Walk on the remembered surface and recover what sank.",
          mechanic: "Hidden geometry · Swimming · Memory trace",
          feature: "hidden",
        },
        {
          title: "A World Listening",
          subtitle: "She is not alone at the edge.",
          objective: "Awaken the shore relays without waking the last listener.",
          mechanic: "Relay puzzle · Stealth · Timed gate",
          feature: "gate",
        },
        {
          title: "The Three Silences",
          subtitle: "Every answer begins as a choice.",
          objective: "Reach the final shore with every shrine awakened.",
          mechanic: "Multiple shrines · Harmonics · Final listener",
          feature: "stealth",
        },
        {
          title: "Beyond the Silence",
          subtitle: "The world is waiting for her to breathe.",
          objective: "Awaken the resonant crown and choose the final silence.",
          mechanic: "Final trial · Hidden bridge · Three endings",
          feature: "finale",
        },
      ],
      9629
    ),
  },
];

export const allLevels = chapters.flatMap((chapter) => chapter.levels);
export const totalShards = allLevels.length * 3;

export function getChapter(number: number): Chapter {
  return chapters[Math.min(Math.max(number - 1, 0), chapters.length - 1)];
}

export function getLevel(chapter: number, level: number): LevelDef {
  const ch = getChapter(chapter);
  return ch.levels[Math.min(Math.max(level - 1, 0), ch.levels.length - 1)];
}

export function levelKey(chapter: number, level: number): string {
  return `${chapter}-${level}`;
}

export const abilityNamesList = [
  "First Pulse",
  "Echo Sight",
  "Resonance",
  "Memory Trace",
  "Harmonics",
  "The Chorus",
] as const;
