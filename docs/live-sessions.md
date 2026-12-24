# How live sessions work

In a live session, several people edit the same plan at the same time. Everyone sees each change as it happens. You do not need an account.

If you only want to show someone a plan, send a copy instead: a share link or a `.openplan` file. In a live session, **anyone with the invite link can edit**. A view-only link is not possible.

## Start a session

1. Open your plan.
2. Click the link button in the title bar (**Share a copy as a link**).
3. Under **Edit together, live**, click **Start a live session**.
4. Type your name, so the others know who you are.
5. Click **Copy invite** and send the link to the people you want to work with.

The title bar now shows **Live** and the number of people in the session. Click it to see the invite link again.

If you do not see **Edit together, live**, the site you are using has no relay server. See [`collab-server/`](../collab-server/README.md) to set one up.

## Join a session

1. Open the invite link in your browser.
2. Click **Join session**.

The shared plan opens in place of yours. Your own plan is kept: bring it back later with **File › Open › Restore Previous Project**, after you leave the session. Only the last plan is kept, so save a file first if it matters.

To try it alone, start a session and open the invite link in a private (incognito) window or in another browser. A normal second tab shares its saved plan with the first one, so it is not a good test.

## Work together

- A row that someone else has selected shows their name and colour.
- Undo and redo only affect your own changes.
- Comments on a task (in the details panel) show your name.
- To open another plan or a template, leave the session first.

## What is shared, and what is not

The whole plan is shared: tasks, dates, people, costs, notes and comments. So are your name and the task you have selected.

Your view is not shared. Zoom, columns, filters and dark mode are yours alone.

Everything is **end-to-end encrypted**. Your browser scrambles each change before it is sent, and only people with the invite link can read it. The key is the last part of the link, after the `#`. Browsers never send that part to a server.

The relay server passes the changes on and stores them scrambled. It cannot read your plan. It can see the random name of the session, the size and time of each message, and the internet (IP) address of each person, as any website can.

Treat the invite link like a password. You cannot take it back or remove one person. To shut someone out, leave, start a new session and send the new link to the others.

## If you go offline

The title bar shows **Reconnecting…**. You can keep working. OpenPlan tries again by itself, and when it is back it sends your changes and gets everyone else's. If two people changed the same field, one of the two values is kept.

You can also reload the page or close the tab. Your changes stay in this browser, and OpenPlan sends them the next time you open it with a connection. If this browser had no room to keep them, the session's plan opens instead, and your version is kept under **File › Open › Restore Previous Project**.

## Close the tab, or leave

**Closing the tab does not leave the session.** OpenPlan joins it again the next time you open it in that browser.

To leave, click **Live** in the title bar, then **Leave the session**. The plan stays on your computer and becomes a normal plan again: your changes no longer reach the others, and theirs no longer reach you. The others can carry on without you. On a shared computer, always leave when you finish.

A session is deleted from the relay after 30 days without activity. The plan stays in the browser of everyone who had it open.

## Messages you may see

**"This live session has used up its storage. Save a file, then start a new session."** The relay keeps about 5 MB for each session, and this one is full. New changes show on your screen but **do not reach the others**. What to do:

1. Ask everyone to stop editing.
2. Choose the person with the most complete plan. That person clicks **File › Save** to keep a copy.
3. That person leaves the session, starts a new one and sends the new invite link.
4. The others open the new link. Anyone whose last changes are missing adds them again.

**"The plan is too large to share live."** One change was bigger than the relay accepts (about 900 KB). It was not sent. Send the plan as a file instead.

**"This live session has ended, or the link is wrong."** The session was deleted, or part of the link is missing. Ask for a new link.

**"Could not reach the live-session server."** Check your internet connection, then open the invite link again.

## More

- [Run your own relay](../collab-server/README.md)
- [The `.openplan` file format](file-format.md)
