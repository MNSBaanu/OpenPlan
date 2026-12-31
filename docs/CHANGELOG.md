# Changelog

All notable changes to OpenPlan are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added
- **Saved plans are better protected.** The browser is asked to keep the plan's data, and after some work without a saved file a small reminder offers to save one.
- **See the tasks behind a number in Resource Usage** on phones and with the keyboard. Press a cell to list its tasks below the table, and choose a task to open its details.
- **Ranges of dates** for holidays and vacations, such as `2026-12-24..2027-01-02`.
- **A guide to tracking progress** in `docs/tracking.md`.
- **A guide to people, costs and leveling** in `docs/resources.md`.
- **Open a file by dropping it on the window.** Drop an `.openplan`, `.json` or Microsoft Project `.xml` file anywhere on the planner.

### Changed
- The import says which columns were not used.
- Versions: the page says that the oldest one is removed after 30, and asks first.
- A message stays on the screen while the mouse is over it.

### Fixed
- **Live sessions keep offline edits after a reload.** Changes made without a connection were replaced by the session's plan when the page was reloaded before reconnecting. They now stay in the browser and are sent when the connection is back.
- Messages are shown in front of an open dialog. On a phone they were hidden behind it, and screen readers did not read them.
- Holidays and vacations accept only complete dates. Before, `2026-12-24-2026-12-26` was saved without a message and counted as one day.
- The Recurring Task dialog says why a name with only spaces is not accepted.
- Resource Usage shows the year when a plan runs into another year.
- The note about working days in the Resource Sheet compares a person with the project's own week.
- Screen readers hear what the expand and collapse buttons in the Gantt table do.
- Tooltips and messages show ⌘ instead of Ctrl on a Mac.

Thanks to everyone who worked on this so far: yonyonyong-web, rajumuke-dev, jay23606, pkray2012, hamim7xa-eng, chillaah, daniellizhengdong, devkappiushon, Lazorisnotgood, hach1mi-258desu and Rockdrigo0806. All contributors are listed in [CONTRIBUTORS.md](../CONTRIBUTORS.md).

## [2.2.0] - 2026-12-24

### Added
- **Install app** button on the landing page and in File › Info. It shows in browsers such as Chrome and Edge when OpenPlan can be installed and is not installed yet.
- **Type dates in the Gantt table.** Click a task's **Start** or **Finish** and enter a date. A new start is kept as "Start no earlier than", like dragging the bar, and a new finish changes the duration. Summary tasks still take their dates from their subtasks.
- **Find a task by name** (Ctrl+F in the Gantt Chart): Enter goes to the next match and Shift+Enter to the previous one, opening collapsed summaries on the way.
- **Duplicate** (Task tab): copies the selected tasks with their subtasks and the links between them. Progress and actual dates are not copied.
- **Fit the whole project** in the chart: a button next to the zoom slider, and **Entire Project** in the View tab.
- **Chart Legend** (View tab): explains the colours and lines that are on the Gantt chart now.
- **Ctrl+F2 and Ctrl+Shift+F2** link and unlink the selected tasks.
- **A guide to live sessions** in `docs/live-sessions.md`.
- **A Home renovation template** (File › New): plan and budget, permits, demolition, building work, finishes, final inspection and moving back in.
- **Pull down to reload on phones.** Pull down from the title bar or the tab row to reload the page, which the browser could not do because the app fills the screen. Pulling inside the chart or a table does nothing, so scrolling stays safe.
- **The browser bar follows dark mode** on phones (thanks to Veeramanikandan R).
- **Upcoming tasks report**: unfinished tasks that start in the next two weeks. There are now 11 reports.
- **Pinch to zoom** the Gantt timescale with two fingers.
- **Table / Chart switch** for the Gantt view on phones.
- **Ctrl+P** opens OpenPlan's own Print dialog.
- **How dates are calculated**: a new guide in `docs/scheduling.md`.
- **App screenshots** in the web app manifest, shown when you install OpenPlan.
- **Today** button (Task tab): scrolls the Gantt chart to today.
- **Copy table** on the reports, to paste a report into Word or Excel.
- **Task Board**: show only one person's cards, and see **Late** and **Deadline missed** on a card.
- **Choose the start date** when you open a template.
- **Moving house and Wedding templates** (File › New).
- **Alt+Shift+Up and Alt+Shift+Down** move the selected tasks up and down.
- **Notes and custom fields** in the Excel and CSV export.
- **Guides** to importing tasks (`docs/import-tasks.md`) and to saving, exporting, printing and sharing (`docs/export.md`).
- **An animated story on the landing page** that builds a small plan step by step.

