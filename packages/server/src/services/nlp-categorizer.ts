export interface ParsedInput {
  skillName: string;
  categoryGuess: string | null;
  durationMinutes: number;
  effort: number;
  notes: string;
}

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  'Programming': ['javascript', 'typescript', 'python', 'java', 'rust', 'go', 'golang', 'c++', 'cpp', 'ruby', 'php', 'swift', 'kotlin', 'coding', 'programming', 'code', 'algorithm', 'data structure', 'node.js', 'nodejs'],
  'Mathematics': ['math', 'algebra', 'calculus', 'geometry', 'statistics', 'probability', 'linear algebra', 'discrete', 'trigonometry'],
  'Data Science': ['data science', 'data analysis', 'pandas', 'numpy', 'jupyter', 'visualization', 'analytics', 'tableau', 'power bi'],
  'Web Development': ['html', 'css', 'react', 'vue', 'angular', 'svelte', 'web', 'frontend', 'front-end', 'backend', 'back-end', 'nextjs', 'next.js', 'tailwind', 'sass'],
  'DevOps': ['docker', 'kubernetes', 'k8s', 'ci/cd', 'jenkins', 'terraform', 'ansible', 'devops', 'git', 'github', 'gitlab', 'deployment', 'infrastructure'],
  'Design': ['design', 'ui', 'ux', 'figma', 'sketch', 'photoshop', 'illustrator', 'wireframe', 'prototype', 'typography', 'color theory'],
  'Machine Learning': ['machine learning', 'ml', 'deep learning', 'neural network', 'tensorflow', 'pytorch', 'ai', 'artificial intelligence', 'nlp', 'computer vision', 'model training'],
  'Security': ['security', 'cybersecurity', 'encryption', 'hacking', 'penetration testing', 'firewall', 'authentication', 'oauth', 'vulnerability'],
  'Databases': ['sql', 'database', 'postgres', 'mysql', 'mongodb', 'redis', 'sqlite', 'nosql', 'orm', 'query', 'schema'],
  'Networking': ['networking', 'tcp', 'udp', 'http', 'dns', 'ip', 'routing', 'protocol', 'network', 'socket', 'api'],
  'Mobile Development': ['mobile', 'ios', 'android', 'react native', 'flutter', 'xamarin', 'swift ui', 'swiftui', 'app development'],
  'Cloud Computing': ['cloud', 'aws', 'azure', 'gcp', 'google cloud', 'lambda', 's3', 'ec2', 'serverless', 'saas', 'paas'],
  'Languages': ['spanish', 'french', 'german', 'japanese', 'chinese', 'mandarin', 'korean', 'language learning', 'duolingo', 'grammar', 'vocabulary'],
  'Soft Skills': ['communication', 'leadership', 'management', 'presentation', 'public speaking', 'teamwork', 'negotiation', 'time management'],
  'Science': ['physics', 'chemistry', 'biology', 'astronomy', 'science', 'experiment', 'research', 'quantum', 'molecular'],
};

const ACTION_VERBS = ['studied', 'learned', 'practiced', 'worked on', 'reviewed', 'built', 'read about', 'explored', 'completed', 'finished', 'started', 'continued', 'did', 'spent time on', 'focused on', 'deep dived into', 'researched'];

const DURATION_PATTERNS: [RegExp, (match: RegExpMatchArray) => number][] = [
  [/(\d+(?:\.\d+)?)\s*h(?:ou)?r?s?/i, (m) => Math.round(parseFloat(m[1]) * 60)],
  [/(\d+)\s*min(?:ute)?s?/i, (m) => parseInt(m[1], 10)],
  [/(\d+(?:\.\d+)?)\s*hours?\s*(?:and\s*)?(\d+)\s*min(?:ute)?s?/i, (m) => Math.round(parseFloat(m[1]) * 60) + parseInt(m[2], 10)],
];

const HIGH_EFFORT_WORDS = ['deep dive', 'intensive', 'intense', 'hard', 'challenging', 'difficult', 'grueling', 'marathon', 'thorough', 'exhaustive', 'complex'];
const MEDIUM_HIGH_EFFORT_WORDS = ['studied', 'learned', 'focused', 'concentrated', 'worked hard'];
const LOW_EFFORT_WORDS = ['briefly', 'quick', 'glanced', 'skimmed', 'browsed', 'casually', 'light', 'simple', 'easy', 'intro'];

export function parseNaturalInput(input: string): ParsedInput {
  const lowerInput = input.toLowerCase();

  // Extract duration
  let durationMinutes = 30; // default
  for (const [pattern, extractor] of DURATION_PATTERNS) {
    const match = lowerInput.match(pattern);
    if (match) {
      durationMinutes = extractor(match);
      break;
    }
  }

  // Extract effort level
  let effort = 3; // default
  if (HIGH_EFFORT_WORDS.some(w => lowerInput.includes(w))) {
    effort = 5;
  } else if (MEDIUM_HIGH_EFFORT_WORDS.some(w => lowerInput.includes(w))) {
    effort = 4;
  } else if (LOW_EFFORT_WORDS.some(w => lowerInput.includes(w))) {
    effort = Math.random() < 0.5 ? 1 : 2;
  }

  // Extract skill name
  let skillName = extractSkillName(input, lowerInput);

  // Guess category
  let categoryGuess: string | null = null;
  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    if (keywords.some(kw => lowerInput.includes(kw))) {
      categoryGuess = category;
      break;
    }
  }

  // Clean notes — just the original input
  const notes = input.trim();

  return {
    skillName,
    categoryGuess,
    durationMinutes,
    effort,
    notes,
  };
}

function extractSkillName(input: string, lowerInput: string): string {
  // Try to extract the noun phrase after an action verb
  for (const verb of ACTION_VERBS) {
    const idx = lowerInput.indexOf(verb);
    if (idx !== -1) {
      let rest = input.substring(idx + verb.length).trim();
      // Remove leading prepositions/articles
      rest = rest.replace(/^(a |an |the |some |about |into |with |on |in )/i, '').trim();
      // Take up to the first comma, period, or "for"
      const cutoff = rest.search(/[,.]|\bfor\b|\bfor about\b|\bduring\b/i);
      if (cutoff > 0) {
        rest = rest.substring(0, cutoff).trim();
      }
      // Remove trailing duration patterns
      for (const [pattern] of DURATION_PATTERNS) {
        rest = rest.replace(pattern, '').trim();
      }
      // Remove trailing prepositions
      rest = rest.replace(/\s+(for|during|about|in|on|at)\s*$/i, '').trim();

      if (rest.length > 0 && rest.length < 60) {
        // Capitalize first letter of each word
        return rest.replace(/\b\w/g, c => c.toUpperCase());
      }
    }
  }

  // Fallback: try to find known keywords
  for (const keywords of Object.values(CATEGORY_KEYWORDS)) {
    for (const kw of keywords) {
      if (lowerInput.includes(kw) && kw.length > 2) {
        return kw.replace(/\b\w/g, c => c.toUpperCase());
      }
    }
  }

  // Last resort: use first few meaningful words
  const words = input.split(/\s+/).filter(w => w.length > 2);
  return words.slice(0, 3).join(' ').replace(/\b\w/g, c => c.toUpperCase()) || 'General Study';
}
