-- ============ Partner link ============
CREATE TABLE public.couples (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_a uuid NOT NULL DEFAULT auth.uid(),
  user_b uuid,
  invite_code text NOT NULL UNIQUE DEFAULT upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  name_a text,
  name_b text,
  created_at timestamptz NOT NULL DEFAULT now(),
  linked_at timestamptz
);
CREATE UNIQUE INDEX couples_user_a_key ON public.couples (user_a);
CREATE UNIQUE INDEX couples_user_b_key ON public.couples (user_b) WHERE user_b IS NOT NULL;

GRANT SELECT, INSERT, DELETE ON public.couples TO authenticated;
GRANT ALL ON public.couples TO service_role;
ALTER TABLE public.couples ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view their couple" ON public.couples
  FOR SELECT TO authenticated
  USING (user_a = (select auth.uid()) OR user_b = (select auth.uid()));
-- An invite can only be created for yourself, with no partner filled in.
CREATE POLICY "Users can create their own invite" ON public.couples
  FOR INSERT TO authenticated
  WITH CHECK (user_a = (select auth.uid()) AND user_b IS NULL AND linked_at IS NULL);
CREATE POLICY "Members can unlink" ON public.couples
  FOR DELETE TO authenticated
  USING (user_a = (select auth.uid()) OR user_b = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.my_partner_id()
RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE WHEN user_a = auth.uid() THEN user_b ELSE user_a END
  FROM public.couples
  WHERE user_b IS NOT NULL AND (user_a = auth.uid() OR user_b = auth.uid())
  LIMIT 1
$$;
REVOKE EXECUTE ON FUNCTION public.my_partner_id() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.my_partner_id() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.join_couple(_code text, _name text DEFAULT NULL)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _couple public.couples;
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'Not signed in';
  END IF;
  IF EXISTS (SELECT 1 FROM public.couples WHERE user_b IS NOT NULL AND (user_a = _uid OR user_b = _uid)) THEN
    RAISE EXCEPTION 'You are already linked to a partner';
  END IF;
  SELECT * INTO _couple FROM public.couples
    WHERE invite_code = upper(trim(_code)) AND user_b IS NULL
    FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invite code not found';
  END IF;
  IF _couple.user_a = _uid THEN
    RAISE EXCEPTION 'That is your own code';
  END IF;
  DELETE FROM public.couples WHERE user_a = _uid AND user_b IS NULL;
  UPDATE public.couples
    SET user_b = _uid, name_b = left(_name, 60), linked_at = now()
    WHERE id = _couple.id;
  RETURN _couple.id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.join_couple(text, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.join_couple(text, text) TO authenticated, service_role;

-- ============ Daily Card ============
CREATE TABLE public.daily_answers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  day date NOT NULL,
  card_index integer NOT NULL,
  answer text NOT NULL CHECK (char_length(answer) BETWEEN 1 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, day)
);
GRANT SELECT, INSERT ON public.daily_answers TO authenticated;
GRANT ALL ON public.daily_answers TO service_role;
ALTER TABLE public.daily_answers ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.answered_daily(_day date)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.daily_answers WHERE user_id = auth.uid() AND day = _day)
$$;
REVOKE EXECUTE ON FUNCTION public.answered_daily(date) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.answered_daily(date) TO authenticated, service_role;

-- Tells you whether your partner has locked in, without showing the answer.
CREATE OR REPLACE FUNCTION public.partner_daily_locked(_day date)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.daily_answers
    WHERE user_id = public.my_partner_id() AND day = _day
  )
$$;
REVOKE EXECUTE ON FUNCTION public.partner_daily_locked(date) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.partner_daily_locked(date) TO authenticated, service_role;

-- Your partner's answer stays hidden until you have locked in yours for that day.
CREATE POLICY "Own answers, and partner's once both locked in" ON public.daily_answers
  FOR SELECT TO authenticated
  USING (
    user_id = (select auth.uid())
    OR (user_id = (select public.my_partner_id()) AND public.answered_daily(day))
  );
CREATE POLICY "Users lock in their own answer" ON public.daily_answers
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

