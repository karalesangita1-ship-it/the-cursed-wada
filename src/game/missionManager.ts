import { ItemId, MissionProgressSnapshot, MissionView, WellHudState } from './types';

export interface MissionFlags {
  inventory: (ItemId | null)[];
  collectedWorldItems: Set<string>;
  fusesInsertedCount: number;
  powerRestored: boolean;
  searchedDrawersCount: number;
  discoveredClues: string[];
  courtyardUnlocked: boolean;
  visitedCourtyard: boolean;
  basementUnlocked: boolean;
  visitedBasement: boolean;
  secretPassageOpen: boolean;
  safeUnlocked: boolean;
  garageUnlocked: boolean;
  garageDrawerUnlocked: boolean;
  wellState: WellHudState;
  stunGunOwned: boolean;
  motorcycleRepaired: boolean;
  motorcycleFueled: boolean;
  outerGateOpen: boolean;
  mainGateLocks: { padlock: boolean; talisman: boolean; power: boolean };
  escaped: boolean;
}

export class MissionManager {
  private completedMissionIds = new Set<string>();

  constructor(initialCompletedIds?: string[]) {
    if (initialCompletedIds) {
      initialCompletedIds.forEach((id) => this.completedMissionIds.add(id));
    }
  }

  public getCompletedMissionIds(): string[] {
    return Array.from(this.completedMissionIds);
  }

  private hasOrCollected(flags: MissionFlags, itemId: ItemId): boolean {
    if (flags.inventory.includes(itemId)) return true;
    for (const uid of flags.collectedWorldItems) {
      if (uid === `item_${itemId}` || uid.includes(itemId)) return true;
    }
    return false;
  }

