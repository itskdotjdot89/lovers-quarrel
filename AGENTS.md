
## Architecture notes
- New AI features call the Lovable AI Gateway through its SDK in `supabase/functions/_shared/coach-ai.ts`; why: one place for model, structured output and error mapping.
- Couple data (diary, album, daily answers, history, saved dates) is stored per user; a linked partner reads it through the `my_partner_id()` database function in RLS; why: no row copying on link/unlink.
- Tables not yet in the generated types are read through the untyped client in `src/lib/db.ts`; why: generated types must not be edited by hand.
- Tabbed screens render inside `components/app/AppLayout`; full-screen flows use `components/app/Screen`; Pro gating goes through `usePaywall()`.
- Rules that decide what the app allows live as pure functions in `src/lib` with tests in `src/test`.
