# Open items

Three lists: what is not yet verified, the assumptions made during the build that need a
decision, and the questions that were already open in the design hand-off.

## 1. Not yet verified or not yet done

| Item | State |
|---|---|
| Supabase connection (`src/data/supabaseApi.ts`) | The project is reachable with the publishable key and a refused sign-in is handled correctly. Reading and writing data is untested until the database scripts are applied and the `pisga` schema is exposed. Expect small fixes at that point |
| Public sign-up on the Supabase project | **Still enabled** when checked on 19.11.2026. It must be disabled before any account is created (mandatory rule for the shared project) |
| Database scripts on Supabase | Verified on local PostgreSQL 16 with stand-ins for Supabase's `auth` and `storage` schemas. Not yet applied to a Supabase project |
| Provisioning script | Only `--dry-run` has been run |
| Advisor Edge Function | Placeholder. Not implemented, not deployed, not tested |
| Cloudflare deployment | Live at the Worker's `workers.dev` address since 19.11.2026. No custom domain yet |
| Supabase data access | Database scripts applied and verified by count on the project; sign-up disabled; `pisga` schema exposed. The screens have still not been run against it with a participant account |
| Brand typeface | No licensed Ploni web files yet. The OTF files supplied with both design packages are byte-identical to a download marked "free for personal use"; they were not added to the repository (which is public) or to the site. The design system states that NGG holds a licence for internal use; whether it covers serving the typeface on this website needs confirming with the foundry. The interface is set in Assistant, the documented fallback, until then |
| Accessibility | Built to the hand-off's rules (44px targets, focus ring, real controls, text alternatives for charts). No screen-reader or formal audit has been done |
| Automated browser tests, continuous integration | Not set up. Screens were checked by scripted browser runs during the build, in demo mode |
| Editing a session's speakers | The list is replaced in two database calls, not one transaction. A failure between them would leave the session without speakers until saved again |
| Account management in the app | None, by design. Accounts and roles are managed only by the provisioning script |

## 2. Assumptions made during the build

Each of these was needed to complete a screen or a rule that the hand-off does not define.
They are stated here so that they can be confirmed or changed.

### Hosting and repository

1. **Cloudflare, Worker or Pages.** The hand-off records Cloudflare as decided and proposes
   Workers with Static Assets over Pages. Pages was then requested, while the repository
   was in fact connected to a Worker (`pisga-site`). The repository is prepared for both;
   one of them must be chosen and the other disconnected.
2. **The GitHub repository is public.** Brand files and programme details in it are visible
   to anyone. A decision on visibility is needed before further material is added.

### Design system (redesign of December 2026)

The interface was restyled to the design system derived from the "פסגה – המסע הניהולי" logo.
That system draws four screens (login, home, my journey, advisor) and names three more as
"not drawn yet". The points below are where the build had to decide.

3. **Navigation follows the design system.** Desktop header: בית, המסע שלי, מפגשים, חומרי
   למידה, היועץ האישי, with the profile behind the avatar. Mobile tab bar: בית, המסע, חומרים,
   היועץ, פרופיל. On mobile the sessions are reached from the home and journey screens and
   from the profile. Staff see ניהול תוכן in place of the journey and advisor; mentors see
   neither.
4. **"המסע שלי" holds the former journal.** Journey map, progress, north star, mapping,
   and the stations with their reflections are on that screen.
5. **The project has no place in the new navigation.** It is empty by decision; it is linked
   from the journey screen and from the profile.
