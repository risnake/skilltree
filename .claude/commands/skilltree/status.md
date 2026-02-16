---
description: View your Skill Tree dashboard status
---

Fetch the current Skill Tree status by making these API calls:

```bash
curl -s http://localhost:3100/api/stats
```

```bash
curl -s http://localhost:3100/api/streaks
```

```bash
curl -s http://localhost:3100/api/suggestions
```

Then format a comprehensive dashboard:

## Skill Tree Status

1. **Player Info**: Level, Total XP, Player Level progress
2. **Streak**: Current streak (X days), Longest streak
3. **Skills**: Total skills learned, Top 3 skills by XP with mastery levels
4. **Recent Activity**: Last 5 learning sessions with dates and XP
5. **Category Breakdown**: How many skills per category
6. **Achievements**: X/20 earned, most recent achievement
7. **Suggestions**: Top 3 recommended next skills to study

Format everything clearly with tables and emoji indicators.
