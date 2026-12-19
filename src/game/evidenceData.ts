import { EvidenceItemDef } from './types';

export const EVIDENCE_CATALOG: EvidenceItemDef[] = [
  // DIARIES
  {
    id: 'ev_diary_landlord',
    kind: 'diary',
    title: "Deshmukh's Secret Ledger",
    subtitle: 'Private Diary · November 1964',
    location: 'Hidden Study Archive Vault',
    body: 'I sealed Dr. Kulkarni behind the eastern study bookcase after the well water turned black. She still knocks from beneath the cellar stairs at 2:13 AM. Do not turn on the bathroom taps or look behind you in the glass.',
  },
  {
    id: 'ev_diary_widow',
    kind: 'diary',
    title: "Kaveri's Torn Diary",
    subtitle: 'Water-Stained Journal · Master Bedroom',
    location: 'Master Bedroom',
    body: 'They locked my wedding bangles inside the cellar stone passage and told the village the plague took me. When the monsoon fills the basement, the iron door to the doctor’s ward stays submerged—only the pump outside can lower it.',
  },
  {
    id: 'ev_diary_village',
    kind: 'diary',
    title: 'Headman Patil’s Final Entry',
    subtitle: 'Village Ledger · House No. 4',
    location: 'Abandoned Village House',
    body: 'Everyone boarded the midnight bus—or tried to. The engine stalled by the Crossroads. I left the Estate Sedan keys inside the schoolhouse before the fog swallowed the streetlamps.',
  },

  // PHOTOGRAPHS
  {
    id: 'ev_photo_family',
    kind: 'photograph',
    title: '1958 Haveli Family Portrait',
    subtitle: 'Silver Gelatin Print · Darbar Living Room',
    location: 'Darbar Living Room',
    body: 'Seven faces stand on the Wada veranda. Behind the pillar, an eighth tall figure with white eyes is blurred into the doorway—scratched over in red ink with "HOUSE NO. 13".',
  },
  {
    id: 'ev_photo_ritual',
    kind: 'photograph',
    title: 'Charred Yantra Ceremony Photo',
    subtitle: 'Burned Snapshot · Upper Gallery',
    location: 'Upper Gallery',
    body: 'Brass lamps encircle a copper Yantra plate deep beneath the cellar. Handwritten on the back: "Eight witnesses and the Copper Seal at the Altar will end her tether forever."',
  },
  {
    id: 'ev_photo_ward',
    kind: 'photograph',
    title: 'Subterranean Quarantine Photo',
    subtitle: 'Medical Archive Print · Underground Hospital',
    location: 'Secret Underground Hospital',
    body: 'Rows of iron cots below Wada No. 13. Steel pipes run overhead toward the Water Tank Generator outside the east wall.',
  },

  // NEWSPAPER CLUES
  {
    id: 'ev_news_disappearance',
    kind: 'newspaper',
    title: '1964 Lokmat Gazette Clipping',
    subtitle: '"13 Vanish Inside Wada No. 13 During Cyclone"',
    location: 'Main Foyer',
    body: 'Authorities sealed the highway past Wada No. 13 after rescue teams heard phone lines ringing inside the powerless mansion. A heavy sedan and river skiff remain unaccounted for.',
  },
  {
    id: 'ev_news_quarantine',
    kind: 'newspaper',
    title: 'District Flood & Quarantine Notice',
    subtitle: 'Municipal Circular · Kothar Storage',
    location: 'Kothar Storage Room',
    body: 'All lower vaults beneath Plot 13 are flooded up to 1.2 meters. Valve wheels #1 and #2 stay locked unless paired with the missing Cast-Iron Valve Wheel #3.',
  },
  {
    id: 'ev_news_bus',
    kind: 'newspaper',
    title: 'Route-13 Midnight Bus Bulletin',
    subtitle: 'Discontinued Transit Notice · Bus Stop',
    location: 'Village Bus Stop',
    body: 'Service suspended indefinitely past Wada Crossing. Residents wishing to flee by road should check the abandoned Estate Sedan battery and fuel tank.',
  },

  // AUDIO RECORDINGS
  {
    id: 'ev_tape_nightwatch',
    kind: 'audio_tape',
    title: 'Tape #1 — Watchman’s Patrol',
    subtitle: 'Microcassette · Study Desk',
    location: 'Study & Safe Alcove',
    body: '[STATIC] "...01:40 AM. Someone pulled the tilted crimson book on the Study shelf and the bookcase swung aside. I hear footsteps behind me in the hall, yet when I spin my torch around, nobody is there..."',
    audioToneSeed: 1,
  },
  {
    id: 'ev_tape_operator',
    kind: 'audio_tape',
    title: 'Tape #2 — CCTV Security Log',
    subtitle: 'Microcassette · Security Room',
    location: 'CCTV Security Room',
    body: '[HUMMING] "...Backup generator at the Water Tank powers all five security feeds and the basement drainage pump. Wait—CAM-02 just caught a silhouette staring directly up into the lens..."',
    audioToneSeed: 2,
  },
  {
    id: 'ev_tape_doctor',
    kind: 'audio_tape',
    title: 'Tape #3 — Dr. Kulkarni’s Confession',
    subtitle: 'Microcassette · Underground Hospital',
    location: 'Secret Underground Hospital',
    body: '[BREATHING] "...If you drained the cellar and found this ward, take the medical files and reach the underground canal dock or the sedan. Better yet—collect all truths and shatter the Yantra Altar..."',
    audioToneSeed: 3,
  },

  // MEDICAL RECORDS
  {
    id: 'ev_med_transfer',
    kind: 'medical_record',
    title: 'Cellar Ward Transfer Order',
    subtitle: 'Form M-13 · Dusty Attic',
    location: 'Dusty Attic',
    body: 'AUTHORIZED BY DESHMUKH: Transfer unrecorded patient to Lower Quarantine Wing beneath West Cellar Wall. Keep floodgate shut unless Generator #2 and 3 manifold valves are aligned.',
  },
  {
    id: 'ev_med_patient0',
    kind: 'medical_record',
    title: 'Patient #13 Clinical Chart',
    subtitle: 'Confidential File · Underground Hospital',
    location: 'Secret Underground Hospital',
    body: 'SUBJECT: Kaveri D. — Pulse absent for 14 hours yet eyes remain luminescent. Severe sensitivity to arc-voltage discharge (40kV+ Stun Gun).',
  },
  {
    id: 'ev_med_autopsy',
    kind: 'medical_record',
    title: 'Suppressed Toxicology Report',
    subtitle: 'Sealed Folder · Underground Hospital',
    location: 'Secret Underground Hospital',
    body: 'Heavy mercury & black silt traced to the subterranean canal behind the Yantra Chamber. A chained motorboat remains moored at the North Canal Dock—accessible only after draining the cellar.',
  },
];

