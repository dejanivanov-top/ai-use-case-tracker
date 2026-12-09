-- Asks the Edge Function for a category for every use case that has none yet.
-- Run it in the Supabase SQL editor:
--   * once after setup, to categorize the 12 sample use cases, and
--   * any time later if some use cases still show "Categorizing…"
--     (for example because the Anthropic API was down for a moment).
-- Each use case is one Claude request. Results appear within a few seconds.

select count(*) as requests_sent
from (
  select public.request_use_case_category(id, title, problem)
  from public.use_cases
  where category is null
) as sent;

-- Wait a few seconds, then see what came back:
-- select title, category from public.use_cases order by category nulls first;
--
-- If categories stay empty, the last answers from the Edge Function explain why:
-- select status_code, content from net._http_response order by created desc limit 5;