### Changed
- **Dark mode follows your device** until you choose a theme yourself.
- **Mark on Track** can be undone with a second click, which removes only the progress it added.
- **Mac shortcuts** are shown with the Command symbol in more places, and Backspace (the Mac delete key) deletes the selected tasks.
- **Accessibility**: screen readers hear the dates, people and schedule numbers of the charts, which view, report or option is selected, and the name of every field in the task details. Reports scroll with the keyboard, dialogs open on the first field or the main button, and green labels and timeline dates are easier to read in the light theme.
- Long messages stay on the screen longer.
- Deleting a saved version asks first.

### Fixed
- **A date far in the future no longer freezes the app.** Years from 1900 to 2149 can be used, as in Microsoft Project. Another year is refused with a message, and ignored in a file, so the plan still opens.
- **Live sessions**: a damaged message can no longer erase changes its sender has not seen, and a session holds up to 50 people.
- **Reports can be scrolled on phones.** The long reports (Project overview, Critical tasks, Cost overview, Task list) were cut off at the bottom and could not be scrolled with a finger.
- **Phones and tablets**: the status bar no longer runs off the screen; bigger tap targets on the toolbar, status bar, task board and resource sheet; dialogs stay inside the visible screen; the tab row shows that it scrolls.
- **Undo with two tabs open could delete work.** After one tab took in a change saved by another tab, pressing Undo there brought back an older copy of the plan and saved it, wiping out the other tab's change. Undo now starts again from the moment another tab's change arrives.
- **Phone turned sideways**: the toolbar starts hidden and the summary strip gives way, so the plan gets most of the screen (251 px instead of 13 px).
- **File menu on phones**: its top row now shows that it scrolls.
- **Updates reach installed copies on the next load.** The offline cache now gets a new name with every build and the old one is deleted, and files such as the app manifest come from the network first, so they no longer lag behind a new release. OpenPlan still opens offline, also straight after an update.
- **Rate changes**: the message now says which lines were ignored and how to write them.
- **Landing page tabs on phones.** The five preview tabs no longer break into two lines: they sit in a neat 3 + 2 grid with short names and bigger tap targets.
- **Gantt chart**: the table and the bars stay in line while you scroll, and the dates stay at the top.
- **Import**: people are matched whatever the capital letters, and a person is assigned to a task only once. Separators inside quotes no longer confuse the CSV import.
- **Dialogs accept ordinary amounts**, such as a budget of 4500500 or 7.6 hours per day.
- **Live sessions**: the invite link is shown only when the session is ready.
- **Schedule and links**: two half-day tasks on the same day no longer count as too much work for one person, a second link to the same task is refused, and the latest rate change is used whatever the order of the list.
- **Reports and budget**: the empty totals in Cost overview are filled in, and a cost index below 1 says that the plan is over cost.
- **Resources**: a person needs at least one working day.

### Security
- A share link that would unpack to a huge plan is refused.
- Text in exported SVG pictures is always escaped.
- A stricter content security policy, and updated development dependencies.

Thanks to everyone who worked on this release: Sanket Patel (pinch to zoom, the phone fixes, the Upcoming tasks report, Ctrl+P and the scheduling guide), olaf6630 (Copy table, the Task Board filter, template start dates and two guides), MentalOfCrow, Jay, Flávio Martil, Ziang Zhao, Yonggwan Kim, daocuong11, Arvin, briandicky09, Ibhan Mukherjee, agdragneel, Rishav Raj, Sophonie Sapeya Kanedja, K L Aadithya, M.Haider ALI, Umair Mohammeth, Veeramanikandan R and Sumeet Jha.

## [2.1.0] - 2026-11-22

Thanks to tanush326k, the first outside contributor, who wrote the guide to the `.openplan` file format.

