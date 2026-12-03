-- Pisga companion app · the questionnaire "פרופיל המנהיגות שלי 2035"
--
-- What this script changes
--   1. Three statements per gate instead of two, each with the name of the skill it measures.
--   2. The closing question "which two gates" is stored beside the open answer.
--   3. A round can be completed only when two gates were chosen.
--   4. The questionnaire's wording as supplied on 3 December 2026: the 21 statements, the
--      title, the instructions and the two closing questions. Staff can edit all of it
--      afterwards in the content-management screens.
--
-- The statements already stored are REPLACED by the 21 supplied ones. Answers are attached
-- to statements, so the script stops if any participant has already answered.

do $$
begin
  if exists (select 1 from pisga.mapping_responses) or exists (select 1 from pisga.mapping_completions) then
    raise exception 'Participants have already answered the questionnaire. Replacing the statements would attach their answers to different wording. Nothing was changed.';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- 1. Statements: three per gate, with the name of the skill
-- ---------------------------------------------------------------------------

alter table pisga.mapping_statements add column title text not null default '';
comment on column pisga.mapping_statements.title is
  'Name of the skill the statement measures. Shown to staff and in summaries, never while the participant answers.';

alter table pisga.mapping_statements drop constraint mapping_statements_sort_order_check;
alter table pisga.mapping_statements add constraint mapping_statements_sort_order_check check (sort_order between 1 and 3);

-- ---------------------------------------------------------------------------
-- 2. The two gates a participant chooses to focus on, per round
-- ---------------------------------------------------------------------------

alter table pisga.mapping_open_answers
  add column focus_gates smallint[] not null default '{}'
  constraint mapping_open_answers_focus_gates_check check (
    cardinality(focus_gates) <= 2
    and (cardinality(focus_gates) = 0 or array_ndims(focus_gates) = 1)
    and focus_gates <@ array[1, 2, 3, 4, 5, 6, 7]::smallint[]
    and (cardinality(focus_gates) < 2 or focus_gates[1] <> focus_gates[2])
  );
comment on column pisga.mapping_open_answers.focus_gates is
  'The gates the participant wants at the centre of their development. Exactly two are required to complete the round.';

-- ---------------------------------------------------------------------------
-- 3. Completion requires every statement answered and two gates chosen
-- ---------------------------------------------------------------------------

create function pisga_private.mapping_focus_chosen(p_round text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from pisga.mapping_open_answers o
    where o.user_id = (select auth.uid()) and o.round = p_round and cardinality(o.focus_gates) = 2
  )
$$;
revoke all on function pisga_private.mapping_focus_chosen(text) from public;
grant execute on function pisga_private.mapping_focus_chosen(text) to authenticated, service_role;

drop policy mapping_completions_insert_own on pisga.mapping_completions;
create policy mapping_completions_insert_own on pisga.mapping_completions
  for insert to authenticated
  with check (
    user_id = (select auth.uid()) and (select pisga_private.is_participant())
    and pisga_private.mapping_round_is_open(round)
    and pisga_private.mapping_all_answered(round)
    and pisga_private.mapping_focus_chosen(round)
  );

-- ---------------------------------------------------------------------------
-- 4. Wording
-- ---------------------------------------------------------------------------

update pisga.gates set title = 'מנהיגות רבודה בעידן ה־AI' where number = 3;

