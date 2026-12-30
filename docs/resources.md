# People, costs and leveling

A resource is anything a task needs: a person, a material or an amount of money. This page shows how to add resources, assign them, and fix a plan that gives somebody too much work.

## Three kinds of resources

| Kind | Use it for | Example | Cost |
|---|---|---|---|
| **Work** | People | A developer | Hours × rate per hour |
| **Material** | Things you use up | 10 licences | Quantity × price per unit |
| **Cost** | A single amount | A flight | The amount you type on the task |

Work and Material can also have a **Cost per use**, added once for each task they are assigned to.

## Add someone

1. Open **Resource** › **Resource Sheet**.
2. Select **Add Resources** and type a name.
3. Leave **Kind** as Work and enter the **Rate**, the price of one hour.

**Max %** is how much of a day the person can give to this project. 100 is a full day and 50 is half a day. For a team of two people in one row, use 200.

## Assign people to a task

Select the task and choose **Resource** › **Assign Resources**. The task details open. Pick a person from **+ Assign a resource…**.

The number next to the name is the part of the person's day that this task takes. With 8 hours per day, 50% on a 3-day task is 12 hours of work: 3 days × 8 hours × 50%.

For a Material, the number is a quantity. For a Cost, it is an amount of money.

## Days off

In the Resource Sheet, select the gear at the end of the person's row (**Resource details**). There you can set:

- **Working days**: for example, Monday to Thursday;
- **Vacations / days off**: one date per line, or a range such as `2026-12-24..2027-01-02`.

These days do not move a task by themselves. If the person has work on a day off, OpenPlan shows them as overallocated.

Holidays for everybody are in **Project** › **Project Information**. Nobody works on those days, so they do move tasks.

## Too much work

A person is **Overallocated** when their tasks need more than their Max % on at least one day, or any work at all on a day off.

*Example: Ana has Max % 100. Two tasks on the same Tuesday take 100% and 50% of her day. She needs 150%, so she is overallocated.*

There are three places to see it:

- The **Resource Sheet** shows **Overallocated** in the person's row.
- **Resource** › **Resource Usage** shows the highest daily load of each week. Red cells are over the limit. Select a cell to see its tasks.
- **Resource** › **Next Overallocation** selects the earliest task with the problem.

## Leveling

Leveling moves tasks until nobody has too much work. Choose **Resource** › **Level All**.

- It delays tasks, so the project can finish later. It does not change durations, links or assignments. A task set to **As late as possible** moves earlier instead.
- When two tasks compete, the one that starts first keeps its place. If they start on the same day, the one with the higher priority does.
- It starts again each time and replaces every earlier leveling delay, including one you typed yourself.

Some problems stay, and a message names the people who still have too much work. Leveling cannot move:

- tasks that have started or have progress;
- tasks set to **Must start on** or **Must finish on**.

It also cannot help when one task alone needs more than the person's Max %. Lower the percentage on the task, or assign somebody else.

**Clear Leveling** removes all leveling delays, and the tasks go back to the dates from their links. To undo only the last step, use **Undo**.
