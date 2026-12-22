---
title: Keep long messages on the screen long enough to read
labels: good first issue, accessibility
---

## What happens

The short messages at the bottom of the screen disappear after 2.6 seconds, or 4.2 seconds for a problem, however long the text is. Some are long: after an import, the message can list everything that was not understood. It is gone before most people can finish reading it.

## Where

`src/components/Toast.tsx`.

## What a fix could look like

- Add a small function, for example `toastMs(text, err)`, that starts from today's times and adds time for longer text. About 60 ms for each character is a comfortable reading speed. Stop at about 12 seconds.
- Short messages should not stay longer than they do now.
- Put the function in its own file in `src/lib/`, with unit tests for a short message, a long one and the upper limit.

## How to check it

Go to **File › Open › Import from Excel or CSV** and paste a list with a few bad durations and predecessors, for example `Build,soon,99`. You can read the whole message before it goes away. Short messages, such as "CSV downloaded", still go away quickly.
