import { logSession } from './log-session.js';
import {
  getAllCategories,
  getAllSkills,
  getUserStats,
  getSkillByName,
  createEdge,
  createCategory,
} from '@skilltree/db';

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const MODEL = 'google/gemini-2.5-flash';

// ─── Tool Definitions ───────────────────────────────────────

const tools = [
  {
    type: 'function' as const,
    function: {
      name: 'log_learning_session',
      description:
        "Log a learning session for the user. Creates the skill if it doesn't exist. Returns XP earned, skill info, and achievements.",
      parameters: {
        type: 'object',
        properties: {
          skill_name: {
            type: 'string',
            description: 'Name of the skill being practiced',
          },
          duration_minutes: {
            type: 'number',
            description: 'Duration in minutes (default 30)',
          },
          effort: {
            type: 'number',
            description: 'Effort level 1-5 (default 3)',
          },
          notes: {
            type: 'string',
            description: 'Session notes',
          },
          category_name: {
            type: 'string',
            description:
              'Category for the skill (e.g. Programming, Mathematics). Creates it if needed.',
          },
        },
        required: ['skill_name'],
      },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'create_skill_relationship',
      description:
        'Create a relationship/edge between two skills in the skill tree graph.',
      parameters: {
        type: 'object',
        properties: {
          source_skill: {
            type: 'string',
            description: 'Name of the source skill',
          },
          target_skill: {
            type: 'string',
            description: 'Name of the target skill',
          },
          relationship_type: {
            type: 'string',
            enum: ['prerequisite', 'related', 'parent_child'],
            description: 'Type of relationship',
          },
        },
        required: ['source_skill', 'target_skill', 'relationship_type'],
      },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'get_user_progress',
      description: "Get the user's current learning progress and stats.",
      parameters: { type: 'object', properties: {} },
    },
  },
];

// ─── Category Defaults ──────────────────────────────────────

/** Sensible color + icon defaults for common category names. */
const CATEGORY_DEFAULTS: Record<string, { color: string; icon: string }> = {
  programming: { color: '#3b82f6', icon: '💻' },
  mathematics: { color: '#8b5cf6', icon: '🔢' },
  science: { color: '#10b981', icon: '🔬' },
  languages: { color: '#f59e0b', icon: '🌐' },
  music: { color: '#ec4899', icon: '🎵' },
  art: { color: '#f43f5e', icon: '🎨' },
  writing: { color: '#6366f1', icon: '✍️' },
  design: { color: '#14b8a6', icon: '🎯' },
  health: { color: '#22c55e', icon: '💪' },
  finance: { color: '#eab308', icon: '💰' },
  cooking: { color: '#f97316', icon: '🍳' },
  history: { color: '#a3854a', icon: '📜' },
  philosophy: { color: '#7c3aed', icon: '🤔' },
  engineering: { color: '#64748b', icon: '⚙️' },
  data: { color: '#06b6d4', icon: '📊' },
};

function getCategoryDefaults(name: string): { color: string; icon: string } {
  const lower = name.toLowerCase();
  for (const [key, val] of Object.entries(CATEGORY_DEFAULTS)) {
    if (lower.includes(key)) return val;
  }
  // Fallback: generate a deterministic color from the name
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const hue = Math.abs(hash) % 360;
  return { color: `hsl(${hue}, 60%, 50%)`, icon: '📚' };
}

// ─── Tool Execution ─────────────────────────────────────────

function executeLogLearningSession(args: {
  skill_name: string;
  duration_minutes?: number;
  effort?: number;
  notes?: string;
  category_name?: string;
}): object {
  // If a category is provided, ensure it exists
  if (args.category_name) {
    const existingCat = getAllCategories().find(
      (c) => c.name.toLowerCase() === args.category_name!.toLowerCase(),
    );
    if (!existingCat) {
      const defaults = getCategoryDefaults(args.category_name);
      createCategory(args.category_name, defaults.color, defaults.icon);
    }
  }

  const result = logSession({
    skillName: args.skill_name,
    notes: args.notes || '',
    effort: args.effort ?? 3,
    durationMinutes: args.duration_minutes ?? 30,
    categoryName: args.category_name ?? null,
  });

  return result;
}

function executeCreateSkillRelationship(args: {
  source_skill: string;
  target_skill: string;
  relationship_type: string;
}): object {
  const source = getSkillByName(args.source_skill);
  const target = getSkillByName(args.target_skill);

  if (!source) {
    return {
      success: false,
      error: `Skill "${args.source_skill}" not found. Log a session for it first.`,
    };
  }
  if (!target) {
    return {
      success: false,
      error: `Skill "${args.target_skill}" not found. Log a session for it first.`,
    };
  }

  try {
    const edge = createEdge(source.id, target.id, args.relationship_type);
    return {
      success: true,
      edge: {
        id: edge.id,
        source: args.source_skill,
        target: args.target_skill,
        type: args.relationship_type,
      },
    };
  } catch (err: any) {
    return {
      success: false,
      error: err.message || 'Failed to create relationship',
    };
  }
}

