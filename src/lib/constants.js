// Must match the check constraints in supabase/migrations.
export const AI_TOOLS = ['ChatGPT', 'Claude', 'Copilot', 'Gemini', 'Other']

export const STATUSES = ['Idea', 'Testing', 'In use', 'Rejected']

// Filled in automatically by the categorize-use-case Edge Function.
export const CATEGORIES = ['Writing', 'Analysis', 'Customer support', 'Coding', 'Research', 'Automation', 'Other']

// Text colour for each status, the same in every theme.
export const STATUS_COLORS = {
  Idea: 'text-stamp-idea',
  Testing: 'text-stamp-testing',
  'In use': 'text-stamp-inuse',
  Rejected: 'text-stamp-rejected',
}

// Supabase gives no error when an update or delete matches no row (deleted meanwhile,
// or blocked by the security rules). So we ask for the row back and show this if none comes.
export const NO_ROW_MESSAGE = 'this use case no longer exists, or you are not allowed to change it. Refresh the page.'
