# S.T.A.R.K. // Avengers Mission Control

A Marvel-themed To-Do List and **Activity Completed Dashboard** built with zero external build dependencies—open `index.html` directly in any modern browser or serve it with any static server.

## Features

- **Marvel HUD Themes**: Switch live between *Stark HUD (Iron Man)*, *Wakanda Tech (Black Panther)*, *S.H.I.E.L.D. Tactical (Captain America)*, and *Gamma Lab (Hulk)*.
- **Full Mission Board (To-Do List)**:
  - Quick mission deployment bar + detailed Mission Directive modal with tactical brief, due date, threat level (`Omega`, `Alpha`, `Beta`, `Standard`), Hero Division emblem, and Mission Checkpoints (subtasks).
  - Status filters (`All`, `Active`, `Completed`, `Overdue`), division & threat filters, search, and sorting.
  - Undo-supported delete toasts, Web Audio HUD chimes (toggleable), `localStorage` persistence, and JSON export/import.
- **Activity Completed Dashboard**:
  - Live KPI cards: Total Missions Completed, Completion Rate ring, Active Streak & Best Streak, Tactical XP & Avenger Rank progression.
  - **Daily Activity Completed Chart** (7 / 14 / 30 days) with interactive hover tooltips and XP breakdown.
  - **Completed by Hero Division** donut chart & legend.
  - **Threat Level Clearance** progress bars.
  - **30-Day Activity Heatmap** showing daily completion intensity.
  - **Completed Activity Log** with timeframe filters (`All Time`, `Today`, `Last 7 Days`), search, and one-click `Reopen`.

## Quick Start

1. Extract the zip archive.
2. Double-click `index.html` to open it in your browser (or serve the folder with `npx serve .` / `python -m http.server`).