function executeGetUserProgress(): object {
  const stats = getUserStats();
  const skills = getAllSkills();
  const categories = getAllCategories();

  return {
    stats: {
      level: stats.player_level,
      total_xp: stats.total_xp,
      total_skills: stats.total_skills,
      total_logs: stats.total_logs,
      current_streak: stats.current_streak,
      longest_streak: stats.longest_streak,
      achievements_earned: stats.achievements_earned,
      categories_explored: stats.total_categories_explored,
    },
    skills: skills.map((s) => ({
      name: s.name,
      total_xp: s.total_xp,
      mastery_level: s.mastery_level,
      log_count: s.log_count,
    })),
    categories: categories.map((c) => c.name),
  };
}

function executeTool(name: string, args: any): object {
  switch (name) {
    case 'log_learning_session':
      return executeLogLearningSession(args);
    case 'create_skill_relationship':
      return executeCreateSkillRelationship(args);
    case 'get_user_progress':
      return executeGetUserProgress();
    default:
      return { error: `Unknown tool: ${name}` };
  }
}

// ─── System Prompt Builder ──────────────────────────────────

function buildSystemPrompt(): string {
  const stats = getUserStats();
  const skills = getAllSkills();
  const categories = getAllCategories();

  const skillList =
    skills.length > 0
      ? skills.map((s) => `${s.name} (XP: ${s.total_xp}, Mastery: ${s.mastery_level})`).join(', ')
      : 'None yet';

  const categoryList =
    categories.length > 0 ? categories.map((c) => c.name).join(', ') : 'None yet';

  return `You are a learning coach for the Skill Tree app. The user logs what they've learned, and you help track their progress.

Current stats:
- Level: ${stats.player_level}, Total XP: ${stats.total_xp}
- Skills: ${skillList}
- Categories: ${categoryList}

When the user describes a learning session, use log_learning_session to record it.
When skills are related, use create_skill_relationship to connect them in the graph.
Be encouraging but concise. After logging, briefly celebrate their progress.

If the user asks about their progress, use get_user_progress.

For category_name, use an existing category when it fits, or create a sensible new one.
Always include a category_name when logging sessions.`;
}

// ─── Main Chat Processor ────────────────────────────────────

export async function processChat(
  messages: Array<{ role: string; content: string }>,
): Promise<{
  content: string;
  actions: Array<{ type: string; data: any }>;
}> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey || apiKey === 'your-key-here') {
    throw new Error(
      'API key not configured. Set OPENROUTER_API_KEY in your .env file.',
    );
  }

  const systemPrompt = buildSystemPrompt();
  const actions: Array<{ type: string; data: any }> = [];

  // Build the full message list with system prompt
  let conversationMessages: Array<{ role: string; content: string; tool_call_id?: string; name?: string }> = [
    { role: 'system', content: systemPrompt },
    ...messages,
  ];

  // Tool call loop: keep calling until we get a final text response
  const MAX_ROUNDS = 5;
  for (let round = 0; round < MAX_ROUNDS; round++) {
    const response = await fetch(OPENROUTER_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: MODEL,
        messages: conversationMessages,
        tools,
        tool_choice: 'auto',
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(
        `OpenRouter API error (${response.status}): ${errorBody}`,
      );
    }

    const data = await response.json();
    const choice = data.choices?.[0];

    if (!choice) {
      throw new Error('No response from AI model');
    }

    const message = choice.message;

    // If the model wants to call tools
    if (message.tool_calls && message.tool_calls.length > 0) {
      // Add assistant message with tool calls to conversation
      conversationMessages.push({
        role: 'assistant',
        content: message.content || '',
        ...({ tool_calls: message.tool_calls } as any),
      });

      // Execute each tool call and add results
      for (const toolCall of message.tool_calls) {
        const fnName = toolCall.function.name;
        let fnArgs: any;
        try {
          fnArgs =
            typeof toolCall.function.arguments === 'string'
              ? JSON.parse(toolCall.function.arguments)
              : toolCall.function.arguments;
        } catch {
          fnArgs = {};
        }

        const result = executeTool(fnName, fnArgs);
        actions.push({ type: fnName, data: result });

        conversationMessages.push({
          role: 'tool',
          content: JSON.stringify(result),
          tool_call_id: toolCall.id,
          name: fnName,
        });
      }

      // Continue the loop to get the next response
      continue;
    }

    // No tool calls -- this is the final text response
    return {
      content: message.content || '',
      actions,
    };
  }

  // If we exhausted rounds, return whatever content we have
  return {
    content:
      'I processed your request but hit the tool-call limit. Here is what was done so far.',
    actions,
  };
}