### Added
- **Live collaboration.** Several people can edit one plan at the same time, with a separate undo for each person. It is end-to-end encrypted, and the relay (`collab-server/`) runs free on Cloudflare Workers.
- **Names, colours and comments in live sessions.** Each person chooses a name; the Share dialog and the title bar show who is here, a row someone else has selected carries their name, and comments on a task (in the details panel) merge cleanly when two people write at once. Redeploy the relay (`cd collab-server && npm run deploy`) to switch on names and colours; without it, the plan and comments still work.
- **Easier editing on the Gantt chart.** Bars are taller (14 px). Move the pointer over a bar and handles appear: grips on both edges (drag the left edge to change the start, the right edge to change the length), a round handle after the bar (drag it onto another bar to link them), and a small marker under the bar (drag it to set % complete). The pointer changes to show what a press will do, a tip shows the new date and length while you drag, and the bar you are about to link lights up. A 1-day bar keeps a middle you can grab to move it.
- **Calendar export (.ics)** (File › Export): every milestone and task deadline becomes an all-day event for Google Calendar, Outlook or Apple Calendar. Events keep the same id between exports, so importing again updates them instead of adding copies.
- **A Product launch template** (File › New).
- **16 more currencies** in the currency picker (Egyptian pound, Thai baht, Vietnamese dong, Indonesian rupiah, Philippine peso, Hong Kong dollar, Korean won, New Zealand dollar, Turkish lira, Israeli shekel, Polish złoty, Czech koruna, Hungarian forint and the Swedish, Norwegian and Danish krone).
- **Licenses in order.** `public/third-party-notices.txt` lists the license of every library and font that ships with the app (`npm run notices` rebuilds it), the About dialog links to it, the trademark notice now covers Excel and ProjectLibre, and CONTRIBUTING and the pull request form say that contributions are released under the MIT License.
- **A guide to the `.openplan` file format** (`docs/file-format.md`), written by tanush326k: every field of a project, task and resource with its type and default.
- **Microsoft Project XML import** (File › Open): tasks, outline, links with lag, constraints, resources, assignments and holidays. Anything that cannot be carried over is listed after the import.
- **Microsoft Project XML export** (File › Export). The output is checked against Microsoft's published schema, and a plan exported and imported again keeps the same dates.
- **Working week.** Choose which days the project works (a Sunday to Thursday week, a six-day week and so on) in Project Information. The schedule, the Gantt shading and the Microsoft Project import and export all follow it.
- **Currency picker** in Project Information, with a proper currency code that other programs use. A symbol can still be typed.
- **Printing that fits the paper.** File › Print asks for paper size and direction, splits a long Gantt chart over pages without cutting a row, repeats the date header on every page, and — for a very wide chart — repeats the task table on each sideways page. "Fit on one page" is still there.
- **Browser tests in the repository** (`npm run e2e`), run on every pull request.
- A real-screenshot preview on the landing page, with Reports as a fifth tab.
- Limits on durations and lags (5000 working days), so a typo can no longer freeze the page.
- Tests for the scheduler, costs, leveling, charts, templates, import and sharing.

### Changed
- **New look.** Warm paper, ink-black type and a dark brown accent, one font (Source Sans 3), thin rules and no drop shadows. The app and the landing page share it, and the layout adapts to phones and tablets.
- The logo and app icons are brown to match.
- Bar colour choices in the Format tab: brown (the default), green, indigo, amber and slate.
- The landing page text now says that live sessions are optional and encrypted.
- Moving a bar on the Gantt chart says what it did ("Start pinned: no earlier than …") and that Ctrl+Z undoes it.
- The two stylesheets are now one file (`src/styles.css`), 13 KB smaller, with no change to how anything looks (checked screen by screen).

### Fixed
- Clicking a card on the Task Board now opens the details panel.
- The Insert key adds a task while the cursor is in a task cell.
- A cell that has the cursor but no typing now shows other people's changes.
- Importing a task list with IDs such as `T-1` keeps the predecessor links.
- The offline cache no longer stores an error page, and an open tab recovers after a new deploy.
- The status bar no longer wraps over the last row on a phone.

## [2.0.0]

The React and TypeScript version of OpenPlan: Gantt chart, critical path, network diagram, WBS, resources and leveling, baselines and earned value, budget and reports, templates, import from Excel or CSV, share links and versions.
