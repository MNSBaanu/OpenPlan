---
title: Add a test for a resource with no name in the Resource Sheet
labels: good first issue
---

A person with no name should still show in the Resource Sheet with a clear fallback label, not an empty button. Add a browser test that adds a person with no name and checks the label of their buttons. Run `npm run e2e -- resource-days`.