-- ============ Desire Match ============
CREATE TABLE public.desire_answers (
  user_id uuid NOT NULL DEFAULT auth.uid(),
  item_id text NOT NULL,
  answer text NOT NULL CHECK (answer IN ('yes', 'maybe', 'no')),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, item_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.desire_answers TO authenticated;
GRANT ALL ON public.desire_answers TO service_role;
ALTER TABLE public.desire_answers ENABLE ROW LEVEL SECURITY;

-- Private: only the person who answered can read their own answers.
CREATE POLICY "Users read their own desire answers" ON public.desire_answers
  FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Users add their own desire answers" ON public.desire_answers
  FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users change their own desire answers" ON public.desire_answers
  FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users delete their own desire answers" ON public.desire_answers
  FOR DELETE TO authenticated USING (user_id = (select auth.uid()));

-- Only items BOTH partners said yes or maybe to. A "no" is never returned.
CREATE OR REPLACE FUNCTION public.desire_matches()
RETURNS SETOF text
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT mine.item_id
  FROM public.desire_answers mine
  JOIN public.desire_answers theirs ON theirs.item_id = mine.item_id
  WHERE mine.user_id = auth.uid()
    AND theirs.user_id = public.my_partner_id()
    AND mine.answer IN ('yes', 'maybe')
    AND theirs.answer IN ('yes', 'maybe')
$$;
REVOKE EXECUTE ON FUNCTION public.desire_matches() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.desire_matches() TO authenticated, service_role;

-- How many items the partner has swiped on (a count only).
CREATE OR REPLACE FUNCTION public.partner_desire_count()
RETURNS integer
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT count(*)::integer FROM public.desire_answers WHERE user_id = public.my_partner_id()
$$;
REVOKE EXECUTE ON FUNCTION public.partner_desire_count() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.partner_desire_count() TO authenticated, service_role;

-- ============ Answer history (Couple Report) ============
CREATE TABLE public.answer_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  player_name text,
  card_id text NOT NULL,
  deck_id text,
  subtype text,
  question text NOT NULL,
  answer text NOT NULL CHECK (char_length(answer) BETWEEN 1 AND 4000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX answer_history_user_created_idx ON public.answer_history (user_id, created_at DESC);
GRANT SELECT, INSERT, DELETE ON public.answer_history TO authenticated;
GRANT ALL ON public.answer_history TO service_role;
ALTER TABLE public.answer_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Couple can read answer history" ON public.answer_history
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR user_id = (select public.my_partner_id()));
CREATE POLICY "Users save their own answers" ON public.answer_history
  FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users delete their own answers" ON public.answer_history
  FOR DELETE TO authenticated USING (user_id = (select auth.uid()));

-- ============ Couple diary ============
CREATE TABLE public.diary_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  author_name text,
  mood text NOT NULL,
  prompt text,
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 5000),
  entry_date date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX diary_entries_user_created_idx ON public.diary_entries (user_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.diary_entries TO authenticated;
GRANT ALL ON public.diary_entries TO service_role;
ALTER TABLE public.diary_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Couple can read the diary" ON public.diary_entries
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR user_id = (select public.my_partner_id()));
CREATE POLICY "Users write their own entries" ON public.diary_entries
  FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users edit their own entries" ON public.diary_entries
  FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users delete their own entries" ON public.diary_entries
  FOR DELETE TO authenticated USING (user_id = (select auth.uid()));

-- ============ Private photo album ============
CREATE TABLE public.album_photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  storage_path text NOT NULL UNIQUE,
  caption text CHECK (caption IS NULL OR char_length(caption) <= 300),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX album_photos_user_created_idx ON public.album_photos (user_id, created_at DESC);
GRANT SELECT, INSERT, DELETE ON public.album_photos TO authenticated;
GRANT ALL ON public.album_photos TO service_role;
ALTER TABLE public.album_photos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Couple can view the album" ON public.album_photos
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR user_id = (select public.my_partner_id()));
CREATE POLICY "Users add their own photos" ON public.album_photos
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (select auth.uid()) AND storage_path LIKE (select auth.uid())::text || '/%');
CREATE POLICY "Users delete their own photos" ON public.album_photos
  FOR DELETE TO authenticated USING (user_id = (select auth.uid()));

-- Files live in the private "couple-album" bucket under <user id>/<file>.
CREATE POLICY "Couple can view album files" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'couple-album'
    AND (
      (storage.foldername(name))[1] = (select auth.uid())::text
      OR (storage.foldername(name))[1] = (select public.my_partner_id())::text
    )
  );
CREATE POLICY "Users upload their own album files" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'couple-album' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "Users delete their own album files" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'couple-album' AND (storage.foldername(name))[1] = (select auth.uid())::text);

-- ============ Saved date ideas ============
CREATE TABLE public.saved_date_ideas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  title text NOT NULL,
  idea jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, title)
);
GRANT SELECT, INSERT, DELETE ON public.saved_date_ideas TO authenticated;
GRANT ALL ON public.saved_date_ideas TO service_role;
ALTER TABLE public.saved_date_ideas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Couple can view saved date ideas" ON public.saved_date_ideas
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR user_id = (select public.my_partner_id()));
CREATE POLICY "Users save their own date ideas" ON public.saved_date_ideas
  FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users remove their own date ideas" ON public.saved_date_ideas
  FOR DELETE TO authenticated USING (user_id = (select auth.uid()));

-- ============ Winter Nights monthly pack ============
INSERT INTO public.cards (deck_id, subtype, text, choice_a, choice_b, spice) VALUES
  ('winter', 'this_or_that', 'Snowed in together: board games or under the blankets?', 'Board games', 'Under the blankets', 'standard'),
  ('winter', 'open_ended', 'What holiday tradition do you want us to start this year?', NULL, NULL, 'soft'),
  ('winter', 'say_sip_strip', 'What''s the best gift I could give you that costs nothing?', NULL, NULL, 'soft'),
  ('winter', 'this_or_that', 'Ugly sweater party or a quiet night by the fire?', 'Sweater party', 'Quiet night in', 'soft'),
  ('winter', 'open_ended', 'What memory from this year with me do you want to keep forever?', NULL, NULL, 'soft'),
  ('winter', 'open_ended', 'What is one thing you want us to leave behind in this year?', NULL, NULL, 'standard'),
  ('winter', 'say_sip_strip', 'Describe how you would keep me warm tonight.', NULL, NULL, 'spicy'),
  ('winter', 'this_or_that', 'Mistletoe kiss: quick peck or make it count?', 'Quick peck', 'Make it count', 'standard'),
  ('winter', 'open_ended', 'What is your wish for us in the new year?', NULL, NULL, 'soft'),
  ('winter', 'open_ended', 'What''s a winter fantasy you''ve never told me about?', NULL, NULL, 'spicy'),
  ('winter', 'say_sip_strip', 'Which of my holiday habits secretly drives you crazy?', NULL, NULL, 'standard'),
  ('winter', 'this_or_that', 'New Year''s Eve: big party or just the two of us?', 'Big party', 'Just us', 'soft');