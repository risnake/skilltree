---
description: Log a learning session to your skill tree
arguments:
  - name: input
    description: What you learned (e.g., "Studied React hooks for 45 minutes")
    required: true
---

Log the following learning session to the Skill Tree by making a POST request to the local API.

**Input**: "$ARGUMENTS.input"

Run this curl command and parse the response:

```bash
curl -s -X POST http://localhost:3100/api/logs \
  -H "Content-Type: application/json" \
  -d '{"natural_input": "$ARGUMENTS.input"}'
```

Then format the response nicely:

1. Show the **skill name** and **category**
2. Show **XP earned** with breakdown (base + bonuses)
3. Show **mastery level** and progress to next level
4. Show **streak** status (current streak length)
5. If any **new achievements** were earned, celebrate them with their icons!
6. Show updated **player level** and **total XP**

Format it as a clean, readable summary with emoji indicators.