  public evaluate(flags: MissionFlags): {
    snapshot: MissionProgressSnapshot;
    newlyCompletedTitles: string[];
  } {
    // M1: Unlock & Step into Outdoor Courtyard
    const hasCourtyardKey = this.hasOrCollected(flags, 'courtyard_key') || flags.courtyardUnlocked;
    const m1Done = hasCourtyardKey && flags.courtyardUnlocked && flags.visitedCourtyard;

    // M2: Discover the Old Temple Idol & Claim Temple Key
    const templeClueRead = flags.discoveredClues.includes('clue_temple_secret') || flags.discoveredClues.includes('clue_courtyard_exit');
    const hasTempleKey = this.hasOrCollected(flags, 'temple_key') || flags.garageDrawerUnlocked;
    const m2Done = hasTempleKey;

    // M3: Find Well Mechanism Handle
    const hasWellHandle = this.hasOrCollected(flags, 'well_handle') || flags.wellState.handleAttached;
    const m3Done = hasWellHandle;

    // M4: Repair Old Well & Raise Secret Key
    const wellRepaired = flags.wellState.handleAttached && flags.wellState.repaired && flags.wellState.bucketRaised;
    const hasWellKey = this.hasOrCollected(flags, 'well_secret_key') || flags.wellState.keyCollected || flags.outerGateOpen;
    const m4Done = wellRepaired && hasWellKey;

    // M5: Unlock Broken Garage
    const hasGarageKey = this.hasOrCollected(flags, 'garage_key') || flags.garageUnlocked;
    const m5Done = hasGarageKey && flags.garageUnlocked;

    // M6: Collect Stun Gun & Power Cell
    const hasStunGun = flags.stunGunOwned || this.hasOrCollected(flags, 'stun_gun');
    const hasStunCell = this.hasOrCollected(flags, 'stun_battery');
    const m6Done = hasStunGun;

    // M7: Unlock Garage Drawer & Obtain Motorcycle Key
    const hasMotoKey = this.hasOrCollected(flags, 'motorcycle_key') || flags.motorcycleRepaired;
    const m7Done = flags.garageDrawerUnlocked && hasMotoKey;

    // M8: Repair & Fuel the Escape Motorcycle
    const m8Done = flags.motorcycleRepaired && flags.motorcycleFueled;

    // M9: Uncover & Open Underground Passage
    const hasBasementKey = this.hasOrCollected(flags, 'basement_key') || flags.basementUnlocked;
    const hasCutters = this.hasOrCollected(flags, 'bolt_cutters');
    const m9Done = flags.visitedBasement && flags.secretPassageOpen;

    // M10: Escape Wada No. 13 (Motorcycle / Underground / Well / Outer Gate / Ritual)
    const gateOpenedOrCut = flags.outerGateOpen || (flags.secretPassageOpen && hasCutters) || (wellRepaired && hasWellKey);
    const m10Done = flags.escaped;

    const missions: MissionView[] = [
      {
        id: 'm1_courtyard',
        number: 1,
        title: 'Courtyard Gate Key',
        completed: m1Done,
        steps: [
          {
            id: 'm1_key',
            label: 'Search indoors for the Courtyard Iron Key',
            completed: hasCourtyardKey,
          },
          {
            id: 'm1_door',
            label: 'Unlock the Foyer Courtyard Door (South Exit)',
            completed: flags.courtyardUnlocked,
          },
          {
            id: 'm1_enter',
            label: 'Step outside into the haunted estate courtyard',
            completed: flags.visitedCourtyard,
          },
        ],
      },
      {
        id: 'm2_temple',
        number: 2,
        title: 'Old Temple Secret',
        completed: m2Done,
        steps: [
          {
            id: 'm2_clue',
            label: 'Inspect the Abandoned Temple (SE Courtyard)',
            completed: templeClueRead || hasTempleKey,
          },
          {
            id: 'm2_idol',
            label: 'Push the Stone Temple Idol & claim Temple Sanctum Key',
            completed: hasTempleKey,
          },
        ],
      },
      {
        id: 'm3_well_handle',
        number: 3,
        title: 'Well Winch Handle',
        completed: m3Done,
        steps: [
          {
            id: 'm3_search',
            label: 'Search Garden Stone, Water Tank Box, or Shed for Well Handle',
            completed: hasWellHandle,
          },
        ],
      },
      {
        id: 'm4_well_repair',
        number: 4,
        title: 'Repair Old Stone Well',
        completed: m4Done,
        steps: [
          {
            id: 'm4_crank',
            label: 'Attach handle & crank Old Stone Well pulley',
            completed: wellRepaired,
          },
          {
            id: 'm4_key',
            label: 'Collect Well Seal Key from raised bucket',
            completed: hasWellKey,
          },
        ],
      },
      {
        id: 'm5_garage',
        number: 5,
        title: 'Broken Garage Key',
        completed: m5Done,
        steps: [
          {
            id: 'm5_key',
            label: 'Find the Broken Garage Key outdoors',
            completed: hasGarageKey,
          },
          {
            id: 'm5_door',
            label: 'Unlock the Broken Garage (East Courtyard)',
            completed: flags.garageUnlocked,
          },
        ],
      },
      {
        id: 'm6_stungun',
        number: 6,
        title: 'High-Voltage Defense',
        completed: m6Done,
        steps: [
          {
            id: 'm6_gun',
            label: 'Find High-Voltage Stun Gun inside Storage Shed (West)',
            completed: hasStunGun,
          },
          {
            id: 'm6_cell',
            label: 'Pick up spare Stun Power Cell on workbench',
            completed: hasStunCell || hasStunGun,
          },
        ],
      },
      {
        id: 'm7_moto_key',
        number: 7,
        title: 'Motorcycle Ignition Key',
        completed: m7Done,
        steps: [
          {
            id: 'm7_drawer',
            label: 'Use Temple Key on Locked Garage Tool Drawer',
            completed: flags.garageDrawerUnlocked,
          },
          {
            id: 'm7_key',
            label: 'Claim the Motorcycle Ignition Key',
            completed: hasMotoKey,
          },
        ],
      },
      {
        id: 'm8_moto_prep',
        number: 8,
        title: 'Prepare Motorcycle',
        completed: m8Done,
        steps: [
          {
            id: 'm8_kit',
            label: 'Repair motorcycle with Motorcycle Repair Kit',
            completed: flags.motorcycleRepaired,
          },
          {
            id: 'm8_fuel',
            label: 'Fill fuel tank using the Petrol Can',
            completed: flags.motorcycleFueled,
          },
        ],
      },
      {
        id: 'm9_underground',
        number: 9,
        title: 'Underground Passage',
        completed: m9Done,
        steps: [
          {
            id: 'm9_base',
            label: 'Unlock Basement Cellar & descend underground',
            completed: hasBasementKey && flags.visitedBasement,
          },
          {
            id: 'm9_secret',
            label: 'Pull East Cellar Lever to open Secret Underground Passage',
            completed: flags.secretPassageOpen,
          },
        ],
      },
      {
        id: 'm10_escape',
        number: 10,
        title: 'Escape Wada No. 13',
        completed: m10Done,
        steps: [
          {
            id: 'm10_prep',
            label: 'Unlock Outer Forest Gate, prep Well, or get Bolt Cutters',
            completed: gateOpenedOrCut,
          },
          {
            id: 'm10_exit',
            label: 'Escape by Motorcycle, Underground Passage, Well, or Ritual',
            completed: flags.escaped,
          },
        ],
      },
    ];

    const newlyCompletedTitles: string[] = [];
    for (const m of missions) {
      if (m.completed && !this.completedMissionIds.has(m.id)) {
        this.completedMissionIds.add(m.id);
        newlyCompletedTitles.push(`Mission ${m.number} Complete: ${m.title}`);
      }
    }

    let currentMissionIndex = missions.findIndex((m) => !m.completed);
    if (currentMissionIndex === -1) currentMissionIndex = missions.length - 1;

    const activeMission = missions[currentMissionIndex];
    const nextStep =
      activeMission.steps.find((s) => !s.completed) ??
      activeMission.steps[activeMission.steps.length - 1];

    return {
      snapshot: {
        currentMissionIndex,
        missions,
        activeSummary: `M${activeMission.number}: ${nextStep.label}`,
        completedMissionIds: Array.from(this.completedMissionIds),
      },
      newlyCompletedTitles,
    };
  }
}