6. **Not built, although drawn:** the notifications button (the site has no notifications)
   and the microphone button in the advisor (voice is an open decision and the microphone is
   disabled by the site's security policy). A button that does nothing was not added.
7. **Not built, although drawn:** the footer link "פנייה לצוות התוכנית". No contact address
   has been supplied.
8. **Journey map with twelve stations.** The mock-ups show six. With twelve, markers are
   drawn slightly smaller and only the next session and the summit are labelled; the list
   under the map names every station. The path starts at the first session and the summit
   is session 12.
9. **"המשימה הבאה" on the home screen** shows the mapping questionnaire while it is open,
   with its progress, and afterwards the latest reflection not yet written.
10. **"הוספה ליומן"** downloads an all-day calendar entry for the session (the programme has
    no timetable).
11. **"חומרי למידה"** lists the published materials of all sessions, filtered by session. The
    type shown (מצגת, מסמך, סרטון, קישור, קובץ) is taken from the file extension, or for a
    link from its address (see 37–41).
12. **Profile** shows name, e-mail and role, links to the sessions and the project, and
    the sign-out button.
13. **Screens without a drawing** (sessions, session page, materials, profile, questionnaire,
    leadership map, reflection, export, content management) were built from the system's
    components.
14. **Suggestion pills in the advisor are 44 px high**, not 40 px as in the component table,
    to keep the system's own 44 px touch-target rule.
15. **Status tags.** "הושלם", "הבא", "בקרוב" describe where a session stands. The former
    amber and green tags were replaced by the system's three tag styles.

### Sessions

16. A session counts as completed when staff mark it completed, or automatically from the
   day after its date.
17. The "next session" is the lowest-numbered session not yet completed, even if its date is
   undetermined; the home card then shows no date row. On the day itself the card
   reads `היום`, the day before `מחר`.
18. A session's date, location and guest speakers are shown as one row each, with an icon,
   by the same component on the sessions list, the session page and the home card. A detail
   that has not been entered is left out with its icon (decision of December 2026). A missing
   title is still worded `נושא המפגש: טרם נקבע`; the journey stations and the content
   management list still word a missing date or location as `טרם נקבע`.
19. Session 02 was seeded as `Leaving Gravity · ODT`, gate 01, as it appears in the screens.

### Mapping questionnaire

The questionnaire follows the document "פסגה | פרופיל המנהיגות שלי 2035" supplied on
3 December 2026: 21 statements, three per gate, a five-step scale, and two closing questions.
Its wording is data (migration `20261203000001_pisga_mapping_2035.sql`) and is edited by staff
in content management; only the five scale labels are interface text.

20. Staff publish the questionnaire with a switch; it can be published only when all 21
    statements and both closing questions exist. Until then participants see `בהכנה`.
21. Answers save one by one. When the participant sends the questionnaire, the round is
    locked and cannot be edited; the database refuses any later change.
22. The opening round does not close on the date of session 1; it stays available until it
    is completed, or until the closing round opens. The closing round opens on the date of
    session 12. The two rounds are worded `תחילת המסע` and `סיום המסע`.
23. `להיגד הקודם` and `להיגד הבא` links let an answer be reviewed before sending.
24. On the leadership map the main button reads `חזרה למסע שלי`; nothing remains to be
    saved at that point.
25. With both rounds completed, the map shows the opening round as a dashed violet outline
    and the closing round as the solid navy shape, with a worded legend and a table of
    before, after and change for each gate.
25a. **Order of the statements.** Statements are shown one per screen, mixed and without the
    gate's name. The order is fixed for each participant and round (derived from the account
    and the round), so a participant who leaves continues where they stopped. The two rounds
    of one participant are mixed differently.
25b. **Scores.** A gate's score is the mean of its three statements, rounded to one decimal
    place. Strengths are the two highest gates and development focus the two lowest; equal
    scores are ordered by gate number, and a gate is never listed in both. The change column
    is the difference of the two rounded scores, so the table adds up as shown.
25c. **Closing questions.** Choosing exactly two gates is required to send the questionnaire;
    the open question may be left empty. **Awaiting confirmation.**
25d. **Wording of the closing round.** The supplied instructions and closing questions speak of
    the start of the journey. Staff can enter separate instructions for the closing round;
    when that field is empty the opening round's instructions are shown. The two closing
    questions are the same in both rounds. **Awaiting confirmation.**
25e. **Where the questionnaire is reached.** The page of session 1 carries the opening round and
    the page of session 12 the closing round, each as a task card; every session page carries
    its reflection, locked with its opening date until the session's date. The same tasks
    remain on "המסע שלי" and on the home screen.
25f. **Chart.** The radar is drawn with Recharts, loaded only when a map is opened. Axis labels
    are the gate number and name; the scale runs from the centre (0) to 5 with a ring for
    each score from 1 to 5, as in the sample chart of the supplied document.
25g. **No staff reports.** Staff cannot read participants' answers: the database has no policy
    that would allow it. Reports and exports for staff were not built, by decision.

### Journal

