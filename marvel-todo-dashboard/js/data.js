(function (global) {
  'use strict';

  const DIVISIONS = {
    stark: {
      id: 'stark',
      label: 'Iron Man • Stark Tech',
      short: 'Stark Tech',
      color: '#00d4ff',
      svg: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><polygon points="12,6 17,15 7,15"/><circle cx="12" cy="12" r="2" fill="currentColor"/></svg>'
    },
    shield: {
      id: 'shield',
      label: 'Cap • S.H.I.E.L.D.',
      short: 'S.H.I.E.L.D.',
      color: '#3b82f6',
      svg: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><polygon points="12,8.5 13,11 15.5,11 13.5,12.6 14.3,15 12,13.5 9.7,15 10.5,12.6 8.5,11 11,11" fill="currentColor" stroke="none"/></svg>'
    },
    wakanda: {
      id: 'wakanda',
      label: 'Black Panther • Wakanda',
      short: 'Wakanda',
      color: '#c084fc',
      svg: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 6l3 4 4-2 4 2 3-4v8c0 4-3 7-7 8-4-1-7-4-7-8V6z"/><path d="M9 13l2 1m4-1l-2 1"/></svg>'
    },
    asgard: {
      id: 'asgard',
      label: 'Thor • Asgard',
      short: 'Asgard',
      color: '#f5b700',
      svg: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><polygon points="13,2 4,14 11,14 10,22 20,10 13,10" fill="currentColor" stroke="none"/></svg>'
    },
    queens: {
      id: 'queens',
      label: 'Spider-Man • Queens',
      short: 'Queens',
      color: '#e62429',
      svg: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="8"/><path d="M12 4v16M4 12h16M6.3 6.3l11.4 11.4M17.7 6.3L6.3 17.7"/></svg>'
    },
    sanctum: {
      id: 'sanctum',
      label: 'Dr. Strange • Sanctum',
      short: 'Sanctum',
      color: '#fb923c',
      svg: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><rect x="7" y="7" width="10" height="10" transform="rotate(45 12 12)"/><circle cx="12" cy="12" r="2.2" fill="currentColor"/></svg>'
    },
    gamma: {
      id: 'gamma',
      label: 'Hulk • Gamma Lab',
      short: 'Gamma Lab',
      color: '#22c55e',
      svg: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2" fill="currentColor"/><path d="M12 3v5M4.2 16.5l4.3-2.5M19.8 16.5l-4.3-2.5"/></svg>'
    }
  };

  const PRIORITIES = {
    omega: { id: 'omega', label: 'Omega', fullLabel: 'Omega (Critical)', xp: 250, weight: 4, color: '#ef4444' },
    alpha: { id: 'alpha', label: 'Alpha', fullLabel: 'Alpha (High)', xp: 150, weight: 3, color: '#f59e0b' },
    beta: { id: 'beta', label: 'Beta', fullLabel: 'Beta (Medium)', xp: 100, weight: 2, color: '#00d4ff' },
    standard: { id: 'standard', label: 'Standard', fullLabel: 'Standard (Low)', xp: 50, weight: 1, color: '#94a3b8' }
  };

  const RANKS = [
    { level: 1, title: 'RECRUIT', minXp: 0 },
    { level: 2, title: 'S.H.I.E.L.D. AGENT', minXp: 400 },
    { level: 3, title: 'STRIKE OPERATIVE', minXp: 900 },
    { level: 4, title: 'AVENGER', minXp: 1500 },
    { level: 5, title: 'SENIOR AVENGER', minXp: 2300 },
    { level: 6, title: 'PRIME DIRECTOR', minXp: 3300 },
    { level: 7, title: "EARTH'S MIGHTIEST", minXp: 4500 }
  ];

  function isoDaysAgo(daysAgo, hour, minute) {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    d.setHours(hour || 14, minute || 15, 0, 0);
    return d.toISOString();
  }

  function dateInputOffset(daysOffset) {
    const d = new Date();
    d.setDate(d.getDate() + daysOffset);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  function createSeedMissions() {
    return [
      {
        id: 'msn-101',
        title: 'Calibrate Mark LXXXV Nanotech Diagnostics',
        description: 'Run full power-cell telemetry and patch orbital thruster firmware before next launch.',
        division: 'stark',
        priority: 'omega',
        dueDate: dateInputOffset(0),
        completed: false,
        createdAt: isoDaysAgo(2, 9, 30),
        completedAt: null,
        subtasks: [
          { id: 'st-1', text: 'Verify Arc Reactor output stability', done: true },
          { id: 'st-2', text: 'Stress-test nanotech shield deployment', done: true },
          { id: 'st-3', text: 'Upload flight telemetry to J.A.R.V.I.S.', done: false }
        ]
      },
      {
        id: 'msn-102',
        title: 'Review Helicarrier Perimeter Patrol Logs',
        description: 'Cross-check North Atlantic radar anomalies with Agent Hill and update strike roster.',
        division: 'shield',
        priority: 'alpha',
        dueDate: dateInputOffset(1),
        completed: false,
        createdAt: isoDaysAgo(1, 11, 10),
        completedAt: null,
        subtasks: [
          { id: 'st-4', text: 'Audit sector 7-G flight transcripts', done: false },
          { id: 'st-5', text: 'Brief rapid-response team', done: false }
        ]
      },
      {
        id: 'msn-103',
        title: 'Stabilize Sanctum Astral Barrier Wards',
        description: 'Inspect dimensional anchor runes in the New York Sanctum rotunda.',
        division: 'sanctum',
        priority: 'omega',
        dueDate: dateInputOffset(-1),
        completed: false,
        createdAt: isoDaysAgo(3, 16, 0),
        completedAt: null,
        subtasks: []
      },
      {
        id: 'msn-104',
        title: 'Upgrade Web-Shooter Fluid Pressure Nozzle',
        description: 'Fine-tune impact webbing cartridge viscosity for rapid-swing response in Queens.',
        division: 'queens',
        priority: 'beta',
        dueDate: dateInputOffset(3),
        completed: false,
        createdAt: isoDaysAgo(1, 18, 20),
        completedAt: null,
        subtasks: [
          { id: 'st-6', text: 'Test tensile strength at -5°C', done: true },
          { id: 'st-7', text: 'Refill spare wrist cartridges', done: false }
        ]
      },
      {
        id: 'msn-105',
        title: 'Synchronize Vibranium Kimoyo Comms Network',
        description: 'Deploy encrypted Wakandan satellite relay across all Avengers field units.',
        division: 'wakanda',
        priority: 'alpha',
        dueDate: dateInputOffset(0),
        completed: true,
        createdAt: isoDaysAgo(2, 8, 45),
        completedAt: isoDaysAgo(0, 10, 20),
        subtasks: [
          { id: 'st-8', text: 'Verify quantum key rotation', done: true },
          { id: 'st-9', text: 'Confirm signal lock with Shuri Lab', done: true }
        ]
      },
      {
        id: 'msn-106',
        title: 'Archive Bifrost Observatory Star Charts',
        description: 'Map recent Nine Realms energy surges for Heimdall watchtower records.',
        division: 'asgard',
        priority: 'beta',
        dueDate: dateInputOffset(-1),
        completed: true,
        createdAt: isoDaysAgo(3, 10, 0),
        completedAt: isoDaysAgo(0, 9, 5),
        subtasks: []
      },
      {
        id: 'msn-107',
        title: 'Contain Gamma Lab Iso-8 Containment Valve',
        description: 'Replace magnetic gasket on Sector 4 spectrometer and log radiation baseline.',
        division: 'gamma',
        priority: 'omega',
        dueDate: dateInputOffset(-1),
        completed: true,
        createdAt: isoDaysAgo(3, 12, 15),
        completedAt: isoDaysAgo(1, 17, 40),
        subtasks: [
          { id: 'st-10', text: 'Depressurize primary chamber', done: true },
          { id: 'st-11', text: 'Run zero-leak baseline scan', done: true }
        ]
      },
      {
        id: 'msn-108',
        title: 'Deploy FRIDAY Automated Threat Scanner',
        description: 'Roll out predictive satellite sweep for rogue Chitauri tech signatures.',
        division: 'stark',
        priority: 'alpha',
        dueDate: dateInputOffset(-2),
        completed: true,
        createdAt: isoDaysAgo(4, 14, 0),
        completedAt: isoDaysAgo(2, 15, 30),
        subtasks: []
      },
      {
        id: 'msn-109',
        title: 'Conduct Wakanda Border Shield Drill',
        description: 'Test energy dome failover across northern mountain defense pylons.',
        division: 'wakanda',
        priority: 'alpha',
        dueDate: dateInputOffset(-3),
        completed: true,
        createdAt: isoDaysAgo(5, 11, 20),
        completedAt: isoDaysAgo(3, 13, 10),
        subtasks: []
      },
      {
        id: 'msn-110',
        title: 'Inspect Quinjet Stealth Cloaking Array',
        description: 'Verify optical refraction panels on Quinjet-03 before night recon.',
        division: 'shield',
        priority: 'beta',
        dueDate: dateInputOffset(-3),
        completed: true,
        createdAt: isoDaysAgo(5, 9, 0),
        completedAt: isoDaysAgo(3, 18, 5),
        subtasks: []
      },
      {
        id: 'msn-111',
        title: 'Catalog Brooklyn Patrol Incident Reports',
        description: 'File weekly neighborhood watch summary and flag recurring tech thefts.',
        division: 'queens',
        priority: 'standard',
        dueDate: dateInputOffset(-4),
        completed: true,
        createdAt: isoDaysAgo(6, 15, 10),
        completedAt: isoDaysAgo(4, 19, 15),
        subtasks: []
      },
      {
        id: 'msn-112',
        title: 'Restore Asgardian Stormbreaker Telemetry',
        description: 'Log atmospheric lightning discharge readings from coastal storm test.',
        division: 'asgard',
        priority: 'beta',
        dueDate: dateInputOffset(-5),
        completed: true,
        createdAt: isoDaysAgo(7, 13, 0),
        completedAt: isoDaysAgo(5, 16, 45),
        subtasks: []
      },
      {
        id: 'msn-113',
        title: 'Purge Legacy Hydra Encrypted Cache',
        description: 'Decrypt recovered flash drives in secure sandbox and archive intel.',
        division: 'shield',
        priority: 'omega',
        dueDate: dateInputOffset(-8),
        completed: true,
        createdAt: isoDaysAgo(10, 10, 30),
        completedAt: isoDaysAgo(8, 14, 25),
        subtasks: []
      }
    ];
  }

  global.MARVEL_DATA = {
    DIVISIONS: DIVISIONS,
    PRIORITIES: PRIORITIES,
    RANKS: RANKS,
    createSeedMissions: createSeedMissions,
    dateInputOffset: dateInputOffset
  };
})(window);