export const EVIDENCE_BY_ID: Record<string, EvidenceItemDef> = Object.fromEntries(
  EVIDENCE_CATALOG.map((item) => [item.id, item])
);

export interface TelephoneCallScript {
  id: string;
  caller: string;
  transcript: string;
  clueHint: string;
}

export const TELEPHONE_CALLS: TelephoneCallScript[] = [
  {
    id: 'call_mirror_bookshelf',
    caller: 'Unknown Line (Static Interference)',
    transcript:
      '"Don’t turn your back to the bathroom mirrors... and check the tilted crimson book along the Study’s eastern shelf. Behind those oak shelves lies Deshmukh’s hidden archive."',
    clueHint: 'Study Shelf tilted crimson book opens the Secret Study Vault.',
  },
  {
    id: 'call_generator_drain',
    caller: 'Distorted Female Whisper',
    transcript:
      '"My feet are still underwater beneath the cellar... fix the exterior Backup Generator by the Water Tank, align all three basement pipe valves, and run the drainage pump."',
    clueHint: 'Backup Generator at Water Tank Yard powers the CCTV Room & Basement Pump.',
  },
  {
    id: 'call_hospital_village',
    caller: 'Dr. Kulkarni (Recorded Loop)',
    transcript:
      '"Once the cellar water drops, the West Steel Door opens into our underground hospital. Beyond the Outer Gate waits the Abandoned Village, a stalled sedan, and beneath the shrine waits a canal boat."',
    clueHint: 'Draining the Basement reveals the Underground Hospital & Boat Dock.',
  },
  {
    id: 'call_true_ending',
    caller: 'House No. 13 Line',
    transcript:
      '"Eight truths gathered from diaries, photos, newspapers, tapes, and medical files—plus the Copper Yantra Seal at the energized Ancestral Altar—will end House No. 13 forever."',
    clueHint: 'Collect >= 8 Evidence items + Restore Power + Use Copper Yantra Seal on Altar for True Ending.',
  },
];