insert into pisga.mapping_statements (gate_number, sort_order, title, body) values
  (1, 1, 'התבוננות עצמית', 'אני מקדיש זמן לבחינה ביקורתית של העשייה הניהולית שלי ולהפקת תובנות ממנה.'),
  (1, 2, 'מודעות לדפוסי ההובלה האישיים', 'אני מזהה כיצד דפוסי ההובלה שלי משפיעים על המנהלים, העובדים והמערכת.'),
  (1, 3, 'החזקת כמה נקודות מבט בו־זמנית', 'אני מסוגל לבחון סוגיות ניהוליות מנקודות מבט שונות, גם כאשר הן מנוגדות לעמדתי.'),
  (2, 1, 'חשיבה מערכתית וארוכת טווח', 'אני מקבל החלטות מתוך ראייה כלל־ארגונית והבנת השלכותיהן לטווח הארוך.'),
  (2, 2, 'קריאה של האקוסיסטם הארגוני, מגמות ושינויים', 'אני מזהה מגמות ושינויים בסביבה הפנימית והחיצונית ומבין את השלכותיהם על הארגון.'),
  (2, 3, 'תרגום אסטרטגיה לעשייה ניהולית', 'אני מתרגם את האסטרטגיה הארגונית לסדרי עדיפויות, החלטות ומהלכים בתחום האחריות שלי.'),
  (3, 1, 'אוריינות דיגיטלית וזיהוי מגמות', 'אני מבין מגמות טכנולוגיות מתפתחות ומזהה את ההזדמנויות והאתגרים שהן מייצרות עבור הארגון.'),
  (3, 2, 'חשיבה יזמית ופורצת דרך', 'אני יוזם מהלכים המייצרים ערך חדש לארגון, מעבר לשיפור העשייה הקיימת.'),
  (3, 3, 'שימוש ב־AI כמנוע צמיחה ופרודוקטיביות', 'אני מוביל שילוב של בינה מלאכותית בתהליכי עבודה וניהול באופן המייצר ערך לארגון.'),
  (4, 1, 'גמישות ואדפטיביות תוך כדי תנועה', 'אני יודע להתאים סדרי עדיפויות ותוכניות פעולה במהירות לנוכח שינויים במציאות.'),
  (4, 2, 'קבלת החלטות בתנאי מידע חסר או מתעדכן', 'אני מקבל החלטות גם כאשר המידע שבידי חלקי, משתנה או אינו חד־משמעי.'),
  (4, 3, 'נוכחות ויציבות מנהיגותית בתנאי לחץ', 'אני מצליח לייצר תחושת יציבות, בהירות וביטחון בקרב המנהלים והעובדים גם במצבי לחץ.'),
  (5, 1, 'חשיבה ביקורתית ויצירתית', 'אני בוחן באופן ביקורתי פתרונות ותהליכים קיימים ומחפש חלופות שאינן מובנות מאליהן.'),
  (5, 2, 'הובלת טרנספורמציה תוך ערעור על הנחות יסוד', 'אני מוביל שינויים מהותיים בתהליכים ובדפוסי עבודה, גם כאשר הם מחייבים ויתור על תפיסות שהצליחו בעבר.'),
  (5, 3, 'אומץ ניהולי וקבלת החלטות תחת לחץ', 'אני מקבל החלטות ניהוליות מורכבות גם כאשר הן אינן פופולריות או מעוררות התנגדות.'),
  (6, 1, 'השפעה ללא סמכות', 'אני מצליח להניע מהלכים ולרתום אנשים גם כאשר אין לי סמכות ישירה עליהם.'),
  (6, 2, 'רישות ובניית שותפויות חוצות גבולות', 'אני בונה באופן יזום שותפויות החוצות גבולות של מחוזות, יחידות, סקטורים וארגונים.'),
  (6, 3, 'ניהול בעלי עניין ופוליטיקה ארגונית', 'אני מזהה אינטרסים, מוקדי השפעה ומתחים במערכת ויודע לנווט ביניהם לקידום מטרות ארגוניות.'),
  (7, 1, 'פיתוח אנשים וצוותים', 'אני פועל באופן יזום לפיתוח המנהלים והצוותים שבאחריותי בהתאם לצורכי הארגון בהווה ובעתיד.'),
  (7, 2, 'מנהיגות בסביבה היברידית', 'אני מתאים את דפוסי ההובלה שלי לסביבת עבודה המשלבת אנשים, טכנולוגיות ומרחבי עבודה שונים.'),
  (7, 3, 'Storytelling ורתימה', 'אני מתרגם חזון ומהלכים אסטרטגיים לסיפור ברור ומשמעותי המייצר מחויבות והנעה לפעולה.')
on conflict (gate_number, sort_order) do update set title = excluded.title, body = excluded.body;

-- Texts of the questionnaire. An existing value is kept.
insert into pisga.app_settings (key, value) values
  ('mapping_title', to_jsonb('פסגה | פרופיל המנהיגות שלי 2035'::text)),
  ('mapping_subtitle', to_jsonb('שבעה שערים – שבעה מפתחות למנהיגות העתיד'::text)),
  ('mapping_intro', to_jsonb(
    'לקראת היציאה למסע פסגה, אנו מזמינים אותך להתבונן על העשייה הניהולית שלך כיום, לזהות את הכישורים שכבר עומדים לרשותך ואת אלו שתרצה להמשיך לפתח.'
    || E'\n\n' ||
    'באיזו מידה כל אחד מההיגדים הבאים משקף את העשייה הניהולית שלך כיום?'::text)),
  ('mapping_intro_end', '""'::jsonb),
  ('mapping_focus_question', to_jsonb('אילו שני שערים היית רוצה להציב במוקד ההתפתחות האישית שלך לאורך המסע?'::text))
on conflict (key) do nothing;

update pisga.app_settings
set value = to_jsonb('איזה שינוי היית רוצה לראות באופן שבו את/ה מוביל/ה בסיום מסע פסגה?'::text)
where key = 'mapping_open_question' and value = '""'::jsonb;
