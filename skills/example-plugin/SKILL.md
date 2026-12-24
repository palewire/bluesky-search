---
name: example-plugin
description: Look up an item by ID with the example_lookup tool. Replace this with one sentence that says when an agent should use your tools.
metadata:
  openclaw:
    requires:
      config:
        - plugins.entries.example-plugin.enabled
---

# Example plugin

Replace this file with guidance for an agent. A good skill is short, plain and about *judgment*, not plumbing. The tool's own schema already says what the parameters are.

## When to use which tool

| You want | Use |
|---|---|
| One item by ID | `example_lookup` |

## Reading the results

- An error is "not checked", never "nothing found". Say so in the answer.
- Say what the numbers mean, and what they leave out.
- Report anything odd as it came back. Do not drop it or guess a label.

## Limits

- Say what the plugin does not cover, so an agent does not promise more.
