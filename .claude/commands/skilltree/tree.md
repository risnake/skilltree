---
description: View your skill tree graph in the browser
---

Open the Skill Tree visualization in the browser.

First check if the dev server is running:

```bash
curl -s http://localhost:3100/api/stats > /dev/null 2>&1
```

If the server is running, open the tree visualization:

```bash
open http://localhost:5173/tree
```

If the server is NOT running, tell the user to start it first:

"The Skill Tree server isn't running. Start it with: `bun run dev` from the project root, then try again."

Also fetch and display a quick text-based summary of the skill tree:

```bash
curl -s http://localhost:3100/api/graph
```

Format the graph data as a text tree:
- Group skills by category
- Show each skill with its mastery level indicator (empty = Novice, low = Apprentice, etc.)
- Show XP for each skill
- Show connections between skills
