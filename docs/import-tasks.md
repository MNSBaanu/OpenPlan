# Import tasks from Excel or CSV

**File › Open › Import from Excel or CSV** turns a table of tasks from a spreadsheet into a new OpenPlan project named **Imported plan**.

## What happens to the plan that is open

The import makes a new plan. It does not add tasks to the plan that is open. The new plan replaces it.

You can bring the old plan back. Use **File › Open › Restore Previous Project**. This works for one plan only: the last one that was replaced. If you open or import another plan after that, the first one is no longer there to restore.

To be safe, save first. Save a project file with **File › Save**, or save a version with **File › Versions**. [Save, export, print and share a plan](export.md) explains project files.

## Add the tasks to the open plan instead

1. Import the tasks.
2. Save the imported plan as a project file with **File › Save**.
3. Bring the old plan back with **File › Open › Restore Previous Project**.
4. Use **File › Open › Insert as Subproject…** and choose the file you saved.

The imported tasks are added under a new summary task.

## How to import

1. Open **File › Open › Import from Excel or CSV**.
2. Either copy the cells in Excel or Google Sheets and paste them into the box, or choose a `.csv` file.
3. OpenPlan checks the first nonblank line for a separator. It uses a tab if it finds one outside quotes. Otherwise it uses whichever appears more often outside quotes, a semicolon or a comma.

Blank rows are ignored.

## Headings OpenPlan knows

Headings are matched case-insensitively on the first row. The first matching column is used for each field.

| Field | Accepted headings |
|---|---|
| **ID** | `ID`, `#`, `No`, `No.`, `Number`, `Task ID` |
| **WBS** | Any heading starting with `WBS` |
| **Level** | `Level`, `Outline Level` |
| **Task name** | `Task`, `Activity`, `Name`, `Title`, `Summary`, `Task Name`, `Activity Name`, `Task Title` |
| **Duration** | `Duration`, `Days`, `Length` (with or without ` (days)`) |
| **Predecessors** | `Predecessor`, `Predecessors`, `Depends on`, `Dependencies` |
| **Resources** | `Resource`, `Resources`, `Resource Names`, `Assigned to`, `Assignee`, `Owner`, `Who` |
| **Percent complete** | `% Complete`, `%Complete`, `Percent Complete`, `Progress`, `%` |
| **Notes** | `Note`, `Notes`, `Comment`, `Comments`, `Description` |

## What happens without headings

A row is treated as a heading row only when OpenPlan finds a **Task name** heading. If there is no heading row, every row is imported as a task using the first three columns in order:

1. Task name
2. Duration
3. Predecessors

## Outline levels

OpenPlan picks each task's outline level (capped at 20) in this order:

1. **Level column** — a number `1` or higher.
2. **WBS column** — counted from dot-separated parts (`1` is level 1, `1.2` is level 2, `1.2.1` is level 3).
3. **Leading spaces in the task name** — every 2 spaces indents the task by one level.

## How to write durations, predecessors and people

- **Durations**: plain numbers mean working days (`5` = 5 days). You can also use units:
  - Days: `d`, `day`, `days` (for example `3d`)
  - Weeks: `w`, `wk`, `wks`, `week`, `weeks` (multiplied by 5 working days, so `2w` = 10 days)
  - Hours: `h`, `hr`, `hrs`, `hour`, `hours` (divided by the project's hours per day, 8 by default, so `16h` = 2 days)
  - `0` makes the task a **milestone**.
  - A blank duration defaults to `1` day.
- **Predecessors**: separate multiple links with `,` or `;`. Links refer to the **ID** column if you have one, or the task row number (`1`, `2`, `3`, …) otherwise. You can include a link type (`FS`, `SS`, `FF`, `SF`) and a lag in days (`3`, `5SS+2d`, `4FF-1d`).
  - If an ID itself contains a dash or letters (such as `T-1` or `A1`), a plain reference to that whole ID is matched before parsing link types or lag.
- **People (Resources)**: separate names with `,` or `;`. Add `[NN%]` after a name to set assignment units (for example `Ana [50%], Ben`). If no percentage is given, OpenPlan uses `100%`.
- **Percent complete**: clamped to `0`–`100`. Empty or unreadable values become `0`.

## What is not read

Other columns — including **Start** and **Finish** dates — are ignored. OpenPlan calculates dates from the project start date, durations, and predecessor links (see [How dates are calculated](scheduling.md)).

## Example table you can copy and try

Copy and paste this tab-separated table (or save it as CSV with commas) into the import dialog:

```text
ID	WBS	Task Name	Duration	Predecessors	Resources	% Complete	Notes
1	1	Website launch	1d			0	Top-level phase
2	1.1	Design	3d		Ana [50%]	100	Wireframes and review
3	1.2	Build	5d	2	Ben, Ana [50%]	40	Frontend and API
4	1.3	Test	2d	3SS+2d	Cara	0	Start two days into Build
5	1.4	Go live	0d	3, 4		0	Release milestone
```

When imported, this creates 5 tasks (a phase summary with 4 subtasks, where **Go live** is a milestone) and 3 resources (**Ana**, **Ben**, and **Cara**). **Build** links finish-to-start from **Design**, **Test** starts 2 working days after **Build** starts, and **Go live** waits for both **Build** and **Test**.

## Messages after an import

- **`There are no rows to import.`** — the pasted text or file had no non-empty rows.
- **`No task names were found. Put task names in the first column, or add a "Task Name" heading.`** — every row had an empty task name.
- **`N duration(s) was/were not understood and set to 1 day`** — a duration did not match a valid number/unit (or exceeded the maximum allowed length) and was replaced with `1` day.
- **`N predecessor(s) was/were not understood and skipped`** — a predecessor entry could not be parsed or matched to a task and was ignored.
