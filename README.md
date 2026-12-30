<div align="center">

<img src="public/assets/OpenPlan.png" alt="OpenPlan" height="64">

# OpenPlan

**A free project planner that runs in your browser.**<br>
Plan with a Gantt chart, the critical path, resources and a budget. No account, no install, no cost.

### [Open OpenPlan →](https://openplan-xi.vercel.app)

[![Browser tests](https://github.com/MNSBaanu/OpenPlan/actions/workflows/e2e.yml/badge.svg?branch=main)](https://github.com/MNSBaanu/OpenPlan/actions/workflows/e2e.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-5a3a22)](LICENSE)
[![Contributions welcome](https://img.shields.io/badge/contributions-welcome-297247)](.github/CONTRIBUTING.md)

<a href="https://builtlist.space/products/openplan?utm_source=badge&utm_medium=embed&utm_campaign=listed"><img src="https://builtlist.space/badges/listed-light.png" width="200" alt="Listed on BuiltList"></a>

</div>

## Contents

- [Features](#features)
- [Screenshots](#screenshots)
- [Edit together](#edit-together)
- [Your data](#your-data)
- [Run it on your computer](#run-it-on-your-computer)
- [Keyboard shortcuts](#keyboard-shortcuts)
- [Documentation](#documentation)
- [Contributing](#contributing)
- [Author and license](#author-and-license)

## Features

| Feature | What you get |
|---|---|
| **Plan tasks** | An outline with links (FS, SS, FF, SF), lag, milestones and deadlines. Drag bars on the Gantt chart to move or link them, or type the dates. |
| **See what matters** | The critical path, and the slack on every task. |
| **Set your calendar** | Your own working week, hours per day, holidays and currency. |
| **Draw diagrams** | Network diagram, WBS chart and team chart, as PNG or SVG. |
| **Manage people and money** | Resources, workload, leveling, baselines, earned value, costs and 11 ready-made reports. |
| **Start quickly** | Eight templates, a sample project and a task board (Not started, In progress, Done). |
| **Move files in and out** | `.openplan`, Excel, CSV and Microsoft Project XML, both ways. Calendar export (`.ics`) and printing to PDF. |
| **Edit together, live** | Optional, with names, colours and comments, end-to-end encrypted. |
| **Work offline** | After one visit the app runs without internet, in a light or dark theme. |

## Screenshots

<div align="center">

<img src="docs/screenshots/story.png" width="736" alt="A small project in OpenPlan: tasks with days and people, a Gantt chart with the critical path in red, the finish date and cost, and a second person editing live">

A small plan from the landing page. Open [the website](https://openplan-xi.vercel.app) and choose **How it works** to watch it build itself.

</div>

| Network diagram | Cost and budget |
|---|---|
| <img src="docs/screenshots/network.png" alt="The network diagram, with the critical path in red"> | <img src="docs/screenshots/budget.png" alt="The budget view, with the monthly and cumulative cost"> |
| **Reports** | **Task board** |
| <img src="docs/screenshots/report.png" alt="The project overview report"> | <img src="docs/screenshots/board.png" alt="The task board, with the columns Not started, In progress and Done"> |

## Edit together

Click the link button in the title bar, choose **Start a live session**, and send the invite link. Everyone sees changes as they happen and has their own undo. The [live sessions guide](docs/live-sessions.md) explains each step. Everything is encrypted in your browser, so the small relay server (free to run on Cloudflare, see [`collab-server/`](collab-server/README.md)) only sees scrambled data.

Anyone with the link can edit. A view-only link is not possible, because the server cannot see the plan and so cannot tell who may change it. To show a plan to someone who should not edit it, send a copy (a share link or a file).

## Your data

Everything stays on your computer. Changes are saved in the browser as you type. For anything important, use **File › Save** (Ctrl+S) to keep a `.openplan` file, because clearing browser data deletes the browser copy. You can also share a copy as a link: the plan travels inside the link and nothing is uploaded.

The website counts visits anonymously with [GoatCounter](https://www.goatcounter.com), without cookies. Your plan is never part of that.

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.12 or later.

```bash
git clone https://github.com/MNSBaanu/OpenPlan.git
cd OpenPlan
npm install
npm run dev
```

Then open http://localhost:5173. Other commands:

```bash
npm run build      # makes the app in dist/
npm test           # unit tests
npm run lint       # code checks
npm run e2e        # browser tests (first time: npx playwright install chromium)
```

## Keyboard shortcuts

| Keys | Action |
|---|---|
| Ctrl+S | Save |
| Ctrl+P | Print |
| Ctrl+Z / Ctrl+Y | Undo / redo |
| Ctrl+F | Find a task by name (in the Gantt Chart) |
| Insert | Add a task |
| Delete or Backspace (the Mac delete key) | Delete the selected tasks |
| Alt+Shift+→ / ← | Indent / outdent |
| Alt+Shift+↑ / ↓ | Move task up / Move task down |
| Ctrl+F2 / Ctrl+Shift+F2 | Link / unlink the selected tasks |
| ↑ / ↓ | Move between rows |
| Ctrl+F1 | Hide or show the toolbar |

## Documentation

**Using OpenPlan**

- [Import tasks from Excel or CSV](docs/import-tasks.md): supported headings, outline levels, durations, links and people
- [Save, export, print and share a plan](docs/export.md): which format to choose, and when
- [How dates are calculated](docs/scheduling.md): working days, links and lag, slack and the critical path
- [Track progress](docs/tracking.md): baselines, % complete, status date and earned value (SPI and CPI)
- [How live sessions work](docs/live-sessions.md): start, join and leave, what is shared, and what to do when something goes wrong
- [Accessibility](.github/ACCESSIBILITY.md): what works, what doesn't yet, and how to report a barrier

**For developers**

- [File format](docs/file-format.md): what is inside a `.openplan` file
- [Host your own copy](docs/deploy.md): deploy the website
- [Live-session relay](collab-server/README.md): how to run the relay
- [Changelog](docs/CHANGELOG.md): what changed in each version

## Contributing

Help is welcome, also if this is your first open-source project.

1. Choose an [open issue](https://github.com/MNSBaanu/OpenPlan/issues) and say in a comment that you are working on it.
2. Read the [contributing guide](.github/CONTRIBUTING.md). It has a map of the code.
3. Open a pull request.

More than 20 people have helped to build OpenPlan. [Meet the contributors](CONTRIBUTORS.md), and see your name there after your first pull request is merged.

Please follow the [Code of Conduct](.github/CODE_OF_CONDUCT.md). Report security problems privately, as described in the [security policy](.github/SECURITY.md).

Built with React, TypeScript, Vite, Zustand and Yjs. Scheduling and charts are plain JavaScript that draws SVG.

## Author and license

Made by [MNS Baanu](https://github.com/MNSBaanu). Released under the [MIT License](LICENSE).

OpenPlan includes open-source libraries and the Source Sans 3 font, listed with their licenses in [third-party-notices.txt](public/third-party-notices.txt). It is an independent project, not affiliated with Microsoft or ProjectLibre. Microsoft, Microsoft Project and Excel are trademarks of the Microsoft group of companies, named here only to say which file formats it can read and write.