26. A station opens at 00:00 Israel time on its session's date. Reflection questions are
    hidden from participants by the database until then.
27. The north-star sentence is collected by a question of type `כוכב הצפון`, which staff
    place in any session. One version is kept per session; the journal shows the latest.
28. The reflection questions shown in design screen 10 were treated as illustrative and were
    **not** loaded, because the hand-off states that the questions are not included.
29. Each station shows the state of its reflection in words: `הרפלקציה תיפתח ב־…` before the
    date, `הרפלקציה פתוחה לכתיבה` from the date, `הרפלקציה נכתבה` once anything has been written.
30. **Export** opens a print-ready summary (north star and its history, mapping averages and
    open answers, reflection answers) and uses the browser's print dialog to save a PDF.
    It is produced on the participant's device; nothing is sent to a server.
31. A reflection question that participants have already answered cannot be removed, only
    reworded.

### Learning materials (December 2026)

37. **Files and links.** Staff add materials under `ניהול תוכן` → `חומרי למידה`, or on a
    session's edit page. A material is an uploaded file or a link; every material belongs to
    a session. Materials that are not tied to a session were not built.
38. **Publishing.** Each material is published or a draft. Participants and mentors see
    published materials only; staff see drafts, marked `טיוטה`, in content management only.
    The add form publishes at once by default; the box can be cleared to keep a draft. The
    same rule applies to stored files: a participant cannot download the file of a draft.
39. **Links.** A link must be a full `https://` address, checked in the browser and by the
    database. YouTube and Vimeo links are shown as videos, any other address as a link. Links
    open in a new tab and are not embedded in the site, which keeps the content-security
    policy unchanged and avoids third-party cookies inside the site.
40. **File size.** The form refuses files over 50 MB and suggests a link instead. Supabase has
    its own upload limit per project, which may be lower; it was not checked.
41. **Removing** a material deletes its row and, for a file, the stored file. Hiding
    (`הסתרה`) keeps both and only withdraws the material from participants.

### Advisor

32. The advisor is switched off by default and shows a "being prepared" state. The
    conversation screen is built and is visible in demo mode.
33. Conversations are held in memory for the current visit only and are not stored,
    pending the decisions on retention.

### Accounts

34. Minimum password length is 10 characters (to be mirrored in Supabase).
35. First-time password set-up uses the password-reset link. The screens for requesting a
    link and setting a password were added; the design has none.
36. A user of another NGG app who signs in without a Pisga membership sees a "no access"
    notice and no data.

## 3. Wording awaiting approval

All interface copy is in `src/content/strings.ts`.

- The Hebrew labels the hand-off marks as proposed (`יומן מסע`, `מיפוי נקודת היציאה`,
  `היועץ האישי`, `כוכב הצפון שלי`, `מפת המנהיגות שלי`).
- Wording added during the build: password screens, error and save messages, the
  closing-round labels, missing-detail labels, reflection states, the export document,
  the "being prepared" states, the task card, the materials and profile screens, and the
  whole content-management area.
- The design system's own wording was adopted where it gives any (login title and line,
  home heading and intro, button labels, advisor subtitle, footer line).
- Session titles in English (`Leaving Gravity`) remain as supplied; the conflict with the
  rule against English names on participant-facing surfaces is still open.

## 4. Questions open since the hand-off

| # | Question | Effect on the build |
|---|---|---|
| 1 | Advisor: voice, written chat, or both | Decides the advisor screen, the data model for conversations and the Edge Function. The current screen assumes written chat |
| 2 | Approval of Hebrew labels; English session titles | Text changes in `strings.ts` and in the session data |
| 3 | Maccabi's approval of the branding; data location; sending programme content to an AI provider | Branding changes are confined to `src/theme/brand.ts`. Data-location requirements bear on the Supabase region and on the advisor provider; Cloudflare serves only the static files |
| 4 | Retention of advisor conversations at the provider | Must be settled before the advisor is switched on |
| 5 | Is the journal required on 30.12.2026 | The journal is built; reflection questions for session 1 must be entered before that date |
| 6 | E-mail service for password set-up and reset | Required before accounts are announced to participants |
| 7 | The domain | Needed for Cloudflare Pages, for Supabase redirect URLs and for the advisor function's allowed origin |
| 8 | The device participants mostly use | Both phone and desktop layouts now exist |
