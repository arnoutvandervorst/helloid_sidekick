/* The product's version and release history, as data.

   Scheme is CalVer: YYYY.M.N — year, month, Nth release within that month
   (N resets when the month rolls over). One release = one deployed change
   set; there is no build step, so this file IS the source of truth: the
   topbar, the Settings About card, the in-app changelog drawer and the
   generated CHANGELOG.md all read from here.

   Bump rule: when a change set ships, add a new entry at the TOP of ENTRIES
   and regenerate the markdown with `NODE_OPTIONS= node make-changelog.js`.
   Entry text is English release notes — content, not UI chrome — so it is
   deliberately outside the i18n dictionaries.

   The first twelve entries are a retroactive read of the git history
   (104 commits, 2026-07-29 → 2026-08-28), grouped per feature arc. */
(function (HR) {
  'use strict';

  const ENTRIES = [
    {
      version: '2026.12.1', date: '2026-12-04',
      changes: [
        "Tenant export: a helloid-tenant.json from the helloid-portal skill loads in one drop. The reconciliation, vault, business rules, field mapping, granted entitlements and historic actions each land where their own file would, and the system configuration and entitlement actions feed the two new views.",
        "Systems (Design): every target and source system with its connector, settings, correlation, permissions, scripts and latest snapshot or import, and a thresholds table that flags systems where a mass removal would not be stopped.",
        "Entitlement actions (Design): enforcement runs per system with their progress (runs without progress for an hour are flagged as stalled), open actions, entitlements blocked by a threshold with the people they affect, and failed actions with the HelloID log."
      ]
    },
    {
      version: '2026.11.3', date: '2026-11-18',
      changes: [
        "Rule journey (Design): the business-rule export explained in four steps. Explore puts every rule in a plain sentence and lets you search and filter on rule, department, title or entitlement, and shows which rules grant the same entitlement. Stack picks a person from the vault, or a profile made from the values the rules select on, and shows the rules stacking layer by layer: what each adds and what was already there. Timeline follows one person through their contracts, with a lane per rule, the stacked total on top, and zoom on a joiner, mover or leaver; stretches that hold only through a rule's time frame are hatched. Tidy up lists rules that add nothing, entitlements granted twice except in the time frame, drafts and rules that reach few people, over a rules × entitlements matrix.",
        "Business rules: \"Person: active\" now needs an active contract, as in HelloID. People whose contracts have all ended no longer match any rule, so the selected-people counts can drop."
      ]
    },
    {
      version: '2026.11.2', date: '2026-11-16',
      changes: [
        "A published dashboard for a role without cost figures no longer carries each department's cost per head."
      ]
    },
    {
      version: '2026.11.1', date: '2026-11-16',
      changes: [
        "Safer with files from others: an imported settings file can no longer change how the page is built, Complex field mappings run in a sealed sandbox that cannot read any workspace, logos must be embedded images, and CSV exports cannot carry spreadsheet formulas. The page carries its own content security policy, also in the single-file build. A published dashboard holds only what its role shows (an HR dashboard no longer carries logins, admin decisions, licences or prices) and viewers keep it in memory only.",
        "Restore and collectors: restore-ad.ps1 and restore-entra.ps1 skip values that changed since collection unless -IncludeUnexpected is given, re-enable an account only with -AllowEnable, write only attributes a field mapping can write, and never fall back to a lookup by name. The collectors write into exports/ (owner-only), refuse http:// URLs, and the Service Automation export blanks passwords written into scripts. Saved credentials are owner-only on Windows too. The local server serves only the app's own files.",
        "Figures you can trust: dormant licences were counted for every enabled user (the last sign-in was read as text), so the hidden cost was far too high. The order in which exports are imported no longer changes the stored data point or its date; the as-of date now reaches matching, rule evaluation, contracts, findings, cost and changes; contract end dates count the whole day. A full browser storage warns instead of quietly bringing back older data. Very large history exports import, matching unowned accounts is about six times faster, and Dutch dates, prices such as € 10,00, Excel's sep= line and blank Excel rows are read correctly.",
        "Works on a phone and from the keyboard: the side menu opens from a button on narrow screens and nothing scrolls sideways; tables sort and open rows from the keyboard, the detail panel behaves as a dialog, there is a skip link, ⓘ explanations open on focus or tap, charts describe themselves to screen readers, and text meets AA contrast in light and dark. The theme follows the system until you choose one.",
        "Clearer: an empty start offers the demo, a view without its data says what it needs, Health check opens on Overview and Consult on Mining, activity is shown per week or month, the board pack points at empty cover fields, the demo includes Service Automation, and the Dutch translation is complete. “Policy” in the menu is now “Design” and “Diff” is “Changes”."
      ]
    },
    {
      version: '2026.10.15', date: '2026-10-26',
      changes: [
        "Scripts & forms, checked against a second tenant: far fewer false alarms. A delegated form that points at an older version of its dynamic form is no longer reported as pointing at a form that does not exist (HelloID serves the latest version; the export now records those version GUIDs, so export again). Defects in forms no delegated form or product uses count as low, since nobody runs into them. What a helper function writes is no longer taken for the data source’s output, and the fallback in a helper’s catch block is not a swallowed error.",
        "Product checks: only approve tasks that add, create or enable something count as handing out access (a password reset or removing a group does not), and a REST call with Method = \"DELETE\" in its parameters counts as taking it back. Also quieter: AD password attributes such as ChangePasswordAtLogon as secrets, portal links as deprecated endpoints, Graph @odata.bind as hard-coded mail addresses, a filter for objects without members as an unbounded search, confirmation fields as unused, read-only tasks without an audit line; a variable that only appears in a log message is low.",
        "helloid-sa-export.py keeps going when the audit-log key is rejected: the configuration is written, only the activity is skipped."
      ]
    },
    {
      version: '2026.10.14', date: '2026-10-18',
      changes: [
        'Scripts & forms checks safety and robustness too. Searches without an OU (wildcard or list searches over the whole domain are slow and bad practice; single-object lookups and uniqueness checks are left alone) and searches without a search value that return everything; form or data-source input written into an AD filter without escaping (low in a data source, high in a task, where the filter decides which object is changed) and Invoke-Expression; a password field shown in the request summary, $form or a password written to a log, and secret library variables stored in plain text; tasks that delete or disable without a required confirmation box or that broad groups can run; cloud tasks calling AD cmdlets; tasks that reset passwords or add members on accounts found by an unscoped search with no protected-account filter.',
        'Fewer silent failures: an optional form field passed straight to Set-ADUser, Set-Mailbox or Set-MgUser clears the attribute when left empty (fields a checkbox reveals and the task branches on are skipped); catch blocks that swallow the error; form fields the task never reads; account name, mail, phone and UPN fields without length or pattern validation.',
        'Product lifecycle: products that grant on approval but never revoke (no return task, or one that only logs), that stay when the user is disabled, and that are approved instantly while carrying a high risk factor or a price.',
        'Rule proposals name the field the data really has. A contract attribute without an ExternalId but with a Code (titles often are) was proposed as \u201cTitle.ExternalId, one of: <code>\u201d, which matches nobody in HelloID: on the demo set 77 of 98 pyramid rules, 75 of 98 coverage-first rules and every cohort rule selected no one. Proposals now write Title.Code (or .Name when there is no id), Department.DisplayName when a department has no ExternalId, and Type.Code / Type.Description for the contract type; the rule check understands Division, Team and Organization by ExternalId and Code as well. Pinned by test/pyramid.test.js.'
      ]
    },
    {
      version: '2026.10.13', date: '2026-10-15',
      changes: [
        'Scripts & forms: a quality check over a whole tenant\u2019s Service Automation \u2014 every delegated form, product, data source, task script and library variable \u2014 read from one file the new helloid-sa-export.py writes (HelloID API key, read access). It opens with what to fix first and where the problems sit, then the findings per rule with why and how to fix, every form and product with its worst finding, the copied scripts with a line diff against the version most copies share, every script with its findings marked on the line, and the variable library.',
        'Input and output checked end to end. What a data source really returns is read from its script (hashtables it writes out, the properties Select-Object picks, also through $propertiesToSelect and collections), not taken from the model HelloID stored, which often lags behind. Grid columns, dropdown values and display fields are checked against it; so are the inputs a form passes against what the script reads ($datasource.x), and the properties a script or task reads off a selected grid row ($form.gridUsers.ObjectGuid) against what that grid\u2019s data source returns. A spelling the script fixes is certain (high); a casing Select-Object decides at run time is a medium \u201ccheck\u201d. A stored model that no longer matches the script is its own finding.',
        'Script rules: variables read but never set (copy-paste left-overs; only in a catch block they count as a log-line issue, and an optional library variable behind an emptiness check as a note), $form fields that do not exist, undeclared $datasource inputs, TLS 1.0/1.1, deprecated endpoints, credentials or domains written in the script, Write-Host, no try/catch, tasks that write nothing to the audit log. Form rules: missing data sources and forms, references to fields that do not exist, a field a checkbox reveals that is not required, template options left in a choice list, forms nobody can see, without category or without task, duplicate names and orphans. Variable rules: unused, empty, spelled several ways, parsed as JSON in one script and split on \u201c;\u201d in another.',
        'With an Elastic audit-log key in the same profile the export carries the Service Automation events of the last 90 days (--log-days), and a Use & errors tab shows which forms are opened, submitted and fail \u2014 from the audit lines tasks write with IsError \u2014 which ones people open but rarely submit, and which nobody uses. Submitted form data is never copied: it can hold passwords.'
      ]
    },
    {
      version: '2026.10.12', date: '2026-10-13',
      changes: ['The sidebar head shows the product and the edition on two lines — “HelloID Sidekick” with “Health check” under it — instead of one line that ran out of the sidebar; a long name ends in “…”.']
    },
    {
      version: '2026.10.11', date: '2026-10-13',
      changes: ['The language, light/dark and source & issues controls are back in the header, on the right next to Import; the footer keeps the version, the links and what the numbers rest on.']
    },
    {
      version: '2026.10.10', date: '2026-10-13',
      changes: [
        'Sidekick looks like HelloID. The chrome now follows the HelloID portal so it reads as a natural extension of it: a dark rail the full height of the page with the logo on top, labels on the left and round icon badges on the right — blue for the section you are in — each section opening its pages on a darker band underneath, one at a time, and a collapsed rail that keeps only the badges; a white header with the workspace on the left and Import on the right; page titles the portal\u2019s way, the section light and the page bold (“Governance Compliance”); and the portal\u2019s centred line under the content with the version, the changelog and documentation links, what the numbers rest on, the language and the light/dark switch. The portal\u2019s font, ground and blue throughout.'
      ]
    },
    {
      version: '2026.10.9', date: '2026-10-01',
      changes: [
        'One colour for one number. The governance score, the compliance score, identity coverage, the managed share and the classified share were coloured by their own copy of a threshold on every page — 85 % compliance was amber on the Overview and green on Compliance, 65 % red on one and amber on the other. Every page now asks one place (js/bands.js), and a person\u2019s risk tile follows the editable risk bands.',
        'The compliance ring is called Compliance score and says “11 of 31 met · 2 accepted” — it showed the weighted percentage above an unweighted count, with accepted ones counted as met. “Critical controls failing” (Compliance) and “critical findings” (Risk) are named apart, and the critical tile names a critical control, not the worst open one of any severity.',
        'The board\u2019s “What we found” themes take the status of the KPI that measures them, against the limit the organisation set, and otherwise the severity of the finding — they used hard-coded counts (more than 20, more than 500) under a footnote that claimed otherwise. Its operations figures are coloured by the same verdict Compliance gives. Board actions link to the right owner.',
        'Framework cards say what they are: which controls of the framework the KPIs evidence — and for ISO 27001 and BIO 2.0, where every KPI cites one, that the score therefore equals All KPIs.',
        'More clicks lead somewhere: Compliance\u2019s critical, accepted and waiting tiles; each engine-health ring on Evidence opens its own control; Organisation\u2019s leavers-with-access tile opens the leavers. Plainer words: the Overview\u2019s issue chart says “Accounts nobody manages”, “Access outside the model”, “Access people should have but lack” instead of HelloID\u2019s issue names; the Risk lead, the scorecard footnote and the “no person behind it” finding are rewritten. A failing low-severity control shows amber, not neutral grey.'
      ]
    },
    {
      version: '2026.10.8', date: '2026-10-01',
      changes: [
        'KPIs that can be met and that cannot fail by accident. Wide group membership allows 5 % (was 0 %: one account over the limit failed it); empty groups are a share of all groups, at most 10 % (was zero empty groups, which no directory has); sign-ins past the identity provider count people, two break-glass accounts allowed (was any single one); days since the last evaluation are measured to the moment the audit log was exported, at most two (a two-day-old export failed a critical control by the wall clock). Limits you set yourself stay; the two whose unit changed fall back to the new default.',
        'Waiting instead of failing: “privileged access reviewed” waits when there is nothing privileged to review (it scored 0 % — a critical failure), and the toxic-combinations KPI waits until a pair is defined. Audit-log KPIs read the 30 days before the log\u2019s own export, so an older export no longer reads as a quiet month.',
        'Counted once: the three leaver controls and the two unowned-account controls each score as one unit at the worst state — one leaver cost three critical failures before. The cards say “counted once with 2 related”. Controls met and the scorecards count the same units.',
        'Exceptions and deadlines that say so: an expired exception is flagged “expired”, one on a control that is met again “no longer needed”, a passed due date “overdue since”. An exception needs a date after today and a reason. An empty limit means the default, with a “back to the default” link; shares stay between 0 and 100. Editing a limit re-judges the movement against the compared data point at once, and an accepted control no longer shows as broken in the movement.',
        'As of the data point: leaver, dormant and review ages are measured from the data point\u2019s own date, so the compared data point is judged as it was. Recalculating the trends keeps the values a data point had for controls measured from the audit log, directory, rules or review decisions instead of rewriting history with today\u2019s files.',
        'Value matches the list: toxic combinations and duplicate ids count what they list; dormant accounts list the directory accounts the reconciliation does not carry; unmanaged share, empty groups, deep nesting, sign-ins and unreviewed privileged access now have a list behind them. The scorecard CSV carries raw numbers and the status in words.'
      ]
    },
    {
      version: '2026.10.7', date: '2026-10-01',
      changes: [
        'Findings count everything they find. Lists were silently cut at 40, 50, 60 or 80, so the count pill, the CSV, the trend and the diff all under-reported; now the table pages and the CSV carries all of it. The pill says what it counts — 33 accounts, 12 entitlements, 8 people — instead of “items”.',
        'Risk findings, separately: every finding is risk, cost, data quality or operations, with chips to filter by kind. The Risk head row counts open risk findings only (cost, Nedap and audit findings had inflated it), names how many accounts sit behind the critical and high ones — each counted once — and the three tiles click through to the filtered list and to the accounts at high or critical.',
        'Accept a finding for now: until a date in the future and with a reason. Accepted findings move to their own group, leave the counts, and return flagged “acceptance expired” when the date passes. A finding measured by a KPI shows the KPI, its owner and due date, and opens the control. The list says what is new and what was resolved since the compared data point; “open since” reads the data date and only the data points up to the loaded one.',
        'Toxic combinations: names match as whole words (FIN no longer hits “Link”), the default pairs are translated, a medium pair gives a medium finding, one account can hold a pair on purpose with a reason until a date, and deleting every pair keeps the list empty instead of bringing the defaults back. The toxic-combinations KPI counts accounts, once each, and waits until a pair exists. Fixed: unmanaged grants and granted-but-absent rows keyed to the wrong system on multi-system tenants; disabled-but-licensed lists the priced groups; the security baseline finding lists who is missing it.'
      ]
    },
    {
      version: '2026.10.6', date: '2026-10-01',
      changes: [
        'Risk exposure follows the worst accounts, not the average one. It was a population average: twenty unowned domain admins among five thousand clean users read as risk 1 and governance 99. Now it is 45 % the riskiest 0.5 % of enabled accounts, 35 % how many enabled accounts sit at high or critical (an absolute count on a saturating curve) and 20 % the share nobody owns. Expect your risk number to rise and the governance score to fall where a handful of accounts carry real exposure — the demo goes from 24 to 82. Older data points keep their stored score until you recalculate the trends.',
        'Holding privileged access now counts on its own (12 points, +3 per further one, up to 20; ×1.5 when one of them is outside the model) — before, an owned admin in Domain Admins scored nothing for it. Rows someone triaged in HelloID (resolution Excluded or any other) stay visible but no longer count as exposure, and an owner confirmed by hand in Matching outranks the export\u2019s “account unmanaged”. Missing access no longer raises risk (it stays a finding). Entitlements outside the model count per entitlement, not per row. A permission is only “rare” in a system with at least twenty accounts. No more NaN on an export without accounts.',
        'Risk › Score build-up opens with the riskiest accounts and the parts of each score; the risk ring opens it. The toxic-combination, privileged-access and ceiling weights are editable in Settings.'
      ]
    },
    {
      version: '2026.10.5', date: '2026-10-01',
      changes: [
        'The Classified ring tells the truth: it weighs by access — the share of all assignments whose entitlement has a category and whose account a known type — so an unplaced Domain Admins with forty holders weighs forty instead of one name in thousands. The count by name sits under it. Compliance warns when less than 80 % of the access is placed.',
        'Confidence: a privileged or server answer that rests on a short word alone (ADM-Finance by adm) is marked weak and listed under its own filter in the workbench, so false positives get a review queue. The unclassified backlog opens sorted by holders.',
        'Make a rule picks the word that separates the selection from everything else, says how many selected and how many other names it catches, and lands just above the first rule that claims one of them — it used to pick the most common word, claim full coverage and jump to the top. Save shows every entitlement and account whose answer changes before it writes; Undo last save puts back what it replaced. Rules export and import (rows and family answers, not this tenant\u2019s per-name answers) to reuse a rule set in another workspace.'
      ]
    },
    {
      version: '2026.10.4', date: '2026-10-01',
      changes: [
        'Classification reads more than the name. With a directory export loaded, hard facts outrank a name rule: an Entra licence SKU is a licence, a group the directory calls Distribution is a distribution list (so an AGDLP DL_ security group no longer is, and a distribution group named like a file share no longer looks like access), and a group nested at any depth in a privileged group — Domain Admins, an ADMIN- group — is privileged, because it hands out what its parent has. Soft hints place what no rule did: a Microsoft 365 group is a team, a price-book licence row that names a group makes it a licence. Accounts in a service-account OU are service accounts, in an admin or beheer OU admin accounts.',
        'A recognition rule can read where a group lives: “lives in (OU / path)” matches the DN in the reconciliation\u2019s brackets or the directory OU — Admin Groups, Tier0, Distributielijsten.',
        'Workbench: an unplaced entitlement held only by admin and service accounts is marked probably privileged, with a one-click confirm and its own filter tile. Signals show as “signal: nested in privileged group Domain Admins” and similar.'
      ]
    },
    {
      version: '2026.10.3', date: '2026-10-01',
      changes: [
        'Recognition vocabulary v2. Built-in words now match whole words (digits after them allowed) instead of the start of a name: LOG-Eventcollector and SRV01-Backup still land where they did, but LOGISTIEK is no longer a server group, BEHANDELAAR and PRIVACY no longer privileged — and with that their holders no longer become admin accounts — SECRETARIAAT is no longer security, NASCHOLING no longer a file share, SharePoint no longer a file share.',
        'The directory\u2019s own privileged groups are recognised by exact name: Domain, Enterprise and Schema Admins, Administrators, the Operators groups, Group Policy Creator Owners, DnsAdmins and the Entra administrator roles. They used to land in Uncategorised, which kept every privileged finding and control quiet. More coverage: Citrix/RDS/VDI, SAP, AFAS, D365, ECD, Intune, WLAN, Entra licence SKUs (SPE_E5, ENTERPRISEPACK), Dutch words (schijf, gedeeld, verdeellijst, beheerders). Account types: a, sa and gen are gone (a.jansen was an admin account); gmsa, bot, rpa, sync, gast, room, kiosk added.',
        'Existing workspaces upgrade row by row: untouched built-in rows become the new ones, rows you edited or added stay as written. The first build afterwards names every entitlement and account that moved and what it was, on every page and as a filter in the workbench, until you press Keep the update. New rules default to “is a word”. Disabled buttons now look disabled.'
      ]
    },
    {
      version: '2026.10.2', date: '2026-10-01',
      changes: [
        'One classification engine. Categories and account types are decided in one place (js/classify.js) that the model build, the classification workbench and the findings all call — before, three copies disagreed, and the build skipped every rule for a name without a family prefix, so a “contains admin” rule the workbench showed catching FinanceAdmins left it Uncategorised after Save. Rules now apply to every name; a rule pointing at a deleted category is skipped instead of swallowing names; the fallback is Uncategorised / User by name, not whichever row is last; one definition of “unclassified” everywhere.',
        'Account names: the directory\u2019s decoration is taken off first (DOMAIN\\, @domain, a trailing $), a recognised trailing word beats an unrecognised leading one (jan-adm and jdoe.adm@corp.nl are admin accounts), Entra #EXT# guests are external and $ managed service accounts are service accounts unless a rule says otherwise — shown as “by signal” in the workbench.',
        'Workbench: hits and wins use the same matcher (no more rules marked shadowed that were not), the unknown-name-shape count follows the draft, item answers for entitlements are kept per system, and Save writes only the parts you edited — it asks before replacing a part that Settings or the wizard changed meanwhile, and leaving with unsaved edits asks first.',
        'A test suite for the engine: NODE_OPTIONS= node test/classify.test.js.'
      ]
    },
    {
      version: '2026.10.1', date: '2026-10-01',
      changes: ['Deleting a data point on the Data points page leaves nothing pointing at it. Deleting the loaded one loads the point dated before it (else the newest left, else an empty workspace); deleting the compared one compares with the point before the loaded one; deleting any other refreshes the diff and the findings\u2019 first-seen dates. Before, the app kept showing the deleted point\u2019s numbers and the Trend and Diff kept comparing against it until a reload.']
    },
    {
      version: '2026.9.81', date: '2026-09-21',
      changes: [
        'Tenant guard. A workspace is one tenant; a data point that shares almost none of its account keys with the one it is compared with (under 15 %, both sides at least 20 accounts) now raises a notice on every page — “this looks like another tenant” — because the trend, the diff and the KPI movement would compare two customers as one. The notice offers a move to a new workspace (the data point goes there and the app reopens in it), a delete, or “keep together”, which silences that pair for good. The check runs on every start, so an earlier mistake surfaces too; the import toast says it as well.'
      ]
    },
    {
      version: '2026.9.80', date: '2026-09-16',
      changes: [
        'Ring values stay inside the band: a value of five, six or seven characters (“98,7%”, “100,0%”, “€ 1.234”) steps down in size instead of touching the arc.',
        'An open KPI card is tinted — a translucent red fill over the card — instead of carrying a red line down its left edge.'
      ]
    },
    {
      version: '2026.9.79', date: '2026-09-13',
      changes: [
        'Governance pages polished. Every page in the section leads with the same head row: Compliance opens with the governance score and controls met as rings (its cut-off caption is gone), Risk & findings with risk exposure as a ring whose arc is the exposure itself, Cost with what is recoverable as a share of the licence spend seen, Evidence › Decisions with the share of exclusions that carry a reason. The governance and controls rings on Overview and Compliance carry a small trend line of the score over the data points.',
        'The Overview trend card ends on today’s score: the loaded data point is scored live, and when its stored score differs (rules changed since it was saved) a line says so and offers the recalculation — it read 51 → 51 next to a 49.',
        'Risk & findings: findings are grouped under severity headings with counts, filter chips per area (Identity, Entitlements, Cost, …), and “open n days” is one line above the list when every finding dates from the same data point instead of a chip on each row.',
        'Names follow the sidebar in Dutch — Evidence (was Bewijs), Risk & findings (was Risico & findings) — the Overview lead says “1 target system” or “3 target systems” rather than “system(s)”, and the governance ring caption is “risk 24 · controls 22 %”.'
      ]
    },
    {
      version: '2026.9.78', date: '2026-09-11',
      changes: ['Overview: the department × entitlement-category heatmap spans the page; it was cropped in half a row.']
    },
    {
      version: '2026.9.77', date: '2026-09-11',
      changes: [
        'Rings in three more places. Organisation › Scorecards: one card per department — the ring is the share of its access the model explains (rules, products, baseline; 100 % minus drift), bars for leavers with access, people below the baseline and unmanaged rows, €/head and average risk beside it; a card opens the department. Evidence › Engine health: failed actions, days since the last evaluation, failed imports and open incidents as rings against the same limits the KPIs use, opening the operations KPIs. Board report: the governance score on the cover is a ring, the departments page leads with the five largest as rings, and the joiners / movers / leavers page shows each flow as the share of people inside its service level.'
      ]
    },
    {
      version: '2026.9.76', date: '2026-09-11',
      changes: ['Rings render crisp: the arc is vector, the number on top is ordinary page text, and the caption (limit, “8 / 22”, “44 unowned”) sits under the ring instead of squeezed inside it.']
    },
    {
      version: '2026.9.75', date: '2026-09-11',
      changes: ['Overview: “what this analysis is standing on” is one remark line under the title — the sources, how old they are, what is not loaded — with the table behind a fold; the rings come first. The rings themselves are softer: rounded ends, a slightly thinner band, precise rendering.']
    },
    {
      version: '2026.9.74', date: '2026-09-11',
      changes: ['Ring text stays inside the band: the value and the line under it shrink when they are long, and the Overview rings say “8 / 22”, “44 unowned”, “1 open” instead of a sentence.']
    },
    {
      version: '2026.9.73', date: '2026-09-11',
      changes: ['The Overview opens with four rings — governance score, controls met, identity coverage, classified — each a share against a whole or a target, with its delta against the compared data point and a click to the page behind it; risk exposure, unowned, unmanaged, recoverable, accounts, spend and clean-up stay tiles. One ring in the codebase now: the scorecards, the KPI cards, the board and the Overview draw the same one.']
    },
    {
      version: '2026.9.72', date: '2026-09-11',
      changes: ['Dutch wording: IAM terms are the English ones the trade uses — Identity, Policy, Evidence, Risk, Findings, Attestation, Leavers, Workforce, Privileged access, Access hygiene, Joiners / movers / leavers, workspace, lifecycle, baseline, SoD (functiescheiding) — in the sidebar, the tabs, the theme cards and the sentences. Explanations stay Dutch; the nouns of the trade do not get translated.']
    },
    {
      version: '2026.9.71', date: '2026-09-11',
      changes: ['Dutch: “raamwerk” is “framework” everywhere. The chip on The KPIs says what it does now — “Show framework texts”: the article texts inside a control’s drawer.']
    },
    {
      version: '2026.9.70', date: '2026-09-11',
      changes: ['The KPIs are cards now, as previewed: three to a row per severity, each with its ring, status, the articles it cites, what it means, the affected list and owner / due. A card opens the full control in a drawer — how it evidences the articles, the framework texts, the fold with limit, owner, due date and exception — and an edit there shows at once.']
    },
    {
      version: '2026.9.69', date: '2026-09-11',
      changes: ['Every KPI is a ring. In The KPIs each control carries its own ring instead of the value / limit / gauge column: today’s value inside, the limit under it, the fill how far it is from the limit (full when met; against an upper limit limit ÷ value, against a lower one value ÷ limit; a breached limit of 0 shows a sliver), the colour the severity of what is open — green when met, amber when accepted, dotted grey while waiting on data.']
    },
    {
      version: '2026.9.68', date: '2026-09-11',
      changes: ['Scorecards by theme, under the frameworks: Identity, Joiners / movers / leavers, Privileged access, Access hygiene, Licences and cost, HelloID operations — each the question a reader asks, cutting across frameworks, with the same ring, bars and drill-down to its KPIs (theme chips on The KPIs too). The ring is a thinner band with the numbers well inside it; they touched the stroke.']
    },
    {
      version: '2026.9.67', date: '2026-09-11',
      changes: [
        'Compliance opens on scorecards: one card for all KPIs and one per framework, each with the weighted score as a ring (points met of points possible), the articles cited, the movement since the compared data point, and bars for controls met, critical controls met and with an owner and a due date. A card opens The KPIs tab filtered to its framework with the same ring as header — the drill-down — and the board’s Policy KPIs page leads with the four rings. BIO is BIO 2.0 now: every reference follows ISO 27002:2022 numbering (5.3, 5.9, 5.15, 5.16, 5.18, 8.2, 8.5, 8.15) with the control texts rewritten to match; the old 27002:2013 numbers are gone from the KPIs, the evidence sentences and the board appendix.'
      ]
    },
    {
      version: '2026.9.66', date: '2026-09-11',
      changes: ['The hosted image moves from nginx 1.27 to the current stable 1.30 line (Alpine). The app itself has no packages: plain JavaScript in the browser, Python collectors on the standard library, PowerShell collectors on the ActiveDirectory and Microsoft.Graph modules the admin installs.']
    },
    {
      version: '2026.9.65', date: '2026-09-11',
      changes: ['Dutch: “Naleving” is “Compliance” everywhere — the sidebar, the page, the limits, the trend line, the board’s method page. The word is the one Dutch readers use.']
    },
    {
      version: '2026.9.64', date: '2026-09-10',
      changes: [
        'Classification workbench replaces the wizard. The rules are the engine, so the page is built on them: per rule how many names it hits and how many it wins (order decides; move a specific rule above a general one), a fallout strip — unclassified, by a rule, overruled by hand, family answer; for accounts an unknown name shape apart from a plain user name — and a table of every entitlement or account with the draft’s answer, who decided it, and a dropdown that overrules it. Select rows to set a category for all of them or to make a rule from them (the word most of them share, or their common prefix), proposed at the top for review. Old wizard answers keep working as “family answer”, convertible to a rule or forgotten. Everything previews at once and counts only on Save & re-score. An import with unclassified names lands here, filtered to the fallout.'
      ]
    },
    {
      version: '2026.9.63', date: '2026-09-10',
      changes: ['“Accounts of unknown type” counts what the classification wizard actually asks about: the wizard leaves one-off name shapes alone as noise (a cohort below 2 or 1% of the accounts), and the count now follows the same rule, so the tile and the wizard agree. The Classified tile lands on the wizard step that is open.']
    },
    {
      version: '2026.9.62', date: '2026-09-10',
      changes: ['The classified share reads 100% only when everything is classified: one entitlement in no category showed as 100% by rounding; it is 99% now.']
    },
    {
      version: '2026.9.61', date: '2026-09-10',
      changes: ['How much of the export is classified, said up front. The Overview gains a Classified tile — the share of entitlements in a category and accounts with an answered name shape, with the two counts under it; Settings › Recognition opens with the same line; and Compliance warns above the score when less than 70% is classified, because the KPIs, the cost model and the findings that rest on categories and account types are weak until it is. Plain firstname.lastname accounts count as classified — the user-account fallback is right for them; only accounts whose name carries a marker shape nobody answered count as unknown.']
    },
    {
      version: '2026.9.60', date: '2026-09-10',
      changes: [
        'Recognition on its own Settings tab, with plain-language matching. Settings › Classification carried both the definitions and the recognition vocabulary, and the vocabulary knew one match — the name starts with a word — with regex as the only alternative. The vocabulary now lives on Settings › Recognition, and each entitlement row says how its words match: starts with, contains, ends with, is a word (adm hits GG_ADM_SQL, not admissions), is exactly. First row that hits still wins, a wizard answer still beats every row, every row shows how many names it hits; stored rows keep meaning “starts with”, so nothing reclassifies by itself. The wizard reads a family’s recognised answer from what most of its members’ names say. Two categories join the definitions — Project / workspace and Distribution list, with their sensitivity — and the vocabulary learns shr for file shares, prj/proj/project and dl/dist for the new two; a stored settings file gets the new categories added once, above the fallback row.'
      ]
    },
    {
      version: '2026.9.59', date: '2026-09-08',
      changes: ['Board report › Export to PDF: no more empty pages and half-empty pages. A sheet measured a full A4 with its own padding and overflowed the page by rounding, printing a blank page after every section, and a sheet told never to break inside pushed itself whole to the next page. The page now owns the margins, only the cover claims a page of its own, sections run on after each other and across pages, tiles, cards, table rows and headings stay whole, table headers repeat, and the page canvas prints white in the dark theme too. The demo set prints in 13 pages instead of 20-odd, with nothing blank.']
    },
    {
      version: '2026.9.58', date: '2026-09-08',
      changes: [
        'Roles and facets. The HR dashboard hid money and risk where a view had been told to, and the drawers behind a row still showed risk scores, why-score components, governance and cost. What an audience may see is now decided in one place: every sensitive thing belongs to a facet — money, risk, governance, audit, admin — and a role says which facets it has (full, hr, manager, auditor; a dashboard names its role in dashboards.json). Tiles, table columns, tabs and cards carry a facet and are not drawn without it; the account and permission drawers show only the facts to a role without risk or governance and no longer open the system drawer; the money and score formatters print a dash for a role without the facet, whoever calls them; a sweep after every render and drawer removes anything marked for a hidden facet; a person’s timeline keeps decisions for governance roles only; the JSON export of a person needs them too. A leak test walks every view, tab and drawer of the HR dashboard and passes clean.'
      ]
    },
    {
      version: '2026.9.57', date: '2026-09-08',
      changes: ['Organisation › Data quality answers “who?”: a job-title row opens the people who carry it (active and ended), an attribute row opens the people who lack it, each row opening the person.']
    },
    {
      version: '2026.9.56', date: '2026-09-08',
      changes: ['Person 360: the Access tab lists the accounts above what they hold; the “via a rule”, “via a product” and “nothing grants it” tiles narrow the list to what they count (the baseline tile is a fact about everybody and does not), the product tile only shows with a Service Automation export loaded, and the six header tiles open the tab that explains them — Entitlements lands on what nothing grants. Without a directory collection the Directory card stays out and the person details take the width.']
    },
    {
      version: '2026.9.55', date: '2026-09-08',
      changes: ['A dashboard has a URL of its own: /d/hr opens the HR dashboard on the same host (the server rewrites the app’s assets back to the root); ?dashboard=hr keeps working where no such rule exists. The Publish card prints the URL to hand out.']
    },
    {
      version: '2026.9.54', date: '2026-09-08',
      changes: ['The HR dashboard shows People and Organisation; the Diff is not part of it.']
    },
    {
      version: '2026.9.53', date: '2026-09-08',
      changes: [
        'Sub-dashboards. HR gets Person 360 and nothing else: the built-in HR dashboard (?dashboard=hr, remembered; ?dashboard=off leaves it; an hr. hostname presets it) shows People with Person 360, Organisation and the joiners / leavers / changes diff — no import button, no drop zone, no settings, no workspace picker, no money and no risk scores, and any other page says it is not part of the dashboard. HR imports nothing: the dashboard reads a bundle the partner publishes on the host — Data points › Publish for a dashboard exports one file with every data point (vaults included) and the companions; published/dashboards.json names it — and takes a newer bundle on its next open or on “Reload data”. It runs in a workspace of its own. The app cannot authenticate anyone: a dashboard is a preset; who may open the hostname is the proxy’s business. dashboards.json can define other dashboards (views, landing, what to hide, source); later the source may be a HelloID API.'
      ]
    },
    {
      version: '2026.9.52', date: '2026-09-08',
      changes: [
        'Trends per KPI. With several data points the app could draw the score over time but not say which KPI moved it. Every data point now stores each KPI’s value and status and each finding’s count. The Overview leads with a Trend card: the governance score over every data point, and since the compared one the KPIs newly met, improved, worse or newly broken, findings resolved or new, people joined or left. Compliance shows each KPI’s movement against the compared data point (was → now) and a sparkline over all of them with the limit drawn in; chips keep only the KPIs that improved or got worse. The Diff gains a KPI-movement table, the Data points page draws any one KPI with its limit or any one finding over time, and the board’s change page names the KPIs that moved. “Recalculate trends with current settings” rebuilds every data point under today’s limits and weights, so the lines compare like with like and older data points get their KPI history.'
      ]
    },
    {
      version: '2026.9.51', date: '2026-09-08',
      changes: [
        'Data points. Every reconciliation import was already kept and diffed against the previous one, but nothing said so, every export was dated by the moment it was imported, and only the reconciliation was kept — the vault was one “current” file, so a historic view was rebuilt against today’s people and a person diff was impossible. A data point now holds the reconciliation and the vault that came with it, and has a data date read from the file name (2026-08-01, 20260801, 01-08-2026) or set by hand on the Data points page; the trend charts, the comparison order and the topbar follow that date. Import next month’s file and it becomes the next data point — the Imports page says so and offers “Add next export”; the newest is loaded and compared with the one dated just before it, every time, also on start. Loading an older data point brings its vault back and the diff is built with each side’s own vault. The Diff gained people: who joined, who left, and whose department, title, manager, employer, contract, lifecycle or accounts changed, each row opening the person. A vault imported on its own becomes a vault-only data point, so the Consult edition gets a history too. The duplicate check now reads the whole file, not its first rows.'
      ]
    },
    {
      version: '2026.9.50', date: '2026-09-07',
      changes: [
        'Rollback pack. When HelloID goes live it rewrites the attributes the field mapping targets, and until now nothing kept what was there. Every simulation run now offers a rollback pack: per account and per field the run would change, the value the directory held when it was collected and the value the mapping produces. Two new scripts, restore-ad.ps1 and restore-entra.ps1, read the pack and put the collected values back — dry-run by default (before, predicted and live per attribute, with same / restore / restore? when something else changed it), writing only with -Apply, filtered by -Account and -Attribute, -SkipUnexpected to leave the unpredicted alone. AD moves the container back and renames the cn; Entra skips users synced from AD and the Graph read-only properties. A run narrowed to one person makes a one-account pack.'
      ]
    },
    {
      version: '2026.9.49', date: '2026-09-07',
      changes: [
        'The one-person simulation has a picker: the field beside the action lists the vault’s persons (name and employee id) and completes as you type; a name that is not in the list does not run. The picked person opens straight away with every field, changed or not; a person without an account in the collected directory says so.'
      ]
    },
    {
      version: '2026.9.48', date: '2026-09-07',
      changes: [
        'The field-mapping simulation needs a vault. It used to run without one by rebuilding Person objects from the collected directory, and a Person built that way has no contract to speak of — every mapping that reads Person.PrimaryContract came out empty (“Medewerker: ” on account after account) and the run looked like a finding. The simulation now asks for a vault export and says why; with one loaded, the Persons are the vault’s own. It can also run for one person: type a name, employee id or account beside the action, and the run narrows to the matches and shows every field, changed or not, opening the person straight away when there is exactly one.'
      ]
    },
    {
      version: '2026.9.47', date: '2026-09-07',
      changes: [
        'Field mapping: CN and Container no longer show up as “mapped attributes that are empty today”. They are not stored on an AD account — they are the two halves of its distinguished name — so an export that lacks them now answers from the account’s DN, in the attribute profile and in the simulation alike. The simulation itself works again on the hosted app: the server’s content-security policy forbade running the Complex mappings (which are JavaScript from the customer’s own export) and it failed with “Evaluating a string as JavaScript violates the following Content Security Policy directive”; eval is now the policy’s one allowance, and nginx.conf says why.'
      ]
    },
    {
      version: '2026.9.46', date: '2026-09-07',
      changes: [
        'Workspaces: one browser, many customers. Everything the app remembers — settings, branding, favourites, the snapshot archive and the raw imports — used to live under one set of keys, so a partner’s second customer overwrote the first. The topbar now has a workspace picker with a manage drawer (new, rename, open, delete); each workspace keeps its own snapshots, imports, settings, branding and edition, so the board pack carries that customer’s name and logo. Switching reloads the page. The first workspace keeps the storage the app always used, so nothing migrates. Loading the demo moves to a workspace of its own instead of overwriting a customer, and turning storage off wipes every workspace.'
      ]
    },
    {
      version: '2026.9.45', date: '2026-09-07',
      changes: [
        'Three editions. Sidekick does three jobs — governance analytics for partners and their customers (Govern), a HelloID health check and optimiser (Health check), and a helper for the consultant designing the model before HelloID exists (Consult) — and one sidebar for all of it read as no goal at all. A session now starts by choosing one (#choose; ?edition=govern|health|consult; a helloid-govern. / helloid-health. / helloid-consult. hostname presets it); the sidebar lists that edition’s views, the empty page asks for that edition’s first imports, the Imports view puts them first and the board cover names the edition. Every view stays reachable by its hash and says which edition it belongs to; “Everything” is the old sidebar. Existing sessions keep everything until a choice is made.'
      ]
    },
    {
      version: '2026.9.44', date: '2026-09-07',
      changes: [
        'Compliance leads with the governance score too; “controls met” is the smaller tile beside it, marked as the score’s second half. Editing a limit or accepting an exception now recomputes the governance score and the topbar at once — it used to lag until the next import.'
      ]
    },
    {
      version: '2026.9.43', date: '2026-09-07',
      changes: [
        'One governance score. The app carried three headline numbers pointing two ways — risk (lower is better) printed on the board cover as “24 / 100”, controls met (higher is better) and identity coverage — and a reader could not tell which was the score. There is one now: the governance score, 0–100, higher is better, half how little risk sits in the accounts (100 minus the risk exposure) and half the severity-weighted share of controls met; when no control can be evaluated it is the risk half alone and says so. It leads the Overview, the topbar, the board cover (with both halves printed under it and the verdict keyed to it), the Snapshots trend, the Diff and the “what changed” table; the risk figure is now called risk exposure and says “lower is better” wherever it appears; the compliance tile says it is half of the score. The board’s method page explains the formula.'
      ]
    },
    {
      version: '2026.9.42', date: '2026-09-07',
      changes: [
        'The “future” contract pill rendered as a bare circle: its class name collided with the tooltip glyph’s. Fixed.'
      ]
    },
    {
      version: '2026.9.41', date: '2026-09-07',
      changes: [
        'Person 360 › Governance shows each finding in full — what, why it matters, remediation — with only this person’s rows under it (their accounts or entitlements, click for the drawer) and a link to the whole finding; no detour through Risk & findings to find the row.'
      ]
    },
    {
      version: '2026.9.40', date: '2026-09-07',
      changes: [
        'People and Person 360 are one view. The People table is the picker; a row opens the person at #people/<employee id>, “← People” returns to the table, tabs keep the person. The separate sidebar entry and its picker page are gone; old #person/… links redirect.'
      ]
    },
    {
      version: '2026.9.39', date: '2026-09-07',
      changes: [
        'Person 360. One page per person with everything Sidekick knows, under Identity: header with org path, manager chain, contract and account chips; tiles for accounts, entitlements, risk, monthly cost, outlier score and findings; and six tabs — Overview (person and directory fields, contracts, the lifecycle in order with the first access and what a move left behind), Access (every entitlement with what grants it: rule, product, baseline or nobody; what a matching rule grants that is missing; the accounts with their toxic pairs and exclusions), Rules & products, Timeline (contracts, moves, history, audit events, exclusions, product requests and approvals, attestation decisions — one stream, filterable by kind), Governance (findings, toxic pairs, exclusions with reasons, attestation status, risk build-up per account, outlier factors) and Cost & impact (priced access, leaver burn, who reports to them, what they approved, what only they hold, what leaves with them). Deep-linkable as #person/<employee id>; exports as JSON.',
        'People rows open the 360; the quick-view drawer, the account drawer’s person line and finding rows that name a person link to it. The People tiles — persons, current, past, future, identity outliers — are tappable and narrow the table to what they count.'
      ]
    },
    {
      version: '2026.9.38', date: '2026-09-04',
      changes: [
        'Mined rules draw the same forest as Roles from HR. Above the rule table, Mining › Mined rules now shows one block per root rule with its specialisations indented under it: bar length is the group, opacity how alike its members are, the meta says entitlements and weakest coverage, pills flag missing people, combination or condensed rules and a rank beyond the cap (striped bar); the baseline is the trunk on top. Click a row for the rule’s drawer; search and “show all” as on the HR proposal.'
      ]
    },
    {
      version: '2026.9.37', date: '2026-09-04',
      changes: [
        'The demo set describes a whole tenant now. The generator writes a coherent directory collection (every demo account with its attributes, every group with its members, nesting, empty groups, stale sign-ins) and a HelloID audit log (the history as provisioning actions, exclusions with reasons and expiry dates, threshold approvals, rule publishes, scheduled imports and evaluations, logins, incidents, licence counts) from the same people — so Evidence, engine health, admin access and the directory-backed controls all show in the demo and the fit check reads nine files as one organisation.',
        'The demo organisation has an employer on top: Avondrood Zorggroep › Zorg / Bedrijfsvoering › the twelve departments, the way an HR export carries it. Names come from a pool three times larger (no more five Quaedvliegs), contract types are weighted like a care organisation, usernames are first.last with a number only on collision, product assignments carry their approver and source, and the admin account named after a person who had no username yet (“adm-”) is gone.'
      ]
    },
    {
      version: '2026.9.36', date: '2026-09-04',
      changes: [
        '“Load demo” fetches the demo files bypassing the browser cache. A deploy had briefly left the demo set off the host and the CDN in front handed browsers a four-hour TTL on the resulting 404s; the files are back and the fetch no longer trusts a cached answer.'
      ]
    },
    {
      version: '2026.9.35', date: '2026-09-04',
      changes: [
        'A control’s link lands on the thing itself. “See finding” on Compliance now opens Risk & findings with that one finding expanded, highlighted and scrolled into view, and is only offered when the finding actually fired. Every other control has an “open →” link to the page and tab it reads from — leavers, workforce, attestation, engine health, decisions, admin access, toxic combinations, accounts (unowned filter), people, permissions, business rules — instead of a page where the reader still had to look.'
      ]
    },
    {
      version: '2026.9.34', date: '2026-09-04',
      changes: [
        'Every compliance limit in one place. Settings › Weights & thresholds gains a “Compliance limits” table: each control with its shipped default, what is set now (marked when it differs), when it last changed, and a reset per row. The Edit fold on a Compliance row now says the default next to the limit. The limits themselves were always editable per row and saved with the settings file; the defaults live in the control catalogue.'
      ]
    },
    {
      version: '2026.9.33', date: '2026-09-04',
      changes: [
        'The Entra collector can use a saved profile too. collect-entra.ps1 -AppOnly signs in as an app registration (tenant id, client id, client secret — asked once, kept in helloid-config.json alongside the HelloID keys) for scheduled, unattended collections; it needs the same three permissions as Application permissions with admin consent. The interactive sign-in stays the default: it leaves no secret on disk and its consent is revocable. docs/ENTRA-CONSENT.md explains both.'
      ]
    },
    {
      version: '2026.9.32', date: '2026-09-04',
      changes: [
        'helloid-export.ps1 verified against a live tenant and fixed: a page variable shadowed the page size (PowerShell variable names are case-insensitive), and an empty assignment list came back as one bogus row. Both collectors now produce the same file as their Python twins for the same tenant.'
      ]
    },
    {
      version: '2026.9.31', date: '2026-09-04',
      changes: [
        'The collectors ask for their credentials. helloid-export.py and helloid-audit.py no longer need environment variables or a .env file: the first run asks for the tenant URL, key and secret (the secret typed without echo), says where in HelloID the key is created, and offers to save them as a named profile in helloid-config.json next to the scripts — owner-only, gitignored, never deployed. After that a run just runs; --profile picks another tenant, --setup asks again, --list-profiles and --forget manage the file. The old ways still work for scheduled jobs.',
        'PowerShell twins for consultants without Python: helloid-export.ps1 and helloid-audit.ps1 write the same files with the same progress output, share the profile file with the Python scripts (HelloIDCreds.ps1 / helloid_creds.py), and read the secret with Read-Host -AsSecureString.',
        'Service Automation comes as one file. The export collectors now write helloid-service-automation.json — the product catalogue and the product assignments together, either half may be empty — and the app fills both slots from it; the two older files (products.json, product-assignments.csv) still load, and --legacy / -Legacy still writes them. The Imports view offers every collector for download next to the slot it feeds, also when the slot is already loaded.'
      ]
    },
    {
      version: '2026.9.30', date: '2026-09-04',
      changes: [
        'Who administers HelloID itself. Evidence gains an Admin access tab from the audit log: every portal login per user — how often, through which identity provider, from which countries, on what, last success and repeated failures — and every change to HelloID’s own users and groups split into what the directory sync did and what a person did by hand. MFA is rarely in the log, so the identity provider is the proxy: a Local login bypasses whatever the organisation’s IdP enforces, and the page says so.',
        'Two Compliance controls follow: HelloID logins outside the IdP (max 0 %; ISO A.8.5, BIO 9.4.2, NIS2 21(2)(i)) and administrators with five or more failed logins in 30 days. A Licences tab draws HelloID’s own daily licence counts per module over time. The board’s operations page states who logged in and how; the artifact “Where HelloID stops” describes the audit trail.'
      ]
    },
    {
      version: '2026.9.29', date: '2026-09-04',
      changes: [
        'Engine health, from the audit log. Evidence gains a tab that says whether HelloID itself runs and lands: the share of provisioning actions that failed over the last 30 active days, grouped by system and message with the people behind each group; every source import per system with its last run, result and median duration; people added, removed and blocked per snapshot; evaluations and enforcements with the age of the last one; incidents by component with the open ones listed.',
        'Four Compliance controls read it: provisioning actions that fail (max 2 %), source imports that failed, days since the last evaluation (max 1 — a rule set nobody evaluates enforces nothing) and exclusions without a reason. Each carries its framework references (ISO A.8.15 Logging, BIO 12.4.1) and evidence sentence; findings for failed actions, failed imports, reasonless exclusions and open incidents join Risk & findings; the board report gains a “HelloID operations” page and the pack JSON an operations block.'
      ]
    },
    {
      version: '2026.9.28', date: '2026-09-03',
      changes: [
        'The HelloID audit log is a source. helloid-audit.py pulls it from the tenant’s Elastic API (enabled under admin → Elastic API key; the key stays in a local .env, never in the browser) into helloid-audit.json: every provisioning action with its outcome, every reconciliation issue an administrator excluded with who, why and until when, every threshold approval, every rule publish with the entitlements it added, imports, evaluations, connector changes, portal logins, incidents and licence counts. The collector reports progress per index and per page.',
        'A new Governance view, Evidence, reads it: Decisions (excluded issues with their reason, expiry and whether the access is still held today; threshold approvals; manual unmanages), Rule changes (every publish with entitlements added and removed, scope delta, condition and who pressed publish; a per-rule timeline) and Who did what (each administrator’s footprint). The account drawer says “excluded in HelloID by X on date until Y — reason” next to the finding. The fit check judges the audit log against the vault and the reconciliation.',
        'When no historic-actions export is loaded, the audit log’s provisioning actions stand in for it — joiner latency, failed actions and churn read them unchanged; the export still wins when both are present because it carries the origins.'
      ]
    },
    {
      version: '2026.9.27', date: '2026-09-03',
      changes: [
        'The framework references explain themselves. Click a NIS2 / ISO 27001 / BIO pill on Compliance (or “Show framework references” for all) and the control unfolds two things: how this KPI evidences the articles — one sentence per control tying the measurement to what the articles ask — and, per article, its title and what it requires. NIS2 article 21(2)(i) is quoted verbatim from the Directive in English and Dutch; ISO 27001 and BIO controls are described in our own words and labelled so, because their text is licensed, with a link to the official source.',
        'The board report’s policy page prints the evidence sentence under every control, and gains an appendix with the referenced articles when the “show references” preference is on; the scorecard CSV/JSON and the pack JSON carry the article titles and the evidence.'
      ]
    },
    {
      version: '2026.9.26', date: '2026-09-03',
      changes: [
        'Toxic combinations say what is toxic. Each pair carries the reason it is a pair (an external with admin rights escapes the leaver process; one account administering two domains is one point of full compromise; raising and approving a purchase is the classic fraud path) — shown under the pair list, editable per pair under Settings › Classification. Every violation row now says what made each side match: the category, the word in the permission name, or the account type. The account drawer lists the pairs an account breaks with the same explanation.'
      ]
    },
    {
      version: '2026.9.25', date: '2026-09-03',
      changes: [
        'Service levels become controls. Settings gains the agreed days for joiners, leavers and movers and the interval for privileged reviews; four new Compliance controls measure against them — leavers past the revoke SLA (critical), movers still holding old-department access past the mover SLA, joiners who waited longer than the joiner SLA (from the historic actions), and privileged access reviewed within the interval. The joiner, mover and leaver cards each show how many are over the SLA with the p50 and p90 days.',
        'Attestation closes its loop. A pack that comes back with the Decision column filled (keep / revoke) drops into the importer like any other file: decisions are stored per account and entitlement, travel with the settings file, and the Attestation tab shows reviewed coverage (all and privileged), decisions on file and a revoke checklist CSV of everything decided “revoke” that is still held.',
        'Trend. Every snapshot now carries its finding ids, its twenty largest departments and the leaver SLA breaches, so a finding shows since when it has been open, Snapshots draws open critical controls and leaver breaches over time and lets you follow one department’s €/head and risk across imports, and the board notes findings open in every import for more than 90 days.',
        'The board report becomes a management pack: a scope page with every source file, when it was loaded and what date its data reflects, the settings fingerprint that produced the figures and a sign-off block; new pages for departments, joiners · movers · leavers against the service levels, and the access review; action owners fill from the control owner. The pack exports as one self-contained HTML file and as JSON.'
      ]
    },
    {
      version: '2026.9.24', date: '2026-09-03',
      changes: [
        'Hidden costs. The recoverable figure only ever counted disabled and doubled licences; the money that is burning without a row in it now has its own tile and bucket list on Cost: leavers still licensed (with what it has cost since each contract ended), dormant licences (from the directory collector’s last sign-in), second accounts of one person, spend nobody owns, work still done by hand and rework after failed actions (from the history export, at the loaded rate), and joiners kept waiting (days always; euros once you state a rate). None is added to “recoverable” — each needs a decision, not a cleanup. Every bucket has its people or accounts behind it and a CSV.',
        'True-up. A price-book row can now state how many seats were bought and when it renews; Cost › Spend shows bought against assigned per row — unused seats as shelfware, over-assigned seats as the exposure the vendor charges for — with the days to renewal. The board’s Money page prints the hidden buckets and shelfware next to the recoverable leaks, and five findings carry the same numbers into Risk & findings.'
      ]
    },
    {
      version: '2026.9.23', date: '2026-09-03',
      changes: [
        'Toxic combinations. Separation of duties as data: each pair is two things one account must not hold together — a permission category, a word in a permission name or an account type on either side — checked against every account. Four defaults hold on any tenant (privileged access on an external, test or shared account; two privileged groups on one account; finance with procurement as the example to edit). Violations appear as a tab under Risk & findings, as a finding, as a critical control on Compliance (NIS2 21(2)(i), ISO A.5.3, BIO 6.1.2), and add to the account’s risk; the pairs are edited under Settings › Classification with a live count.',
        'Identity outliers. Every person with access gets an outlier score from three explained factors: how little they share with their closest peer, how much of their access no rule or product hands out, and how much of it fewer than one in a hundred people hold. People gains the column and a tile; the person drawer shows the three factors with the entitlements behind them; a finding lists people scoring 70 or more.',
        'Compliance reads as a scorecard now: each control is what it is and why, where you stand against the limit with a gauge, and who owns it by when — the editing controls fold behind “Edit”. Compliance is also gated on a reconciliation like the other Governance views.'
      ]
    },
    {
      version: '2026.9.22', date: '2026-09-03',
      changes: [
        '“Am I compliant?” gets its own page under Governance: Compliance. Every control now carries a severity (critical, high, medium, low), the framework articles it evidences (NIS2 21(2), ISO 27001:2022 Annex A, BIO) and, where one exists, the finding that computes the same thing. The score is weighted — a failed critical control counts three times a housekeeping one — and the page groups controls by severity, critical first, with a filter per framework.',
        'Each control can carry an owner and a due date, and a failing control can be accepted as a known risk until a date, by someone, for a reason: it then counts as met and says so. Every change to a threshold, owner or exception is logged with what it replaced. The whole scorecard exports as CSV or JSON.',
        'The compliance score travels with every snapshot, so Snapshots gains a “Compliance over time” line and Diff reports it against the baseline. The board report’s policy page prints severity, framework references, owner, due date and accepted exceptions.',
        'The empty page no longer claims everything starts with the reconciliation — a vault alone is a start — and no longer lists the reconciliation’s columns.'
      ]
    },
    {
      version: '2026.9.21', date: '2026-09-03',
      changes: [
        'Sidekick now checks that the imports belong together. Every slot takes any file, so a vault from one customer and a reconciliation from another used to build a model without complaint. Files from one tenant overlap — the vault’s people hold the reconciliation’s accounts, the rules’ departments exist in the vault, the granted export’s people are vault people — and that overlap is measured per pair of sources: reconciliation ↔ vault, granted ↔ vault, history ↔ vault, granted ↔ reconciliation, rules ↔ vault, rules ↔ reconciliation, directory ↔ reconciliation, product assignments ↔ reconciliation.',
        'A pair with well over half its items found “fits”; a few percent “does not fit”. A failing pair shows as a notice on every view and as a toast the moment an import breaks the fit; Sources has the full picture with an example of what was not found. Pairs with too few items on one side are not judged.'
      ]
    },
    {
      version: '2026.9.20', date: '2026-09-03',
      changes: [
        'The loader now covers every heavy step. Restoring stored imports at startup ran with no veil at all when there was no snapshot — a large vault made the page look hung — and drawing a view never had one: opening Role mining, switching a tab or moving a slider froze the screen for as long as the proposal took. Each view now remembers how long it took; anything over 120 ms, or a first visit on a large import, draws behind the veil.',
        'The proposal itself is faster on large organisations: merging scores each pair from the smaller profile, and a context of hundreds of sibling departments seeds the merge with the largest 150 and attaches the rest in one pass. 4,000 people over 500 departments: 3.4 → 1.5 s.'
      ]
    },
    {
      version: '2026.9.19', date: '2026-09-03',
      changes: [
        'Long explanations sit behind an ⓘ now, on every screen: any note, card subtitle, tile footer or page intro over a couple of lines shows its first sentence and the rest on hover. Short notes stay where they were; tables and the board report are untouched.'
      ]
    },
    {
      version: '2026.9.18', date: '2026-09-03',
      changes: [
        'Core vs long tail counts job titles by name, not by HR code: a title carried under several codes (one tenant has “Engineer” under four) is one job, and splitting its headcount could drop it out of the core.'
      ]
    },
    {
      version: '2026.9.17', date: '2026-09-02',
      changes: [
        'The department hierarchy is now the natural layering of the proposal. Where the vault carries parent links, every level becomes an attribute of its own (department level 1, 2, …): a rule on a branch — “Directie Intramurale Zorg”, 2,092 people — is the generic rule, the leaf department or the job title within it the specialisation, and “builds on” follows membership so a leaf rule sits under its branch. HelloID cannot condition on a branch, so the export spells it out as the “one of” list of every department beneath it. On a real vault six levels deep the top branches surface as the first roots.',
        'When a granted or reconciliation export is loaded that reaches nobody in the vault, Role mining now opens the HR side instead of a dead “no attributes” card.'
      ]
    },
    {
      version: '2026.9.16', date: '2026-09-02',
      changes: [
        'Core vs long tail replaces the staff word list. A word list guesses about one HR vocabulary; headcount is a fact about every one. Job titles are ordered by how many people hold them; the titles that together hold 80% of people are the core — operational by construction — and the rest is the long tail, which counts for half in the proposal because it fits self-service better than rules. The “Staff roles” list in Settings is gone.',
        'Role fit now reads “46 of 208 job titles hold 80% of people” with the typical title size and the same figure for departments — how concentrated the organisation is, which is what decides how far roles will get it. The placed tile splits core jobs, long tail and last year’s flow; a “long tail” pill marks rules mostly over titles outside the core.'
      ]
    },
    {
      version: '2026.9.15', date: '2026-09-02',
      changes: [
        'Roles from HR now knows what a person is worth to a rule set. Someone who joined, moved or left in the vault’s last year counts double — that is the join, move or leave a rule would have handled, and where roles pay. Someone whose job title or department reads as staff work — HR, finance, IT, communication, projects — counts half: staff roles are project-based and better served by self-service, while operational roles fit rules densely. That is why healthcare models well with roles and government does not.',
        'A “Role fit” tile leads with the share of operational people — the assessment headline before any mining — and the placed tile splits operational, staff and last year’s flow. In the forest a “staff” pill marks rules mostly over staff roles and ⇄ marks rules over people with recent flow.',
        'The staff words are a third recognition list in Settings › Classification (“Staff roles”), editable like the other two, with live counts; Dutch compounds match on containment for longer tokens (kwaliteitsadviseur).'
      ]
    },
    {
      version: '2026.9.14', date: '2026-09-02',
      changes: [
        '“Decides access” is measured once a reconciliation is loaded: how much of the granted access rules on each attribute alone explain, scaled so the strongest attribute counts most. Without access the defaults stand (job title most, department and team much, the rest a little). The Attributes table shows “auto — most (measured)” with the share explained on hover; picking a value overrules it, “auto” hands it back.',
        'The pyramid’s alike tie-break and the mined rules’ Alike column use the same weights, so the HR-side proposal and the access-side miner read alikeness on one scale.'
      ]
    },
    {
      version: '2026.9.13', date: '2026-09-02',
      changes: [
        'Roles from HR is one card now, drawn instead of tabulated: a pyramid strip shows the layers the cap reaches — one attribute, two, three — with the rules and people in each and where the cap cuts; below it a forest of bars, one block per generic rule with its specialisations indented under it, bar length for people and tone for how alike they are. Click a bar for its people; search filters the blocks.',
        'The exploratory cards — each combination on its own, the smallest-group sweep, exploring one combination — are gone; the proposal made them redundant. The tiles, the smallest-group / cap / alike sliders, the attribute switches, the cap-cost table and the export stay.'
      ]
    },
    {
      version: '2026.9.12', date: '2026-09-02',
      changes: [
        'The rule cap is now a depth budget spent from the top of the pyramid. Proposed rules are taken layer by layer — every single-attribute rule worth a slot first, then the two-attribute rules that add something on top of them, then three — so a cap of 100 gives every job title its generic rule before any of them gets a department-specific one, instead of spending the slots on one title’s every corner.'
      ]
    },
    {
      version: '2026.9.11', date: '2026-09-02',
      changes: [
        'The proposed rule set is now the pyramid without the access side: a generic job-title rule holding the basic permissions, and under it the department, location or contract-type rules that add the specific ones. Each rule shows what it builds on, and the table reads as a forest — root, then the rules on top of it.',
        'Alikeness now knows that a job title is the job. Every attribute carries a weight for how much it decides access (job title most, department and team much, the rest a little — editable per attribute in the Attributes table): an attribute a rule conditions on counts in full, an open one by how much more its people agree on it than everyone does. A “one of” list does not fix its attribute; it counts by its lift, so a list of every title is not a title rule.',
        'A list that covers nearly every value in its context collapses to the wider rule — “Helpende in one of 73 departments” is Helpende. Single-attribute roots may sit below the alike floor; only rules on two or more attributes must clear it.',
        'On a real vault the proposal at a cap of 100 now reads: Verzorgende IG (509 people) with six specialisations, Helpende (456) with four, Woonzorgassistent, Helpende plus — 95% of people placed, 100% at a cap of 500.'
      ]
    },
    {
      version: '2026.9.10', date: '2026-09-02',
      changes: [
        'A proposed rule must itself be at least the alike floor. Gain is counted in people, so a job-title rule covering 449 people at 10% alike used to win a slot early — it placed many people from nothing. That is a department list, not a role; the floor that governs merging now governs candidacy too.'
      ]
    },
    {
      version: '2026.9.9', date: '2026-09-02',
      changes: [
        'Roles from HR now proposes a rule set instead of ranking attributes. No access model uses one attribute, so every merged rule from every combination is a candidate and rules are taken one at a time by how much more alike they make the people they cover than the rules already taken do: wide rules place, specific rules sharpen, and the mix — job titles here, department and title there, department underneath — is what the data supports. On a real vault the set within a cap of 100 places 99% of people; a “What the cap costs” table reads the same proposal off at 50, 100, 200, 500 and 1,000.',
        'Two switches per attribute: “Use” (a cost centre per person is switched off by the data itself) and “In every rule” (insist on job title, the way an RBAC model would). The proposal, the candidates and the alikeness measure all follow the switches.',
        'Export the proposed rules as HelloID business rules; the categories column names each rule’s attributes.',
        'Fixed: cohort keys were joined without a separator since 2026.9.7, so two different value combinations could in theory land in one group.'
      ]
    },
    {
      version: '2026.9.8', date: '2026-09-02',
      changes: [
        'The pyramid now uses alikeness too. When two attributes explain the same access and govern equally sensitive entitlements, the one whose groups are more alike on everything else wins the level; the suggestion note says how alike the deepest groups are.',
        'Mined rules carry an “Alike” column and drawer row — how much more the people a rule selects resemble each other than everybody does — so a rule that explains access by accident of grouping shows up next to one that describes a real role.'
      ]
    },
    {
      version: '2026.9.7', date: '2026-09-02',
      changes: [
        'Roles from HR now fits the organisation into HelloID’s rule cap. Sibling groups merge into one rule with a “one of” list as long as the merged rule stays alike enough (slider, default 50%): three wards with the same titles and site are one rule, and a ward of two is placed by joining its siblings instead of being left over. On a real vault, 374 departments became 85 rules placing everyone.',
        'With two or more attributes the rules stack the way HelloID applies them: the wide rule (department) sits under the specific one (department + job title) and catches whoever the specific rule cannot. A “Specific” tile says how many placed people get the specific rule.',
        'A “What the smallest group costs” table shows rules, over-cap, placed, alike and specific at every smallest-group size; click a row to use it. The rule cap has a slider here too (up to 1,000 — it is HelloID’s limit, not the tool’s), shared with the pyramid.',
        'The export writes list conditions in HelloID’s own “one of: a, b, c” form, with the level and over-cap state in the categories column.'
      ]
    },
    {
      version: '2026.9.6', date: '2026-09-02',
      changes: [
        'Roles from HR now scores on alikeness. A role is a group of people who are roughly alike, so every candidate is scored on the people it places in defendable cohorts × how much more the members of those cohorts resemble each other on every other attribute than everybody does. A rule for everybody scores zero by construction; more cohorts is more specific, not more expensive.',
        'HelloID’s rule cap is part of the score: people placed counts only the largest cohorts that fit the cap, so a combination that needs 260 rules is judged on the 100 it can have. Over-cap cohorts stay visible, ranked past the cap.',
        'Three-attribute combinations are candidates too. Attributes that cannot group even half the people at the smallest group size — a cost centre per person — are left out and named, instead of dragging every score down.'
      ]
    },
    {
      version: '2026.9.5', date: '2026-09-02',
      changes: [
        'Role mining opens with only the vault loaded. A new “Roles from HR” tab mines the condition half of a rule set from the contracts alone: every attribute and every pair (department, job title, location, …) is scored on how many people it places in a cohort large enough to defend as a rule and how many roles those cohorts really tell apart. The chosen pair’s cohorts are the candidate roles — condition, headcount, members — exported as HelloID business rules with nothing granted yet, so a consultant can draft the skeleton before a target system is connected.',
        'With a reconciliation loaded the tab sits next to the pyramid and explains why the levels look the way they do; the access side is unchanged.'
      ]
    },
    {
      version: '2026.9.4', date: '2026-09-01',
      changes: [
        'Mined rules now show risk: each entitlement in the rule drawer carries its risk score, and the rule itself gets an aggregate — the riskiest entitlement it grants, the same weakest-link reading as coverage. The mined-rules table has the aggregate as a sortable column, so the risky proposals surface first.'
      ]
    },
    {
      version: '2026.9.3', date: '2026-09-01',
      changes: [
        'Mined name groups are called “patterns” now (Dutch: “patronen”) — “family” and “scheme” were vague; the wizard, the conventions view and the settings notes all use the one word.'
      ]
    },
    {
      version: '2026.9.2', date: '2026-09-01',
      changes: [
        'The recognition vocabulary is now editable data instead of code: Settings › Classification gains two “Name recognition” lists — words an entitlement name starts with per category, and words an account name begins or ends with per account type. Edits travel with the settings export; deleting every row brings the built-in list back.',
        'The wizard’s “auto” badge now says “recognised” — it means the name was recognised from those word lists, and a wizard answer always wins over recognition.',
        'The last of the hidden filter code is gone: hints were regex tables inside the code, now they are the plain word lists you can see and edit.'
      ]
    },
    {
      version: '2026.9.1', date: '2026-09-01',
      changes: [
        'The Dutch settings tab for matching is called “Matching” again, the same word the sidebar uses — it had drifted to “Koppeling”.'
      ]
    },
    {
      version: '2026.8.24', date: '2026-09-01',
      changes: [
        'Classification rethought: no more pattern filters. Every permission and account is placed in a naming family mined from the actual data (per system), and classification is an answer per family or per single item \u2014 like categorising bank statements. Built-in knowledge (PRIV means privileged, adm- means admin account) classifies automatically until you answer otherwise, and accounts holding privileged entitlements class as admin accounts whatever their name says.',
        'The classification wizard shows every family with its current answer and where it came from (your answer, automatic, none yet); changing the choice classifies every member, single members can be corrected, and names without a family are tagged one by one. A reconciliation or directory import opens it when anything is unanswered.',
        'Settings \u203a Classification now holds definitions only (label, sensitivity, weight, colour) with live counts; family and item answers travel with the settings export. Existing category and class definitions survive; old custom pattern rules do not \u2014 re-answer them once in the wizard.',
        'Clearer names for the two account axes: \u201cAccount type\u201d (what it technically is: admin, service, test \u2026) and \u201cWorkforce category\u201d (who it works for: payroll, temp, supplier \u2026 \u2014 formerly \u201cAccount classification\u201d). Workforce categories keep their layered detection unchanged.'
      ]
    },
    {
      version: '2026.8.23', date: '2026-08-31',
      changes: [
        'Accounts and rows accounted for in the HelloID reconciliation no longer count against the fault KPIs \u2014 a justified account is, by definition, OK. Resolutions are per entitlement: whole-account KPIs (unowned, unowned-enabled, service, former-employee, disabled-entitled, dormant) need every row excluded or resolved; the privileged-account KPI is judged on its privileged rows alone; access outside the IAM model counts only unresolved rows. Composition KPIs (admin, test, shared, wide accounts) measure what exists regardless.',
        'The export carries only the resolution type; the remark and end date entered in HelloID stay behind in HelloID.'
      ]
    },
    {
      version: '2026.8.22', date: '2026-08-31',
      changes: [
        'Policy KPIs: a new Policies view holds 24 quality KPIs an organisation sets for itself \u2014 unowned, admin, service, test, shared, disabled, dormant and former-employee accounts, privileged accounts without an owner, people with more access than the rules give, peer outliers, employees without an account, duplicate employee ids, approvals routed to someone who left, empty and deeply nested groups, access outside the IAM model, rule coverage, and more \u2014 each with its own adjustable limit.',
        'Every KPI shows today\u2019s number against the limit, met or not met, the accounts and people behind the number, and one line on how to improve. The overall score counts the KPIs that pass \u2014 groundwork for certifications such as NIS2. The catalog follows what the field measures (SailPoint outlier factors, Saviynt posture metrics, Omada\u2019s KPI model) using only data the tool already reads.',
        'Dormant accounts use the last sign-in the collectors already ship (AD: the replicated lastLogonTimestamp; Entra: signInActivity); KPIs whose import is missing say what they need instead of scoring.',
        'Limits are saved with the settings and exported in the settings file; the board report gains a Policy KPIs sheet with the same numbers. The KPI shape follows the IAM-masterplan threshold policies, so chosen limits can migrate to a full policy engine later.'
      ]
    },
    {
      version: '2026.8.21', date: '2026-08-31',
      changes: [
        'HelloID allows about 100 business rules, so mined rules are now ranked: rank 1 is the baseline, and each next rank goes to the rule that explains the most access nothing above it explains. The best 100 sit inside the cap; everything past it stays visible, marked "over the rule cap".',
        'The rules table sorts by rank, the drawer shows each rule’s rank, and a note states what the best 100 explain versus the full set. The rule exports are ordered best-first, with over-cap rows carrying an "Over rule cap" category.',
        'The cap is a setting in the mining-hygiene card (default 100, 0 switches it off).'
      ]
    },
    {
      version: '2026.8.20', date: '2026-08-31',
      changes: [
        'The product is now called HelloID Sidekick — it works alongside HelloID rather than only reporting on it. New home: github.com/arnoutvandervorst/helloid_sidekick (the old address redirects). File formats, settings and browser storage are unchanged; existing exports and collector scripts keep working.'
      ]
    },
    {
      version: '2026.8.19', date: '2026-08-31',
      changes: [
        'Target-attribute analyzer: a new "Target attributes" tab in Field mapping profiles every attribute of the collected AD/Entra accounts — how many accounts have a value, how many distinct values, the most common ones — with a value-distribution drawer per attribute.',
        'With a mapping loaded it answers the two questions that matter before trusting it: which attributes hold real data that no mapping field writes (nothing keeps them up to date), and which mapped attributes are empty today (the first update run would write them on nearly every account).',
        'The tab works from a directory import alone; mapped attributes link straight into the update simulation.'
      ]
    },
    {
      version: '2026.8.18', date: '2026-08-31',
      changes: [
        'Plain-language sweep across the dashboard: ~70 figurative or insider phrasings rewritten in both languages ("What the paperwork carries" → "What the HR data provides", "it travelled with them" → "usually kept from an earlier role", and many more).',
        'One word per concept everywhere: "drift" became "unmanaged access/assignments" (NL "onbeheerd"), the four different meanings of "floor" became baseline, threshold and minimum, and EN/NL now say the same thing where they used to diverge.',
        'Renames: Bus factor → Key-person risk, Blast radius → Reach, the Lift column → "× vs organisation", the cost Leaks tab → Wasted spend ("hard buckets" → "directly recoverable").'
      ]
    },
    {
      version: '2026.8.17', date: '2026-08-31',
      changes: [
        'Imported-rule polish: a rule whose only conditions are the Person and time-frame clauses now reads "everyone active" in the rules table instead of a dash, with the clauses in the tooltip.',
        'The rule drawer’s conditions render as a proper table — facet, operator and values clearly separated — with a note stating the semantics: every condition must hold, values within one condition are alternatives.',
        'The account-entitlement card got a capitalized title, and raw entitlement names in the drawer read as data (monospace).'
      ]
    },
    {
      version: '2026.8.16', date: '2026-08-30',
      changes: [
        'Mined rules condense the way HelloID allows: sibling rules merge into multi-value "one of" conditions, iterated across every attribute until nothing merges, and the condensed set is now the canonical output — the mined-rules table, the counts and the pyramid-rules.csv export all use it, with the raw single-value set kept as a separate export and each condensed rule naming the rules it replaced in its drawer.',
        'The coverage-first set condenses the same way, and its export carries the merged conditions.',
        'Imported HelloID rules condense without a person vault: exact lossless merges (same entitlements, same other conditions) are proposed from the rules alone; people counts and near-miss trades appear once an evaluation exists. Not/contains/empty conditions and the Person and time-frame clauses are never widened.',
        'Generated rule names no longer carry a kind prefix like "Piramide" — the name is the conditions; the {kind} token in the naming template still works.'
      ]
    },
    {
      version: '2026.8.15', date: '2026-08-28',
      changes: [
        'The field-mapping simulation names its gaps: a collection-gap card lists every mapped attribute the loaded directory never collected, separating what a re-collect fixes from what the source API does not have — with the exact command line and a pre-filled collector download.',
        'Both collectors take -ExtraAttributes for attributes outside their built-in set, and the built-in set widened (AD: cn, homeDirectory, homeDrive, scriptPath, profilePath, wWWHomePage; Entra: preferredLanguage, otherMails).',
        'Fixed: legacy accountMappings field names (AdditionalFields.*) never matched the attribute aliases, so every such field wrongly read as having no counterpart.'
      ]
    },
    {
      version: '2026.8.14', date: '2026-08-28',
      changes: [
        'Brand accent color: one picker drives buttons, links, active tabs, the first chart color, the gradient marks and the printed report — in both themes.',
        'Per-brand default theme (a visitor’s own toggle still wins) and a custom welcome line on the empty start page.',
        'Board report extras: a contact row on the cover and a footer line printed on every sheet.'
      ]
    },
    {
      version: '2026.8.13', date: '2026-08-28',
      changes: [
        'Storage transparency: a Settings › Storage tab lists everything the app keeps in the browser — settings and decisions, branding, UI preferences, the snapshot archive and the raw imported files — with live sizes, per-store clear buttons and clear-everything.',
        'A storage kill switch: turning "Remember data in this browser" off wipes every store and stops all saving; the session keeps working in memory and forgets on reload.',
        'The first persisting import announces itself once, with a pointer to the Storage tab; anonymous usage statistics gained their own toggle there.',
        'The settings export is now described honestly: it contains the match decisions and books, names and employee ids included.'
      ]
    },
    {
      version: '2026.8.12', date: '2026-08-28',
      changes: [
        'Versioning and a changelog: CalVer version in the topbar, an About card in Settings, this history rendered in-app, and a generated CHANGELOG.md.'
      ]
    },
    {
      version: '2026.8.11', date: '2026-08-28',
      changes: [
        'Person link card in the account drawer: an unlinked account shows its top candidates with confirm/reject/search, a linked one shows the attribution and the means to override it; name-match attributions render as proposals, not settled links.',
        '"Employee category" renamed to "Account classification", overridable per account from the drawer, with a link to the classification settings.',
        'Field mappings in the older accountMappings shape import and simulate; source mappings among them are still refused with an explanation.',
        'Closest peer is a clickthrough; the unique-entitlements list became a "Unique vs peer" column in the entitlements table.'
      ]
    },
    {
      version: '2026.8.10', date: '2026-08-27',
      changes: [
        'Field-mapping import and attribute-update simulation: the target connector’s v1 mapping export as data — per field the mode per provisioning action — and an Update simulation that evaluates every in-scope field per person (Complex JavaScript runs faithfully) and diffs it against what the collected AD/Entra holds today.'
      ]
    },
    {
      version: '2026.8.9', date: '2026-08-17',
      changes: [
        'Directory group structure: Entra query-based groups and AD nesting chains detected from the collectors; permissions say whether a holder is a direct member or holds via a chain.',
        'Systems as a first-class permission dimension: per-system spend, risk, coverage and drawer, plus a finding for systems outside the rule model.',
        'Classic role model ported: relevance/lift role cards, exception lists and discovered clusters as Mining tabs, with lift explained where it is shown.',
        'Answers to the public feedback board: per-rule people export, entitlement description notes, and an import-blocker pre-flight.'
      ]
    },
    {
      version: '2026.8.8', date: '2026-08-16',
      changes: [
        'Name-generation workbench: conventions as live instruments with collision testing, per-person iteration ladders and aligned intake previews.',
        'Mining hygiene: exclusions, a rule-name template and a deepest-group preference; Manager dropped as a pyramid attribute (derived, not structural).',
        'Mined rules open from the whole row and name their audience in the drawer.'
      ]
    },
    {
      version: '2026.8.7', date: '2026-08-14',
      changes: [
        'Nedap ONS workbench: the matrix workbook imported as editable data, scope-mapping and medewerkers tabs managed in-app, connector CSVs exported, and the official mapping CSVs imported for id↔name translation.',
        'Risk and Cost split into tabs; every hero tile on Overview and Cost is clickable.'
      ]
    },
    {
      version: '2026.8.6', date: '2026-08-13',
      changes: [
        'Matching workbench: scored candidates per unowned account, human decisions in an exportable match book, a paged approval flow, and a generated fix script that writes the matching attribute to AD or Entra (dry-run by default).',
        'The Entra connector intake answered from a collector run; collectors survive schema-less attributes and log progress.',
        'Synthesized data carries its provenance, and the synchronous builds got a busy veil.'
      ]
    },
    {
      version: '2026.8.5', date: '2026-08-10',
      changes: [
        'Unified classification: one layered engine for account classes and workforce categories, with linked pricing and risk multipliers.',
        'Directory import: read-only AD/Entra collector scripts, downloadable from the Directory slot, feed a pre-HelloID analysis without any HelloID export.'
      ]
    },
    {
      version: '2026.8.4', date: '2026-08-05',
      changes: [
        'Health checks on every import, surfaced in the sources overview; parsing assumptions hardened.',
        'Naming-convention analysis: scheme detection, migration signals and strays.',
        'Leaver assurance, mover revoke checklists and bus-factor analysis.'
      ]
    },
    {
      version: '2026.8.3', date: '2026-08-04',
      changes: [
        'Every import optional: each view says what it needs and locks until it has it.',
        'Contract history read as history: flow, movers, managers, latency, creep and a licence forecast, cut by department.',
        'Attestation packs previewed before export, and the access review assembled per manager.',
        'Settings split into tabs; the model build made near-linear in import size.'
      ]
    },
    {
      version: '2026.8.2', date: '2026-08-03',
      changes: [
        'Peer analysis: people who hold the same access, and defensible copying.',
        'The model builds once per import batch; the views module split at its seams.'
      ]
    },
    {
      version: '2026.8.1', date: '2026-08-02',
      changes: [
        'Vault, granted-entitlements and activity imports; business rules compared against the reconciliation export and evaluated against the vault.',
        'Role mining: attribute pyramid from the organisation’s own shape, bundle mining as the fallback, coverage reported to the board.',
        'Every reconciliation row explained, with the residue named.',
        'A fictional demo tenant, impossible to mistake for a real one; account-to-person matching made tunable.'
      ]
    },
    {
      version: '2026.7.1', date: '2026-07-29',
      changes: [
        'Initial release: HelloID reconciliation analytics — risk, cost and findings over the reconciliation export, English and Dutch, self-hostable, no dependencies.'
      ]
    }
  ];

  HR.changelog = { VERSION: ENTRIES[0].version, ENTRIES };
})(window.HR);
