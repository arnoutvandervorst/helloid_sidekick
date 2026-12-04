/* Bootstrap: state, routing, import pipeline, snapshot + baseline wiring. */
(function (HR) {
  'use strict';

  const U = HR.util, el = U.el, T = (k, p) => HR.i18n.t(k, p);

  const state = {
    parsed: null,          // last parse result
    model: null,           // current model
    baselineModel: null,
    baselineSnapshot: null,
    baselineId: null,
    currentSnapshotId: null,
    snapshots: [],
    diff: null,
    review: null,          // pending configuration proposals for the current import
    ruleSet: null,         // parsed HelloID business-rule export, when one is loaded
    vault: null,           // parsed HelloID Vault export: persons, contracts, attributes
    directory: null,       // AD/Entra collector export: pre-HelloID baseline
    saconfig: null,        // Service Automation configuration export: forms, data sources, scripts
    granted: null,         // what HelloID believes is granted right now
    history: null,         // what HelloID did, when, why, and whether it worked
    demo: null,            // set while showing the published fictional tenant
    products: null,        // Service Automation product catalogue
    assignments: null,     // who holds which product, and who approved it
    raw: {},               // the text of each companion import, so a refresh can restore it
    importedAt: {},        // when each was loaded — decisions rest on how old these are
    fileNames: {},         // the name each came in under, so a restore does not invent one
    view: 'overview',
    params: {}
  };

  /* ------------------------------------------------------------- rendering */
  /* ---- rendering ------------------------------------------------------------
     A view builds synchronously, and a heavy one — role mining over a few thousand
     people — freezes the page for a second or more. render() therefore decides first
     whether to put the veil up: it remembers how long each view (and tab) took last
     time, and a view that took more than HEAVY_MS, or is unknown on a large model,
     is drawn behind the veil. Overlapping requests coalesce into one draw. */
  const HEAVY_MS = 120;
  const renderCost = new Map();
  let renderQueued = false, renderPending = false;
  const renderKey = () => state.view + (state.params && state.params.tab ? ':' + state.params.tab : '');
  const largeModel = () => !!(state.model && (
    (state.model.vault && state.model.vault.persons.length > 500) ||
    (state.model.summary && state.model.summary.rows > 20000)));
  function render() {
    if (navHold) return;
    const cost = renderCost.get(renderKey());
    const heavy = cost === undefined ? largeModel() : cost > HEAVY_MS;
    if (!heavy) { renderNow(); return; }
    if (renderQueued) { renderPending = true; return; }
    renderQueued = true;
    withBusy(T('busy.render'), () => { renderNow(); }).then(() => {
      renderQueued = false;
      if (renderPending) { renderPending = false; render(); }
    });
  }

  function renderNow() {
    const started = performance.now();
    const key = renderKey();
    applyChromeBanner();
    const root = document.getElementById('view-root');
    root.innerHTML = '';
    const worksEmpty = state.view === 'settings' || state.view === 'snapshots' || state.view === 'sources' ||
      state.view === 'nedap' || state.view === 'fieldmap' || state.view === 'systems' || state.view === 'actions' || state.view === 'scripts' || state.view === 'choose';
    if (!state.model && (!worksEmpty || (HR.dashboard && HR.dashboard.active()))) { emptyState(root); return; }
    /* A dashboard is a fence, not a hint: a view outside it does not render. */
    if (HR.dashboard && HR.dashboard.active() && !HR.dashboard.views().includes(state.view)) {
      root.appendChild(el('section', { class: 'empty-state' }, [
        el('h1', { text: T('db.notHere', { name: HR.dashboard.name() }) }),
        el('p', { text: T('db.notHereBody') }),
        el('p', {}, el('button', { class: 'btn primary', text: T('db.toLanding', { view: T('nav.' + HR.dashboard.landing()) }), onclick: () => go(HR.dashboard.landing()) }))
      ]));
      if (HR.nav) HR.nav.render();
      return;
    }
    const fn = HR.views[state.view] || HR.views.overview;
    const missing = HR.views.missingFor ? HR.views.missingFor(state.view) : [];
    /* A view outside this edition still opens (a colleague's link must work) but says
       where it lives, so the sidebar's silence about it is not a mystery. */
    if (HR.edition && HR.edition.chosen() && HR.edition.get() !== 'all' && HR.views[state.view] && !HR.edition.has(state.view) && state.view !== 'choose') {
      const owners = HR.edition.ownersOf(state.view);
      root.appendChild(el('div', { class: 'notice' }, [
        el('span', { text: T('ed.elsewhere', { edition: owners.map(id => T('ed.' + id + '.name')).join(' / ') || T('ed.all.name') }) + ' ' }),
        el('a', { href: '#', text: T('ed.switch'), onclick: e => { e.preventDefault(); go('choose'); } })
      ]));
    }
    if (state.fit && state.fit.worst === 'mismatch' && state.view !== 'sources' && HR.viewkit.fitNotice) {
      root.appendChild(HR.viewkit.fitNotice(state.fit));
    }
    if (tenantForeign() && HR.viewkit.tenantNotice) root.appendChild(HR.viewkit.tenantNotice(state));
    if (state.model && state.model.vocabChanges && HR.viewkit.vocabNotice) {
      const vc = state.model.vocabChanges;
      if (vc.perms.length + vc.accs.length) { if (state.view !== 'classify') root.appendChild(HR.viewkit.vocabNotice(vc)); }
      else vocabAck(true);
    }
    try {
      root.appendChild(missing.length ? HR.views.gatePage(state.view, missing) : fn(state.model, state.params));
    } catch (err) {
      console.error(err);
      root.appendChild(el('div', { class: 'card' }, [
        el('h2', { text: T('app.renderFail') }),
        el('p', { class: 'note', text: String(err && err.stack || err) })
      ]));
    }
    /* The page title the way the portal writes it: the section light, the page bold —
       "Target systems", here "Governance Compliance". */
    const h1 = root.querySelector('.view-head h1');
    if (h1 && !h1.children.length && HR.nav && HR.nav.groupOf) {
      const g = HR.nav.groupOf(state.view);
      const light = g && g !== 'favourites' && g !== 'dashboard' ? T('nav.g.' + g) : (HR.brand.state.productName || T('app.titleShort'));
      const page = h1.textContent;
      /* "Data Data points" says the section twice: a page already named after it stands alone. */
      if (light && !page.toLowerCase().startsWith(light.toLowerCase())) {
        h1.textContent = '';
        /* The section word is decoration for the eye; the heading a reader hears is the page. */
        h1.append(el('span', { class: 'h-light', 'aria-hidden': 'true', text: light + ' ' }), el('strong', { text: page }));
      }
    }
    /* The net under every view: anything marked with a facet the role lacks goes. */
    if (HR.access) HR.access.sweep(root);
    /* Long explanations fold behind an ⓘ, whichever view wrote them. */
    if (HR.viewkit && HR.viewkit.collapseNotes) HR.viewkit.collapseNotes(root);
    if (HR.nav) HR.nav.render();
    root.scrollTop = 0;
    renderCost.set(key, performance.now() - started);
  }

  /** The header's height: tab bars stick under it. The rail runs the full height. */
  function measureChrome() {
    const bar = document.querySelector('.topbar');
    document.documentElement.style.setProperty('--chrome-h', (bar ? bar.offsetHeight : 60) + 'px');
  }

  /* ---- the footer, as the HelloID portal draws it: product, version and links under
     the content, plus what the numbers rest on and the language / theme controls. */
  function renderFoot() {
    const line = document.getElementById('app-foot-line');
    if (!line) return;
    line.innerHTML = '';
    const product = HR.brand.state.productName || T('app.title');
    const link = (text, href, onclick) => el('a', { href: href || '#', text, target: href ? '_blank' : null, rel: href ? 'noopener noreferrer' : null,
      onclick: onclick ? e => { e.preventDefault(); onclick(); } : null });
    const dot = () => document.createTextNode(' \u00b7 ');
    line.append(
      el('div', { text: '\u00a9 ' + new Date().getFullYear() + ' ' + product + '. ' + T('hd.version', { v: HR.changelog.VERSION }) }),
      el('div', {}, [
        link(T('hd.changelog'), null, () => HR.viewkit.drawerChangelog()), dot(),
        link(T('hd.docs'), 'https://github.com/arnoutvandervorst/helloid_sidekick#readme')
      ])
    );
  }

  /* The banner is chrome, but it has to survive a re-render of the view it sits above. */
  function applyChromeBanner() {
    const host = document.getElementById('demo-host');
    if (!host) return;
    const wanted = !!state.demo;
    if (wanted === !!host.firstChild) return;
    host.innerHTML = '';
    const b = HR.demo.banner();
    if (b) host.appendChild(b);
    measureChrome();
  }

  /* ---- workspaces: the customer this browser tab is about ---- */
  function renderWorkspacePicker() {
    const sel = document.getElementById('workspace-select');
    if (!sel || !HR.workspace) return;
    sel.innerHTML = '';
    sel.title = T('ws.title');
    sel.setAttribute('aria-label', T('ws.title'));
    const active = HR.workspace.active();
    /* A dashboard's workspace is chosen by the dashboard, not here. */
    HR.workspace.list().filter(w => !w.dashboard || w.id === active.id).forEach(w => sel.appendChild(el('option', { value: w.id, text: w.name, selected: w.id === active.id })));
    sel.appendChild(el('option', { value: '__manage', text: T('ws.manage') + '\u2026' }));
    sel.onchange = () => {
      if (sel.value === '__manage') { sel.value = active.id; workspaceDrawer(); return; }
      if (sel.value !== active.id) HR.workspace.switchTo(sel.value);
    };
  }

  function workspaceDrawer() {
    const active = HR.workspace.active();
    const body = el('div', { class: 'stack' });
    const rows = el('div', { class: 'stack' });
    const draw = () => {
      rows.innerHTML = '';
      HR.workspace.list().forEach(w => {
        const name = el('input', { type: 'text', value: w.name });
        name.style.minWidth = '220px';
        name.onchange = () => { HR.workspace.rename(w.id, name.value); renderWorkspacePicker(); };
        rows.appendChild(el('div', { class: 'row', style: 'gap:8px;align-items:center' }, [
          el('span', { class: 'pill ' + (w.id === active.id ? 'ok' : ''), text: w.id === active.id ? T('ws.current') : w.id }),
          name,
          w.id !== active.id ? el('button', { class: 'btn sm', text: T('ws.open'), onclick: () => HR.workspace.switchTo(w.id) }) : null,
          w.id !== HR.workspace.DEFAULT.id && w.id !== active.id
            ? el('button', { class: 'btn sm ghost', text: T('ws.delete'), onclick: async () => { if (!confirm(T('ws.deleteConfirm', { name: w.name }))) return; await HR.workspace.remove(w.id); draw(); renderWorkspacePicker(); } })
            : null
        ].filter(Boolean)));
      });
    };
    draw();
    const newName = el('input', { type: 'text', placeholder: T('ws.newPh') });
    newName.style.minWidth = '220px';
    body.append(
      el('p', { text: T('ws.note') }),
      rows,
      el('div', { class: 'row', style: 'gap:8px;align-items:center;margin-top:12px' }, [
        newName,
        el('button', { class: 'btn primary sm', text: T('ws.create'), onclick: () => {
          if (!newName.value.trim()) return;
          const id = HR.workspace.create(newName.value.trim());
          HR.workspace.switchTo(id);
        } })
      ])
    );
    HR.viewkit.openDrawer(el('div', {}, [el('h2', { text: T('ws.title') })]), body);
  }

  function emptyState(root) {
    /* A dashboard has no import to offer: the data is published, or it is not. */
    if (HR.dashboard && HR.dashboard.active()) {
      const err = state.dashboardError, src = HR.dashboard.source();
      root.appendChild(el('section', { class: 'empty-state' }, [
        el('h1', { text: HR.dashboard.name() }),
        el('p', { text: !src ? T('db.noSource') : err ? T('db.loadFailed', { source: src, error: err }) : T('db.noData', { source: src }) }),
        src ? el('p', {}, el('button', { class: 'btn primary', text: T('db.reload'), onclick: () => syncDashboardData(true).then(() => location.reload()) })) : null
      ]));
      if (HR.nav) HR.nav.render();
      return;
    }
    /* No edition chosen yet: the choice comes before the first import. */
    if (HR.edition && !HR.edition.chosen()) { root.appendChild(HR.views.choose(null, {})); return; }
    /* A view opened before any import keeps its own name and says what it needs. */
    const missing = state.view !== 'overview' && HR.views[state.view] && HR.views.missingFor ? HR.views.missingFor(state.view) : [];
    if (missing.length) { root.appendChild(HR.views.gatePage(state.view, missing)); if (HR.nav) HR.nav.render(); return; }
    const ed = HR.edition ? HR.edition.get() : 'all';
    root.appendChild(el('section', { class: 'empty-state' }, [
      el('h1', { text: T('empty.title') }),
      HR.brand.state.welcome ? el('p', { text: HR.brand.state.welcome }) : null,
      el('p', { text: ed && ed !== 'all' ? T('ed.' + ed + '.start') : T('empty.body') }),
      el('p', { class: 'row', style: 'justify-content:center' }, [
        el('button', { class: 'btn primary', text: T('empty.sources'), onclick: () => go('sources') }),
        demoManifest ? el('button', { class: 'btn', text: T('demo.load'), onclick: () => HR.demo.load() }) : null,
        sampleFile ? el('button', { class: 'btn',
          text: T('src.sampleFile', { name: sampleFile }), onclick: loadSample }) : null
      ])
    ]));
    if (HR.nav) HR.nav.render();
  }

  /* The hash names the view and, when the view is about one thing, that thing:
     "#person/500107" survives a reload and can be sent to a colleague. */
  /* A multi-file load (the demo) holds navigation and painting until it is done, so the
     page does not flash through every import's own view or count those as visits. */
  let navHold = false;
  const holdNav = on => { navHold = !!on; };
  function go(view, params) {
    if (navHold) return;
    if (view !== state.view && HR.nav && HR.nav.onNavigate) HR.nav.onNavigate();
    state.view = view; state.params = params || {};
    location.hash = view + (state.params.id ? '/' + encodeURIComponent(state.params.id) : '');
    render();
    HR.usage.view(view);
  }
  function parseHash() {
    const raw = location.hash.replace('#', '');
    const i = raw.indexOf('/');
    return i < 0 ? { view: raw, params: {} } : { view: raw.slice(0, i), params: { id: decodeURIComponent(raw.slice(i + 1)) } };
  }

  /* ---------------------------------------------------------------- import */
  /* ---- busy veil -----------------------------------------------------------
     The model builds synchronously on the main thread, so an import or a
     re-score freezes the page for as long as it takes. The veil is shown first
     and the browser is given two frames plus a macrotask to actually paint it
     before the blocking work starts. Depth-counted, so a batch of imports (the
     demo set) shows one veil from first file to last. */
  let busyDepth = 0, busyEl = null, busyLabel = null;
  function busyVeil() {
    if (busyEl) return busyEl;
    busyLabel = el('span', {});
    busyEl = el('div', { id: 'busy-veil', hidden: true },
      el('div', { class: 'busy-box' }, [el('span', { class: 'busy-spin' }), busyLabel]));
    document.body.appendChild(busyEl);
    return busyEl;
  }
  async function withBusy(label, fn) {
    const v = busyVeil();
    busyDepth++;
    if (busyDepth === 1) busyLabel.textContent = label;   // a nested phase keeps the first label
    v.hidden = false;
    /* Double-rAF paints the veil before the synchronous work — but rAF is
       suspended in hidden tabs, which used to hang every import and snapshot
       restore started in the background. The timeout fallback lets those
       proceed unpainted. */
    await new Promise(resolve => {
      let done = false;
      const go = () => { if (!done) { done = true; resolve(); } };
      requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(go, 0)));
      setTimeout(go, 150);
    });
    try { return await fn(); }
    finally { busyDepth--; if (!busyDepth) v.hidden = true; }
  }
  const rebuildBusy = () => withBusy(T('busy.recalc'), () => rebuild());

  async function importText(text, fileName, opts) {
    const result = await withBusy(T('busy.import'), () => importTextNow(text, fileName, opts));
    /* First import that persists: say so, once. Silence is the one thing the
       storage model is not allowed to have. */
    if (HR.storageMode && HR.storageMode.enabled() && !HR.storageMode.noticeSeen()) {
      HR.storageMode.markNotice();
      U.toast(T('toast.storageNotice'), 10000);
    }
    return result;
  }
  /* Fire-and-forget imports end here, not as an unhandled rejection the user never sees. */
  const importFailed = err => { console.error(err); U.toast(T('toast.importFail', { msg: (err && err.message) || String(err) }), 8000); };

  async function importTextNow(text, fileName, opts) {
    opts = opts || {};
    /* One drop zone: route by what the file says it is. JSON is either a settings
       file, a snapshot bundle or a vault export. */
    if (/^\s*[{[]/.test(text)) return importJsonFile(text, fileName);
    if (HR.nedapons.sniffMappingCsv(text)) return importNedapMappingCsv(text);
    if (looksLikeRuleExport(text)) return importRules(text, fileName);
    if (HR.attest.looksLikePack(headerOf(text).join(','))) return importAttestation(text, fileName);
    if (looksLikeAssignmentExport(text)) return importAssignments(text, fileName);
    const activityKind = looksLikeActivityExport(text);
    if (activityKind) return importActivity(text, fileName, activityKind);

    if (isRulesEntitlementExport(headerOf(text))) {
      U.toast(T('toast.rulesEntitlements'), 10000);
      return;
    }

    let parsed;
    try { parsed = HR.parse.parse(text, fileName); }
    catch (err) {
      /* Falling through to the reconciliation parser made every unrecognised export
         look like a broken reconciliation export. Say what is actually supported. */
      U.toast(T('toast.unknownFormat', { headers: (headerOf(text) || []).slice(0, 6).join(', ') }), 10000);
      return;
    }
    if (parsed.warnings.length) U.toast(parsed.warnings[0], 5000);

    state.parsed = parsed;
    state.noAutoRecon = false;
    HR.store.saveContext({ noAutoRecon: false });
    state.model = HR.model.build(parsed.records, buildOpts());

    /* The data point takes the vault loaded now when that vault is not already some
       other data point's: a vault imported just before its reconciliation belongs to it,
       last month's vault does not. A vault-only data point made moments ago for that
       vault is absorbed — its rows arrived. */
    const vaultOnly = state.snapshots.find(s => s.kind === 'vault' && s.id === state.currentSnapshotId);
    const vfp = state.raw.vault ? U.hash(state.raw.vault.length + '|' + state.raw.vault) : null;
    const owned = vfp && state.snapshots.some(s => s.vaultFingerprint === vfp && s.id !== (vaultOnly && vaultOnly.id));
    const snap = HR.store.makeSnapshot(parsed, state.model, {
      vault: owned ? null : (state.raw.vault || null), vaultFileName: owned ? null : (state.fileNames.vault || null)
    });
    const dup = state.snapshots.find(s => s.fingerprint === parsed.meta.fingerprint);
    if (dup) {
      state.currentSnapshotId = dup.id;
      U.toast(T('toast.duplicate', { name: dup.name }));
    } else {
      if (vaultOnly) {
        /* The reconciliation's own file-name date wins; the vault's only fills a gap. */
        if (!HR.store.dateFromName(parsed.meta.fileName)) snap.dataDate = vaultOnly.dataDate;
        await HR.store.remove(vaultOnly.id);
      }
      const res = await HR.store.put(snap);
      state.currentSnapshotId = snap.id;
      if (!res.persisted) U.toast(T('toast.noStorage'), 5000);
    }
    await refreshSnapshots();

    /* Compare with the data point before this one — by data date, not import order —
       every time, so month three is read against month two, not month one. */
    const prev = previousDataPoint(state.currentSnapshotId);
    if (prev) {
      await setBaseline(prev.id, true);
      if (!dup) U.toast(tenantForeign() ? T('toast.tenantWarn', { prev: prev.name })
        : T('toast.dataPointVs', { name: snap.name, date: U.fmtDate(snap.dataDate).split(',')[0], prev: prev.name, prevDate: U.fmtDate(prev.dataDate).split(',')[0] }), 8000);
    } else {
      await recomputeDiff();
      if (!dup) U.toast(T('toast.dataPoint', { name: snap.name, date: U.fmtDate(snap.dataDate).split(',')[0] }), 6000);
    }

    updateTopbar();

    /* First look at a new export: examine the classifications and lead with what
       is unmapped, before any number is presented. Skippable, and skipped runs
       still say how much is unclassified. */
    HR.usage.imported('reconciliation', parsed.records.length);
    state.review = null;
    if (!opts.quiet && state.model) {
      const ex = HR.wizard.examine(state.model);
      const open = ex.unmapped.permissions + ex.unmapped.families + ex.unmapped.cohorts;
      if (open && !HR.config.get().skipReview) {
        state.review = ex;
        go('classify', { filter: 'unclassified' });
        return;
      }
      if (open) U.toast(HR.i18n.t('wz.skippedToast', { n: U.fmtInt(open) }), 6000);
    }
    go('overview');
  }

  /**
   * What kind of file is this, without parsing all of it.
   *
   * The import panel offers a slot per source, and a slot has to be able to say "that is
   * a vault export, not a rule export" before it loads anything — dropping a file into
   * the wrong slot should be refused, not silently filed somewhere else.
   */
  function detectKind(text) {
    if (/^\s*[{[]/.test(text)) {
      let peek = null;
      try { peek = JSON.parse(text); } catch (e) { return null; }
      if (peek && peek.kind === 'helloid-tenant-export') return 'tenant';
      if (HR.config.looksLikeSettings(peek)) return 'settings';
      if (HR.config.looksLikeProductMap(peek)) return 'productmap';
      if (HR.config.looksLikeMatchBook(peek)) return 'matchbook';
      if (HR.config.looksLikeNedapBook(peek)) return 'nedapbook';
      if (peek.kind === 'helloid-recon-snapshots' || Array.isArray(peek.snapshots)) return 'snapshots';
      if (HR.directory.looksLikeDirectory(peek)) return 'directory';
      if (HR.audit.looksLikeAudit(peek)) return 'audit';
      if (HR.salint.looksLikeConfig(peek)) return 'saconfig';
      if (HR.products.looksLikeServiceAutomation(peek)) return 'products';
      if (HR.products.looksLikeProducts(peek)) return 'products';
      if (HR.fieldmap.looksLikeFieldMapping(peek)) return 'fieldmapping';
      if (HR.fieldmap.looksLikeSourceMapping(peek)) return 'sourcemapping';
      return 'vault';
    }
    const header = headerOf(text);
    if (!header || !header.length) return null;
    if (HR.nedapons.sniffMappingCsv(text)) return 'nedapmapping';
    if (HR.rules.looksLikeRules(header)) return 'rules';
    if (HR.products.looksLikeAssignments(header)) return 'assignments';
    const activity = HR.activity.classify(header);
    if (activity) return activity;
    if (HR.parse.looksLikeRecon(header)) return 'recon';
    return null;
  }

  /** Import into a named slot: refuse anything that is demonstrably a different export. */
  function importFileAs(file, expected) {
    if (!file) return;
    readFile(file, (text, encoding) => {
      const kind = detectKind(text);
      if (!kind) {
        U.toast(T('toast.unknownFormat', { headers: (headerOf(text) || []).slice(0, 6).join(', ') }), 10000);
        return;
      }
      if (expected && kind !== expected && kind !== 'tenant') {   // a tenant export fills every slot
        U.toast(T('toast.slotMismatch', { expected: T('src.' + expected), got: T('src.' + kind) }), 9000);
        return;
      }
      if (encoding !== 'utf-8' && encoding !== 'utf-8 (BOM)') {
        U.toast(T('toast.encoding', { encoding: encoding }), 4000);
      }
      importText(text, file.name).catch(importFailed);
    });
  }

  /** Drop a companion source without clearing the rest — each one stands on its own. */
  function clearSource(kind) {
    if (kind === 'fieldmapping') kind = 'fieldMapping';   // slot id vs state key
    if (!['rules', 'vault', 'granted', 'history', 'products', 'assignments', 'directory', 'fieldMapping', 'audit', 'saconfig'].includes(kind)) return;
    state[kind] = null;
    if (kind === 'rules') state.ruleSet = null;
    delete state.raw[kind];
    delete state.importedAt[kind];
    delete state.fileNames[kind];
    HR.store.saveContext({ [kind]: null, importedAt: state.importedAt, fileNames: state.fileNames });
    withBusy(T('busy.recalc'), () => rebuild()).then(() =>
      U.toast(T('toast.sourceCleared', { kind: T('src.' + kind) }), 4000));
  }

  /**
   * Unload the reconciliation without touching the snapshot archive. The archive is
   * history; this only says "build from the companions for now". The flag survives a
   * reload, or the auto-load of the newest snapshot would bring the import straight back.
   */
  function clearRecon() {
    state.parsed = null;
    state.currentSnapshotId = null;
    state.noAutoRecon = true;
    HR.store.saveContext({ noAutoRecon: true });
    withBusy(T('busy.recalc'), () => rebuild()).then(() =>
      U.toast(T('toast.sourceCleared', { kind: T('src.recon') }), 4000));
  }

  /* HelloID → Rules → Entitlements exports under the same name as the two files this
     tool does read, so it will be dropped here sooner or later. It is the entitlement
     list from the rules' point of view: how many rules grant each one, and whether the
     target system still has it. Both are already derived from the business-rule export,
     so there is no slot for it — but "not recognised" would be the wrong thing to say
     about a file HelloID really produces. */
  const RULES_ENTITLEMENTS = ['systemdisplayname', 'entitlementdisplayname', 'rulescount'];

  function isRulesEntitlementExport(header) {
    const cols = (header || []).map(h => String(h || '').toLowerCase().replace(/[^a-z]/g, ''));
    return RULES_ENTITLEMENTS.every(c => cols.includes(c));
  }

  function headerOf(text) {
    try {
      const firstLine = HR.parse.headerLine(text);
      return HR.parse.parseDelimited(firstLine + '\n', HR.parse.sniffDelim(text))[0] || [];
    } catch (e) { return []; }
  }

  function looksLikeActivityExport(text) {
    try { return HR.activity.classify(headerOf(text)); } catch (e) { return null; }
  }

  /** Entitlements granted and historic actions: what HelloID granted, and what it did. */
  async function importActivity(text, fileName, kind) {
    let parsed;
    try { parsed = HR.activity.parse(text, fileName); }
    catch (err) { U.toast(err.message, 7000); return; }

    state[parsed.kind] = parsed;
    state.raw[parsed.kind] = text;
    state.importedAt[parsed.kind] = Date.now();
    state.fileNames[parsed.kind] = fileName;
    HR.store.saveContext({ [parsed.kind]: text, importedAt: state.importedAt, fileNames: state.fileNames });

    if (parsed.empty) {
      U.toast(T('toast.activityEmpty', { kind: T('act.kind.' + parsed.kind) }), 6000);
    } else if (parsed.kind === 'history') {
      U.toast(T('toast.historyLoaded', { n: U.fmtInt(parsed.meta.rowCount), days: parsed.meta.activeDays,
        span: parsed.meta.spanDays == null ? '\u2014' : parsed.meta.spanDays }), 5000);
    } else {
      U.toast(T('toast.grantedLoaded', { n: U.fmtInt(parsed.meta.rowCount) }), 5000);
    }
    HR.usage.imported(parsed.kind, parsed.meta.rowCount);
    rebuild();
    go('activity');
  }

  function looksLikeAssignmentExport(text) {
    try { return HR.products.looksLikeAssignments(headerOf(text)); } catch (e) { return false; }
  }

  /** A decided attestation pack: the decisions come back as settings, the packs re-read them. */
  async function importAttestation(text, fileName) {
    let n = 0;
    try { n = HR.attest.importDecisions(text); }
    catch (err) { U.toast(err.message, 7000); return; }
    HR.usage.imported('attestation-decisions', n);
    rebuild();
    U.toast(T('toast.attestDecisions', { n: U.fmtInt(n), file: fileName }), 6000);
    go('org', { tab: 'attest' });
  }

  /** Product assignments: requested, approved, held. */
  async function importAssignments(text, fileName) {
    let parsed;
    try { parsed = HR.products.parseAssignments(text, fileName); }
    catch (err) { U.toast(err.message, 7000); return; }

    state.assignments = parsed;
    state.raw.assignments = text;
    state.importedAt.assignments = Date.now();
    state.fileNames.assignments = fileName;
    HR.store.saveContext({ assignments: text, importedAt: state.importedAt, fileNames: state.fileNames });
    HR.usage.imported('assignments', parsed.meta.rowCount);
    rebuild();
    U.toast(T('toast.assignmentsLoaded', {
      n: U.fmtInt(parsed.meta.rowCount), open: U.fmtInt(parsed.meta.openCount),
      products: parsed.meta.products
    }), 5000);
    go('products');
  }

  /** The catalogue and the assignments in one file (helloid-export.py / .ps1): each half
      lands in its own slot, and an empty half simply leaves that slot as it was. */
  async function importServiceAutomation(data, fileName) {
    const products = Array.isArray(data.products) ? data.products : [];
    const rows = Array.isArray(data.assignments) ? data.assignments : [];
    const ctx = { importedAt: state.importedAt, fileNames: state.fileNames };
    let pMeta = null, aMeta = null;
    if (products.length) {
      const text = JSON.stringify({ kind: 'helloid-products', source: data.source || '', tenant: data.tenant || '', products });
      try { state.products = HR.products.parseProducts(text, fileName); } catch (err) { U.toast(err.message, 7000); return; }
      state.raw.products = text; state.importedAt.products = Date.now(); state.fileNames.products = fileName; ctx.products = text;
      pMeta = state.products.meta;
      HR.usage.imported('products', pMeta.rowCount);
    }
    if (rows.length) {
      const text = U.toCSV(rows, null, { raw: true });
      try { state.assignments = HR.products.parseAssignments(text, fileName); } catch (err) { U.toast(err.message, 7000); return; }
      state.raw.assignments = text; state.importedAt.assignments = Date.now(); state.fileNames.assignments = fileName; ctx.assignments = text;
      aMeta = state.assignments.meta;
      HR.usage.imported('assignments', aMeta.rowCount);
    }
    if (!pMeta && !aMeta) { U.toast(T('toast.saEmpty'), 6000); return; }
    HR.store.saveContext(ctx);
    await withBusy(T('busy.recalc'), () => rebuild());
    U.toast(T('toast.saLoaded', { products: pMeta ? U.fmtInt(pMeta.rowCount) : '0', assignments: aMeta ? U.fmtInt(aMeta.rowCount) : '0' }), 6000);
    go('products');
  }

  /**
   * One file from helloid-portal `export`: every part goes through the importer its own
   * file would. Reconciliation first, so the vault joins that data point; the review of
   * unmapped items (if any) is where it ends, as after a plain reconciliation import.
   */
  async function importTenantExport(doc, fileName) {
    const p = doc.parts || {};
    const day = String(doc.exportedAt || '').slice(0, 10);
    const done = [];
    if (p.recon) { await importTextNow(p.recon, `ReconciliationReport_${day}.csv`); done.push(T('src.recon')); }
    if (p.vault) { await importVault(JSON.stringify(p.vault), `Vault_${day}.json`); done.push(T('src.vault')); }
    if (p.rules) { await importRules(p.rules, `rules_${day}.csv`); done.push(T('src.rules')); }
    /* The sidekick holds one field mapping: Active Directory's when there is one. */
    const maps = Object.entries(p.fieldMappings || {}).filter(([, m]) => m);
    const map = maps.find(([k]) => /active directory/i.test(k)) || maps[0];
    if (map) { await importFieldMapping(JSON.stringify(map[1]), `${map[0]}_${day}.json`); done.push(T('src.fieldmapping')); }
    if (p.granted) { await importActivity(p.granted, `granted_${day}.csv`); done.push(T('src.granted')); }
    if (p.history) { await importActivity(p.history, `history_${day}.csv`); done.push(T('src.history')); }
    if (p.targetSystems || p.sourceSystems) { importSystems(doc, fileName); done.push(T('nav.systems')); }
    if (p.enforcement) {
      const names = Object.fromEntries((p.targetSystems || []).map(t => [t.system.systemId, t.system.displayName]));
      const text = JSON.stringify(Object.assign({ exportedAt: doc.exportedAt || null, systems: names }, p.enforcement));
      state.enforcement = JSON.parse(text);
      state.importedAt.enforcement = Date.now(); state.fileNames.enforcement = fileName;
      HR.store.saveContext({ enforcement: text, importedAt: state.importedAt, fileNames: state.fileNames });
      done.push(T('nav.actions'));
    }
    if (!done.length) { U.toast(T('toast.tenantExportEmpty'), 6000); return; }
    U.toast(T('toast.tenantExportLoaded', { tenant: doc.tenant || fileName, parts: done.join(', ') }), 8000);
    if (state.review) go('classify', { filter: 'unclassified' }); else go('overview');
  }

  /* Source and target configuration for the systems view. Without the bulky parts the view
     does not read (entitlement lists, the connector README), so the stored copy stays small. */
  function importSystems(doc, fileName) {
    const cfg = c => {
      if (!c || !c.repositoryMetaData) return c;
      const r = Object.assign({}, c.repositoryMetaData); delete r.readmeHtml;
      return Object.assign({}, c, { repositoryMetaData: r });
    };
    const p = doc.parts;
    const text = JSON.stringify({
      tenant: doc.tenant || '', exportedAt: doc.exportedAt || null,
      targets: (p.targetSystems || []).map(t => ({ system: t.system, configuration: cfg(t.configuration),
        mappingFields: t.mappingExport && t.mappingExport.MappingFields ? t.mappingExport.MappingFields.length : null,
        entitlements: (t.entitlements || []).length, resources: t.resources || null, dependents: t.dependents || [], snapshot: t.snapshot || null })),
      sources: (p.sourceSystems || []).map(s => ({ system: s.system, configuration: cfg(s.configuration), import: s.import || null }))
    });
    state.tenantConfig = JSON.parse(text);
    state.raw.tenantConfig = text;
    state.importedAt.tenantConfig = Date.now();
    state.fileNames.tenantConfig = fileName;
    HR.store.saveContext({ tenantConfig: text, importedAt: state.importedAt, fileNames: state.fileNames });
  }

  /** The product catalogue: price, risk factor, time limit, return behaviour. */
  async function importProducts(text, fileName) {
    let parsed;
    try { parsed = HR.products.parseProducts(text, fileName); }
    catch (err) { U.toast(err.message, 7000); return; }

    state.products = parsed;
    state.raw.products = text;
    state.importedAt.products = Date.now();
    state.fileNames.products = fileName;
    HR.store.saveContext({ products: text, importedAt: state.importedAt, fileNames: state.fileNames });
    HR.usage.imported('products', parsed.meta.rowCount);
    rebuild();
    U.toast(T('toast.productsLoaded', {
      n: parsed.meta.rowCount, tasks: parsed.meta.withActions
    }), 5000);
    go('products');
  }

  function looksLikeRuleExport(text) {
    try {
      const firstLine = HR.parse.headerLine(text);
      const header = HR.parse.parseDelimited(firstLine + '\n', HR.parse.sniffDelim(text))[0] || [];
      return HR.rules.looksLikeRules(header);
    } catch (e) { return false; }
  }

  async function importJsonFile(text, fileName) {
    let peek = null;
    try { peek = JSON.parse(text); } catch (e) { /* handled below */ }
    if (peek && peek.kind === 'helloid-tenant-export') return importTenantExport(peek, fileName);
    if (peek && HR.config.looksLikeSettings(peek)) {
      try {
        const counts = HR.config.importJson(text);
        HR.app.applyChrome();
        rebuild();
        U.toast(T('toast.settingsImported', counts), 5000);
      } catch (err) { U.toast(err.message, 7000); }
      return;
    }
    if (peek && HR.config.looksLikeProductMap(peek)) {
      try {
        const res = HR.config.importMap(text, { merge: true });
        rebuild();
        U.toast(T('toast.productMapImported', res), 5000);
      } catch (err) { U.toast(err.message, 7000); }
      return;
    }
    if (peek && HR.config.looksLikeMatchBook(peek)) {
      try {
        const res = HR.config.importMatchBook(text, { merge: true });
        await withBusy(T('busy.recalc'), () => rebuild());
        U.toast(T('toast.matchBookImported', res), 5000);
      } catch (err) { U.toast(err.message, 7000); }
      return;
    }
    if (peek && HR.config.looksLikeNedapBook(peek)) {
      try {
        const res = HR.config.importNedapBook(text);
        /* Demo-loaded books are config, which "Leave demo" does not wipe —
           mark them so the demo exit can. */
        if (/^demo-/.test(fileName || '')) { HR.config.getNedapBook().demo = true; HR.config.save(); }
        await withBusy(T('busy.recalc'), () => rebuild());
        U.toast(T('toast.nedapBookImported', res), 5000);
        if (!/^demo-/.test(fileName || '')) go('nedap');
      } catch (err) { U.toast(err.message, 7000); }
      return;
    }
    if (peek && HR.directory.looksLikeDirectory(peek)) return importDirectory(text, fileName);
    if (peek && HR.audit.looksLikeAudit(peek)) return importAudit(text, fileName);
    if (peek && HR.salint.looksLikeConfig(peek)) return importSaConfig(peek, text, fileName);
    if (peek && HR.products.looksLikeServiceAutomation(peek)) return importServiceAutomation(peek, fileName);
    if (peek && HR.products.looksLikeProducts(peek)) return importProducts(text, fileName);
    if (peek && HR.fieldmap.looksLikeFieldMapping(peek)) return importFieldMapping(text, fileName);
    if (peek && HR.fieldmap.looksLikeSourceMapping(peek)) {
      U.toast(T('toast.sourceMapping'), 9000);
      return;
    }
    if (peek && (peek.kind === 'helloid-recon-snapshots' || Array.isArray(peek.snapshots))) {
      try {
        const n = await HR.store.importJSON(text);
        await refreshSnapshots();
        U.toast(T('toast.importedSnaps', { n: n }));
      } catch (err) { U.toast(T('toast.importFail', { msg: err.message }), 5000); }
      return;
    }
    return importVault(text, fileName);
  }

  /**
   * The Nedap matrix workbook (.xlsx). Parsed in the browser, stored as the
   * editable Nedap book in config; the workbench exports the connector CSVs
   * from it. Import replaces the whole book — the workbook is the customer's
   * source of truth at hand-over time.
   */
  async function importWorkbook(buf, fileName) {
    return withBusy(T('busy.import'), async () => {
      let parsed;
      try {
        const sheets = await HR.xlsx.read(buf);
        parsed = HR.nedapons.parseWorkbook(sheets);
      } catch (err) {
        U.toast(T('toast.workbookFail', { name: fileName, msg: err.message }), 9000);
        return;
      }
      if (HR.nedapons.isEmptyBook(parsed.book)) {
        const first = parsed.errors[0];
        U.toast(first ? T(first.key, first.args) : T('toast.workbookEmpty', { name: fileName }), 9000);
        return;
      }
      HR.config.setNedapBook(parsed.book);
      if (parsed.errors.length) U.toast(T(parsed.errors[0].key, parsed.errors[0].args), 7000);
      rebuild();
      const b = parsed.book;
      U.toast(T('toast.workbookLoaded', {
        m: b.teamMappings.length + b.locationMappings.length,
        e: b.employees.length, r: b.roles.length
      }), 7000);
      HR.usage.imported('nedap-workbook', b.teamMappings.length + b.locationMappings.length + b.employees.length);
      go('nedap');
    });
  }

  /**
   * A running connector's Mapping-Teams.csv / Mapping-Locations.csv: raw IDs in,
   * translated to names through the book's lookup lists (unknown IDs join the
   * lists as id-named entries). Replaces that area's mapping rows in the book.
   */
  async function importNedapMappingCsv(text) {
    const parsed = HR.nedapons.parseMappingCsv(text);
    if (!parsed.rows) {
      const e = parsed.errors[0];
      U.toast(T(e.key, e.args), 7000);
      return;
    }
    if (parsed.errors.length) U.toast(T(parsed.errors[0].key, parsed.errors[0].args), 6000);
    const book = HR.config.getNedapBook();
    book.started = true;
    const res = HR.nedapons.applyMappingImport(book, parsed);
    HR.config.setNedapBook(book);
    rebuild();
    U.toast(T('toast.nedapMappingImported', {
      area: T('no.area.' + res.area), rows: res.rows, added: res.added
    }), 7000);
    HR.usage.imported('nedap-mapping-csv', res.rows);
    go('nedap', { tab: res.area });
  }

  /**
   * The pre-HelloID baseline: users, groups and nested memberships from the AD/Entra
   * collector scripts. It substitutes for the reconciliation and the vault only while
   * the real export of that kind is absent — rebuild() owns that precedence.
   */
  async function importAudit(text, fileName) {
    let audit;
    try { audit = HR.audit.parse(text, fileName); }
    catch (err) { U.toast(err.message, 7000); return; }
    state.audit = audit;
    state.raw.audit = text;
    state.importedAt.audit = Date.now();
    state.fileNames.audit = fileName;
    HR.store.saveContext({ audit: text, importedAt: state.importedAt, fileNames: state.fileNames });
    U.toast(T('toast.auditLoaded', { n: U.fmtInt(audit.meta.rowCount), d: U.fmtInt(audit.exclusions.length + audit.thresholds.length + audit.rules.length) }), 7000);
    HR.usage.imported('audit', audit.meta.rowCount);
    await withBusy(T('busy.recalc'), () => rebuild());
    go('audit');
  }

  /**
   * The Service Automation configuration (helloid-sa-export.py): forms, data sources,
   * task scripts, variables and, when the collector had an audit-log key, their use.
   * It stands alone: no population needed, so it never triggers a model rebuild.
   */
  function parseSaConfig(peek, fileName) {
    return { cfg: peek, fileName: fileName, analysis: HR.salint.analyse(peek) };
  }

  async function importSaConfig(peek, text, fileName) {
    let sa;
    try { sa = parseSaConfig(peek, fileName); }
    catch (err) { U.toast(err.message, 7000); return; }
    state.saconfig = sa;
    state.raw.saconfig = text;
    state.importedAt.saconfig = Date.now();
    state.fileNames.saconfig = fileName;
    HR.store.saveContext({ saconfig: text, importedAt: state.importedAt, fileNames: state.fileNames });
    const a = sa.analysis;
    U.toast(T('toast.saconfigLoaded', { f: U.fmtInt(a.summary.delegated + a.summary.products),
      s: U.fmtInt(a.summary.scripts), n: U.fmtInt(a.findings.length) }), 7000);
    HR.usage.imported('sa-config', a.summary.scripts);
    render();
    go('scripts');
  }

  async function importDirectory(text, fileName) {
    let dir;
    try { dir = HR.directory.parse(text, fileName); }
    catch (err) { U.toast(err.message, 7000); return; }
    if (dir.warnings.length) U.toast(dir.warnings[0], 5000);

    state.directory = dir;
    state.raw.directory = text;
    state.importedAt.directory = Date.now();
    state.fileNames.directory = fileName;
    HR.store.saveContext({ directory: text, importedAt: state.importedAt, fileNames: state.fileNames });

    U.toast(T('toast.directoryLoaded', {
      u: U.fmtInt(dir.meta.userCount), g: U.fmtInt(dir.meta.groupCount) }), 7000);
    HR.usage.imported('directory', dir.meta.rowCount);
    rebuild();
    /* A collection brings a fresh population: examine the classifications and
       lead with whatever is unmapped, same as a reconciliation import. */
    if (state.model) {
      const ex = HR.wizard.examine(state.model);
      const open = ex.unmapped.permissions + ex.unmapped.families + ex.unmapped.cohorts;
      if (open && !HR.config.get().skipReview) {
        state.review = ex;
        go('classify', { filter: 'unclassified' });
        return;
      }
      if (open) U.toast(HR.i18n.t('wz.skippedToast', { n: U.fmtInt(open) }), 6000);
    }
    go('overview');
  }

  /**
   * A target connector's field mapping (the v1 MappingFields JSON, whether a
   * connector repo's fieldMapping.json or a HelloID UI export). Companion
   * source: it attaches to whatever population is loaded, and unlocks the
   * update simulation once a collected directory is present.
   */
  async function importFieldMapping(text, fileName) {
    let mapping;
    try { mapping = HR.fieldmap.parse(text, fileName); }
    catch (err) {
      U.toast(err.message === 'SOURCE_MAPPING' ? T('toast.sourceMapping') : err.message, 8000);
      return;
    }
    if (mapping.warnings.length) U.toast(mapping.warnings[0], 5000);

    state.fieldMapping = mapping;
    state.raw.fieldMapping = text;
    state.importedAt.fieldMapping = Date.now();
    state.fileNames.fieldMapping = fileName;
    HR.store.saveContext({ fieldMapping: text, importedAt: state.importedAt, fileNames: state.fileNames });
    HR.usage.imported('field-mapping', mapping.counts.fields);
    U.toast(T('toast.fieldMappingLoaded', {
      n: mapping.counts.fields, c: mapping.counts.complex, u: mapping.counts.updateScoped
    }), 7000);
    render();
    go('fieldmap');
  }

  /** The vault attaches to whatever else is loaded; it is what makes conditions evaluable. */
  async function importVault(text, fileName) {
    let vault;
    try { vault = HR.vault.parse(text, fileName); }
    catch (err) { U.toast(err.message, 7000); return; }
    if (vault.warnings.length) U.toast(vault.warnings[0], 5000);

    state.vault = vault;
    state.raw.vault = text;
    state.importedAt.vault = Date.now();
    state.fileNames.vault = fileName;
    HR.store.saveContext({ vault: text, importedAt: state.importedAt, fileNames: state.fileNames });
    HR.usage.imported('vault', vault.persons.length);
    rebuild();
    await keepVaultWithDataPoint(text, fileName);
    U.toast(T('toast.vaultLoaded', {
      n: vault.persons.length, c: vault.meta.contractCount
    }), 5000);
    go(state.ruleSet ? 'rules' : 'people');
  }

  /**
   * A vault belongs to a data point. Loaded after its reconciliation, it joins the
   * current one; loaded on its own, it becomes a vault-only data point so a Consult
   * session — no reconciliation ever — still gets a history and a person diff.
   */
  async function keepVaultWithDataPoint(text, fileName) {
    const cur = state.currentSnapshotId ? await HR.store.get(state.currentSnapshotId) : null;
    if (cur) {
      cur.vault = text; cur.vaultFileName = fileName;
      cur.vaultFingerprint = U.hash(text.length + '|' + text);
      if (!cur.records.length) { cur.summary = state.model ? state.model.summary : cur.summary; }
      await HR.store.put(cur);
    } else if (state.model) {
      const parsed = { records: [], meta: { fileName, fingerprint: 'vault:' + U.hash(text.length + '|' + text) } };
      const dup = state.snapshots.find(s => s.fingerprint === parsed.meta.fingerprint);
      if (dup) { state.currentSnapshotId = dup.id; }
      else {
        const snap = HR.store.makeSnapshot(parsed, state.model, { kind: 'vault', vault: text, vaultFileName: fileName });
        await HR.store.put(snap);
        state.currentSnapshotId = snap.id;
      }
    }
    await refreshSnapshots();
    const prev = previousDataPoint(state.currentSnapshotId);
    if (prev) await setBaseline(prev.id, true); else await recomputeDiff();
    if (prev && tenantForeign()) U.toast(T('toast.tenantWarn', { prev: prev.name }), 8000);
    updateTopbar();
  }

  /** The reader has seen what the vocabulary upgrade moved: stop comparing. */
  function vocabAck(quiet) {
    const cfg = HR.config.get();
    if (cfg.vocabPrev) { delete cfg.vocabPrev; HR.config.save(cfg); }
    if (state.model) state.model.vocabChanges = null;
    if (!quiet) render();
  }

  const tenantForeign = () => !!(state.tenant && state.tenant.level === 'foreign' && !state.tenant.dismissed);

  /** The three ways out of two tenants in one workspace. */
  async function tenantKeep() {
    const ctx = await HR.store.loadContext();
    const ok = (ctx && ctx.tenantOk || []).concat([state.tenant.pairId]);
    await HR.store.saveContext({ tenantOk: ok });
    state.tenant.dismissed = true;
    render();
  }
  async function tenantDelete() { return deleteDataPoint(state.currentSnapshotId); }

  /**
   * Delete a data point and leave nothing pointing at it. The loaded point gives way to
   * the one dated before it (else the newest left, else nothing); a deleted baseline gives
   * way to the point before the loaded one; any other point only changes the history the
   * diff and the findings' first-seen dates are read from.
   */
  async function deleteDataPoint(id) {
    const snap = state.snapshots.find(s => s.id === id);
    if (!snap || !confirm(T('sn.deleteConfirm', { name: snap.name }))) return;
    const wasLoaded = id === state.currentSnapshotId, wasBaseline = id === state.baselineId;
    const before = previousDataPoint(id);
    await HR.store.remove(id);
    state.snapshots = await HR.store.list();
    if (wasBaseline) { state.baselineId = null; state.baselineModel = null; state.baselineSnapshot = null; state.diff = null; }
    if (wasLoaded) {
      const byDate = (a, b) => (b.dataDate - a.dataDate) || (b.importedAt - a.importedAt);
      const next = before || state.snapshots.slice().sort(byDate)[0];
      if (next) await loadSnapshot(next.id);
      else {
        /* Nothing left: back to an empty workspace, but a later import may auto-load again. */
        state.parsed = null; state.currentSnapshotId = null; state.tenant = null;
        await setBaseline(null);
        await withBusy(T('busy.recalc'), () => rebuild());
      }
    } else if (wasBaseline) {
      const prev = previousDataPoint(state.currentSnapshotId);
      await setBaseline(prev ? prev.id : null, true);
    } else {
      await recomputeDiff();
    }
    updateTopbar();
    U.toast(T('sn.deleted', { name: snap.name }), 4000);
    render();
  }
  async function tenantMove() {
    const cur = state.snapshots.find(s => s.id === state.currentSnapshotId);
    if (!cur) return;
    const name = prompt(T('tn.movePrompt'), cur.name.replace(/\.[a-z]+$/i, ''));
    if (!name || !name.trim()) return;
    await withBusy(T('tn.moving'), async () => {
      const full = await HR.store.get(cur.id);
      const id = HR.workspace.create(name.trim());
      await HR.store.copyTo(HR.workspace.dbName('helloid-recon', id), full);
      await HR.store.remove(cur.id);
      HR.workspace.switchTo(id);
    });
  }

  /** The data point dated just before this one; import order breaks the tie. */
  function previousDataPoint(id) {
    const cur = state.snapshots.find(s => s.id === id);
    if (!cur) return null;
    const byDate = (a, b) => (a.dataDate - b.dataDate) || (a.importedAt - b.importedAt);
    const before = state.snapshots.filter(s => s.id !== id && byDate(s, cur) < 0).sort(byDate);
    return before.length ? before[before.length - 1] : null;
  }

  /** Business rules attach to whatever reconciliation export is loaded. */
  async function importRules(text, fileName) {
    let ruleSet;
    try { ruleSet = HR.rules.parse(text, fileName); }
    catch (err) { U.toast(err.message, 7000); return; }
    if (ruleSet.warnings.length) U.toast(ruleSet.warnings[0], 5000);

    state.ruleSet = ruleSet;
    state.raw.rules = text;
    state.importedAt.rules = Date.now();
    state.fileNames.rules = fileName;
    HR.store.saveContext({ rules: text, importedAt: state.importedAt, fileNames: state.fileNames });
    HR.usage.imported('rules', ruleSet.rules.length);
    rebuild();
    U.toast(T('toast.rulesLoaded', { n: ruleSet.rules.length }));
    go('rules');
  }

  function readFile(file, then) {
    const reader = new FileReader();
    /* Decode from bytes rather than trusting readAsText: a UTF-16 export would
       otherwise parse into mangled names instead of failing. */
    reader.onload = () => {
      /* Binary zip = the Nedap matrix workbook (.xlsx) — the one import that is
         not text. Route it before decoding mangles it. */
      if (HR.xlsx.isZip(reader.result)) { importWorkbook(reader.result, file.name); return; }
      const d = HR.parse.decode(reader.result); then(d.text, d.encoding);
    };
    reader.onerror = () => U.toast(T('toast.readFail'));
    reader.readAsArrayBuffer(file);
  }

  function handleFile(file) {
    if (!file) return;
    if (HR.dashboard && HR.dashboard.readOnly()) { U.toast(T('db.noImport'), 5000); return; }
    readFile(file, (text, encoding) => {
      if (encoding !== 'utf-8' && encoding !== 'utf-8 (BOM)') {
        U.toast(T('toast.encoding', { encoding: encoding }), 4000);
      }
      importText(text, file.name).catch(importFailed);
    });
  }

  /* No export ships with the repo, so try the usual names: whatever the user dropped
     in the folder first, then the file make-sample.py writes. */
  const SAMPLE_FILES = ['ReconciliationReport.csv', 'sample-recon.csv'];

  /* The button only makes sense where an export actually sits next to index.html —
     the local server workflow. The hosted copy serves no CSV at all (and denies the
     extension), so offering it there is a button that can only fail. */
  let sampleFile = undefined;
  let demoManifest = null;
  async function findSample() {
    if (sampleFile !== undefined) return sampleFile;
    sampleFile = null;
    if (location.protocol === 'file:') return sampleFile;
    for (const name of SAMPLE_FILES) {
      try {
        const res = await fetch(name, { method: 'HEAD' });
        if (res.ok && !/html/i.test(res.headers.get('content-type') || '')) { sampleFile = name; break; }
      } catch (e) { /* not served */ }
    }
    return sampleFile;
  }

  async function loadSample() {
    for (const name of SAMPLE_FILES) {
      try {
        const res = await fetch(name);
        if (!res.ok) continue;
        const text = HR.parse.decode(await res.arrayBuffer()).text;
        if (/^\s*</.test(text)) continue;          // a 404 page, not a CSV
        importText(text, name).catch(importFailed);
        return;
      } catch (e) { /* not served, or file:// — try the next name */ }
    }
    U.toast(T('toast.sampleFail'), 8000);
  }

  /* ------------------------------------------------------------- snapshots */
  async function refreshSnapshots() {
    state.snapshots = await HR.store.list();
    if (state.view === 'snapshots') render();
  }

  async function setBaseline(id, quiet) {
    if (!id) {
      state.baselineId = null; state.baselineModel = null; state.baselineSnapshot = null; state.diff = null;
    } else {
      await withBusy(T('busy.baseline'), async () => {
        const snap = await HR.store.get(id);
        if (!snap) { U.toast(T('toast.snapNotFound')); return; }
        state.baselineId = id;
        state.baselineSnapshot = snap;
        state.baselineModel = HR.model.build(snap.records, buildOpts(snapshotVault(snap), snap.dataDate || snap.importedAt));
        await recomputeDiff();
        if (!quiet) U.toast(T('toast.baselineSet', { name: snap.name }));
      });
    }
    updateTopbar();
    render();
  }

  async function recomputeDiff() {
    state.diff = (state.model && state.baselineModel) ? HR.diff.compare(state.model, state.baselineModel) : null;
    /* Does the compared data point even describe the same tenant? A workspace is one
       tenant, so two customers' exports in one workspace read as one series — and every
       trend, diff and movement between them is fiction. Judged every time, so an old
       mistake surfaces too; a pair the user kept on purpose stays quiet. */
    state.tenant = (state.model && state.baselineModel && HR.fit) ? HR.fit.tenant(state.model, state.baselineModel) : null;
    if (state.tenant) {
      const ctx = await HR.store.loadContext();
      state.tenant.pairId = state.currentSnapshotId + '|' + state.baselineId;
      state.tenant.dismissed = !!(ctx && (ctx.tenantOk || []).includes(state.tenant.pairId));
    }
    /* When each finding was first and last seen, read off the snapshots that carried it. */
    /* By the date the data is about, and only up to the loaded data point: a finding is
       not "open since" a month the reader is looking back from. */
    const seen = {};
    const curSnap = (state.snapshots || []).find(sn => sn.id === state.currentSnapshotId);
    const upTo = curSnap ? (curSnap.dataDate || curSnap.importedAt) : Infinity;
    (state.snapshots || []).filter(sn => (sn.dataDate || sn.importedAt) <= upTo).forEach(sn => (sn.summary && sn.summary.findingIds || []).forEach(id => {
      const at = sn.dataDate || sn.importedAt;
      if (!seen[id]) seen[id] = { first: at, last: at };
      else { seen[id].first = Math.min(seen[id].first, at); seen[id].last = Math.max(seen[id].last, at); }
    }));
    state.findingsSeen = seen;
    /* Whether the loaded sources describe one tenant. Said once, when a new import
       breaks the fit; the Sources page keeps the full picture. */
    const before = state.fit ? state.fit.worst : null;
    try { state.fit = state.model && HR.fit ? HR.fit.check(state, state.model) : null; }
    catch (e) { console.error(e); state.fit = null; }
    if (state.fit && state.fit.worst === 'mismatch' && before !== 'mismatch') {
      const p = state.fit.mismatches[0];
      /* After the import's own toast, not under it. */
      setTimeout(() => U.toast(T('fit.toast', { pair: T('fit.name.' + p.a) + ' \u2194 ' + T('fit.name.' + p.b) }), 9000), 2500);
    }
  }

  async function loadSnapshot(id) {
    return withBusy(T('busy.snapshot'), () => loadSnapshotNow(id));
  }

  async function loadSnapshotNow(id) {
    const snap = await HR.store.get(id);
    if (!snap) { U.toast(T('toast.snapNotFound')); return; }
    state.currentSnapshotId = id;
    state.noAutoRecon = false;
    HR.store.saveContext({ noAutoRecon: false });
    /* The data point's own vault comes back with it; without one the loaded vault stays. */
    if (snap.vault) {
      try {
        state.vault = HR.vault.parse(snap.vault, snap.vaultFileName || 'vault.json');
        state.raw.vault = snap.vault;
        state.fileNames.vault = snap.vaultFileName || state.fileNames.vault;
        HR.store.saveContext({ vault: snap.vault, fileNames: state.fileNames });
      } catch (e) { console.error(e); }
    }
    state.parsed = snap.records.length
      ? { records: snap.records, meta: { fileName: snap.fileName, fingerprint: snap.fingerprint } }
      : null;
    state.model = HR.model.build(effRecords(), buildOpts());
    /* Compared with the data point before it, unless the user pinned another one. */
    if (state.baselineId === id || !state.baselineId) {
      const prev = previousDataPoint(id);
      await setBaseline(prev ? prev.id : null, true);
    }
    await recomputeDiff();
    updateTopbar();
    U.toast(T(snap.vault ? 'toast.snapLoaded' : 'toast.snapLoadedNoVault', { name: snap.name }), snap.vault ? 3000 : 6000);
    render();
  }

  /**
   * The dashboard's data, fetched from where the deployment says it is published. A
   * bundle newer than the one this browser holds replaces every data point and the
   * companions; the same one is left alone. Resolves to whether anything changed.
   */
  async function syncDashboardData(force) {
    if (!HR.dashboard || !HR.dashboard.active()) return false;
    const src = HR.dashboard.source();
    state.dashboardError = null;
    if (!src) return false;
    /* The bundle lives in this tab's memory only (store.js), so the stamp does too. */
    const stored = state.dashboardLoaded || 0;
    try {
      const res = await fetch(src, { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      if (!data || !Array.isArray(data.snapshots)) throw new Error(T('db.badBundle'));
      const stamp = Number(data.exportedAt || 0);
      if (!force && stored && stamp <= stored) return false;
      await withBusy(T('db.loading'), async () => {
        await HR.store.clear();
        await HR.store.clearContext();
        await HR.store.importJSON(data);
      });
      state.dashboardLoaded = stamp;
      U.toast(T('db.loaded', { date: U.fmtDate(stamp) }), 6000);
      return true;
    } catch (e) {
      state.dashboardError = e.message || String(e);
      return false;
    }
  }

  /**
   * Every data point's summary, recomputed under today's settings, thresholds and
   * companions. A stored summary is frozen at import time: change a limit and the
   * trend compares numbers that were scored differently. This makes the line honest
   * again, and gives older data points the per-KPI history they never stored.
   */
  async function rescoreDataPoints() {
    const ids = state.snapshots.map(s => s.id);
    let done = 0;
    await withBusy(T('busy.rescore', { n: ids.length }), async () => {
      for (const id of ids) {
        const snap = await HR.store.get(id);
        if (!snap) continue;
        try {
          const m = HR.model.build(snap.records, buildOpts(snapshotVault(snap), snap.dataDate || snap.importedAt));
          /* Controls measured from companions (audit log, directory, rules, decisions,
             history) are measured against today's companion files on a rebuild; a data
             point keeps the values it had for those, and its score is recomputed from the
             mix, so recalculating does not rewrite history. */
          const old = snap.summary && snap.summary.controls;
          if (old && m.summary.controls && snap.id !== state.currentSnapshotId) {
            const companion = ['audit', 'directory', 'rules', 'decisions', 'history', 'lastlogon', 'evaluation'];
            HR.policy.CATALOG.forEach(def => {
              if (old[def.id] && (def.needs || []).some(n => companion.includes(n))) m.summary.controls[def.id] = old[def.id];
            });
            const sc = HR.policy.scoreFromControls(m.summary.controls);
            Object.assign(m.summary, { policyScore: sc.score, policyPassed: sc.passed, policyEvaluated: sc.evaluated, policyCritical: sc.critical, policyAccepted: sc.accepted });
            HR.model.governance(m.summary);
          }
          snap.summary = m.summary;
          snap.rescoredAt = Date.now();
          await HR.store.put(snap);
          done++;
        } catch (e) { console.error(e); }
        /* Let the veil repaint between builds; a 6000-account model takes a second. */
        await new Promise(r => setTimeout(r, 0));
      }
      await refreshSnapshots();
      if (state.baselineSnapshot) state.baselineSnapshot = await HR.store.get(state.baselineSnapshot.id) || state.baselineSnapshot;
      await recomputeDiff();
    });
    U.toast(T('toast.rescored', { n: done }), 5000);
    render();
    return done;
  }

  /** A snapshot's vault, parsed, for building it as it was; null falls back to the loaded one. */
  function snapshotVault(snap) {
    if (!snap || !snap.vault) return null;
    try { return HR.vault.parse(snap.vault, snap.vaultFileName || 'vault.json'); } catch (e) { return null; }
  }

  /** Re-run the whole pipeline after a settings change. */
  /**
   * Loading several exports at once rebuilt the whole model after each one.
   *
   * Every import is a companion to the same reconciliation, so the first seven builds are
   * thrown away by the eighth — on the demo set that was eight full builds, five seconds,
   * for one useful result. Inside a batch the rebuild is remembered and run once at the
   * end; outside one nothing changes.
   */
  let batching = 0;
  let rebuildPending = false;

  async function batch(fn) {
    batching++;
    try { return await fn(); }
    finally {
      batching--;
      if (!batching && rebuildPending) { rebuildPending = false; rebuild(); }
    }
  }

  /* A directory import substitutes for the exports it can imitate — its synthesized
     records when no reconciliation is loaded, its pseudo-vault when no real vault is —
     and steps aside the moment the real thing arrives. */
  function effVault() {
    return state.vault || (state.directory ? state.directory.vault : null);
  }
  function effRecords() {
    if (state.parsed) return state.parsed.records;
    if (state.directory) return state.directory.records;
    return [];
  }
  /** The data date of the loaded data point: the "now" a model measures ages against. */
  const curAsOf = () => { const c = (state.snapshots || []).find(s => s.id === state.currentSnapshotId); return c ? (c.dataDate || c.importedAt) : null; };
  function buildOpts(vaultOverride, asOf) {
    /* The audit log's provisioning actions stand in for the historic-actions export;
       the export wins when both are loaded — it carries the origins, the audit log does not. */
    return { ruleSet: state.ruleSet, vault: vaultOverride || effVault(),
      /* Another data point built on today's vault must not re-date that vault's contracts. */
      vaultBorrowed: !vaultOverride && !!asOf && asOf !== curAsOf(),
      granted: state.granted, history: state.history || (state.audit ? HR.audit.asHistory(state.audit) : null),
      audit: state.audit,
      products: state.products, assignments: state.assignments,
      directory: state.directory, asOf: asOf || curAsOf() };
  }

  function rebuild() {
    if (batching) { rebuildPending = true; return; }
    const opts = buildOpts();
    /* Any export is enough to build on: a vault alone already answers people and
       organisation questions. The reconciliation deepens the model, it does not gate it. */
    const anySource = state.parsed || state.vault || state.directory || state.ruleSet ||
      state.granted || state.history || state.products || state.assignments || state.audit;
    state.model = anySource ? HR.model.build(effRecords(), opts) : null;
    if (state.baselineSnapshot) state.baselineModel = HR.model.build(state.baselineSnapshot.records, buildOpts(snapshotVault(state.baselineSnapshot), state.baselineSnapshot.dataDate || state.baselineSnapshot.importedAt));
    recomputeDiff().catch(e => console.error(e));
    syncCurrentSummary().catch(e => console.error(e));
    updateTopbar();
    render();
  }

  /* The loaded data point's summary follows its model: a companion arriving after the
     reconciliation must not leave archived findings and trends depending on import order. */
  async function syncCurrentSummary() {
    if (!state.model || !state.currentSnapshotId) return;
    const cur = await HR.store.get(state.currentSnapshotId);
    if (!cur || JSON.stringify(cur.summary) === JSON.stringify(state.model.summary)) return;
    cur.summary = state.model.summary;
    await HR.store.put(cur);
    await refreshSnapshots();
  }

  function updateTopbar() {
    const sub = document.getElementById('topbar-sub');
    if (!state.model) { sub.textContent = T('app.noData'); return; }
    const s = state.model.summary;

    /* Naming the reconciliation file here was right when it was the only input. With a
       vault, rules and activity loaded it understated what the numbers rest on, so the
       bar now counts the sources and names them on hover. */
    const sources = [];
    const cur = state.snapshots.find(x => x.id === state.currentSnapshotId);
    if (state.parsed || cur) {
      sources.push(T('src.recon') + ': ' + ((cur && cur.name) || (state.parsed && state.parsed.meta.fileName) || '—'));
    }
    if (state.ruleSet) sources.push(T('src.rules') + ': ' + state.ruleSet.rules.length);
    if (state.vault) sources.push(T('src.vault') + ': ' + state.vault.persons.length);
    if (state.directory) sources.push(T('src.directory') + ': ' + U.fmtInt(state.directory.meta.userCount));
    if (state.granted) sources.push(T('src.granted') + ': ' + state.granted.meta.rowCount);
    if (state.history) sources.push(T('src.history') + ': ' + U.fmtInt(state.history.meta.rowCount));
    if (state.products) sources.push(T('src.products') + ': ' + U.fmtInt(state.products.meta.rowCount));
    if (state.assignments) sources.push(T('src.assignments') + ': ' + U.fmtInt(state.assignments.meta.rowCount));

    const parts = [T('app.sources', { n: sources.length })];
    if (state.model.hasRecon) parts.push(U.fmtInt(s.accounts) + ' ' + T('app.accounts'));
    if (state.vault) parts.push(U.fmtInt(state.vault.persons.length) + ' ' + T('app.persons'));
    if (state.model.hasRecon && !(HR.dashboard && HR.dashboard.hides('risk'))) parts.push(T('gs.short') + ' ' + s.governanceScore + ' \u00b7 ' + T('app.riskShort') + ' ' + s.riskScore);
    /* Which moment this is, and against which: the two dates a monthly reader needs. */
    const day = t => U.fmtDate(t).split(',')[0];
    if (cur && state.snapshots.length > 1) parts.push(day(cur.dataDate));
    if (state.baselineSnapshot) parts.push(T('app.vs') + ' ' + state.baselineSnapshot.name + ' \u00b7 ' + day(state.baselineSnapshot.dataDate || state.baselineSnapshot.importedAt));

    sub.textContent = parts.join(' · ');
    sub.title = sources.join('\n');
  }

  /* ------------------------------------------------------------------ wire */
  /** Fill the static chrome (nav, buttons, labels) from the dictionary. */
  function applyChrome() {
    document.documentElement.lang = HR.i18n.lang;
    const edId = HR.edition && HR.edition.chosen() ? HR.edition.get() : null;
    const edName = edId ? T('ed.' + edId + '.name') : '';
    document.title = (HR.brand.state.productName || T('app.title')) + (edName ? ' \u00b7 ' + edName : '');
    /* Two lines in the rail head: the product, and under it the edition (or dashboard) —
       one line overflowed the rail with names like "Health Check". */
    const titleEl = document.getElementById('topbar-title');
    titleEl.textContent = '';
    const product = HR.brand.state.productName || T('app.title');
    titleEl.append(el('span', { class: 'brand-name', text: product, title: product }));
    const dash = HR.dashboard && HR.dashboard.active();
    if (dash) {
      titleEl.append(el('span', { class: 'topbar-edition', text: HR.dashboard.name(), title: T('db.title') }));
      document.title = product + ' \u00b7 ' + HR.dashboard.name();
    } else if (edName) {
      /* The edition word is the way back to the chooser. */
      titleEl.append(el('span', { class: 'topbar-edition', text: edName, title: T('ed.switch'), onclick: () => go('choose') }));
    } else if (HR.edition && !HR.edition.chosen()) {
      /* Data from before editions existed: nothing is hidden until a choice is made. */
      titleEl.append(el('span', { class: 'topbar-edition', text: T('ed.pick'), title: T('ed.switch'), onclick: () => go('choose') }));
    }
    /* The version rides on the title, rebuilt here because the line above
       wipes it on every chrome refresh. Clicking it opens the changelog. */
    const ver = document.createElement('span');
    ver.id = 'topbar-ver';
    ver.textContent = 'v' + HR.changelog.VERSION;
    ver.title = T('app.versionTitle');
    ver.onclick = () => HR.viewkit.drawerChangelog();
    titleEl.append(' ', ver);
    renderFoot();
    document.getElementById('btn-import-label').textContent = T('app.import');
    renderWorkspacePicker();
    /* A dashboard has nothing to import and no workspace to pick: the only action is
       fetching the published data again. */
    if (dash) {
      document.getElementById('btn-import').hidden = true;
      const ws = document.getElementById('workspace-select'); if (ws) ws.hidden = true;
      let btn = document.getElementById('btn-dash-reload');
      if (!btn) {
        btn = el('button', { class: 'btn primary', id: 'btn-dash-reload' });
        document.getElementById('btn-import').insertAdjacentElement('afterend', btn);
      }
      btn.textContent = T('db.reload');
      btn.title = T('db.reloadTip');
      btn.onclick = () => syncDashboardData(true).then(changed => { if (changed) location.reload(); else U.toast(T('db.upToDate'), 4000); });
    }
    const theme = document.getElementById('btn-theme');
    theme.title = T('app.theme'); theme.setAttribute('aria-label', T('app.theme'));
    const repo = document.getElementById('link-repo');
    document.getElementById('link-repo-label').textContent = T('app.repo');
    repo.title = T('app.repoTitle');
    repo.setAttribute('aria-label', T('app.repo'));
    document.getElementById('skip-link').textContent = T('app.skip');
    document.getElementById('btn-menu').setAttribute('aria-label', T('app.menu'));
    document.getElementById('drawer-close').setAttribute('aria-label', T('c.close'));
    const ls = document.getElementById('lang-select');
    ls.title = T('app.language'); ls.setAttribute('aria-label', T('app.language'));
    ls.value = HR.i18n.lang;
    document.getElementById('drop-veil-text').textContent = T('app.drop');
    if (HR.nav) HR.nav.render();
    const host = document.getElementById('demo-host');
    host.innerHTML = '';
    const b = HR.demo.banner();
    if (b) host.appendChild(b);
    measureChrome();
    updateTopbar();
  }

  function init() {
    HR.config.get();

    const langSel = document.getElementById('lang-select');
    HR.i18n.langs.forEach(l => langSel.appendChild(el('option', {
      value: l.id, text: l.label, selected: l.id === HR.i18n.lang
    })));
    langSel.addEventListener('change', e => HR.i18n.setLang(e.target.value));
    HR.i18n.onChange(() => { applyChrome(); rebuild(); refreshSnapshots(); });

    // Detection is async: repaint once the shipped logo turns up, or the first
    // render would keep the placeholder until the next navigation.
    HR.usage.start();
    HR.brand.detectAuto().then(found => { HR.brand.apply(); if (found) render(); });
    /* Repaint once we know whether a sample is reachable, the same way the logo does. */
    findSample().then(name => { if (name && (state.view === 'sources' || !state.model)) render(); });
    HR.demo.available().then(m => { demoManifest = m; if (m && (state.view === 'sources' || !state.model)) render(); });
    HR.brand.apply();
    applyChrome();

    /* One picker for six kinds of export could not say which file it wanted. The button
       now opens the Imports view, where each source has its own slot; dropping a file
       anywhere on the page still routes it on content. */
    document.getElementById('btn-import').addEventListener('click', () => go('sources'));
    document.getElementById('drawer-close').addEventListener('click', HR.views.closeDrawer);
    document.getElementById('drawer-scrim').addEventListener('click', HR.views.closeDrawer);
    document.addEventListener('keydown', e => { if (e.key === 'Escape') HR.views.closeDrawer(); });

    document.getElementById('btn-theme').addEventListener('click', () => {
      // No attribute yet means the OS theme is showing.
      const cur = document.documentElement.getAttribute('data-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
      const next = cur === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      if (!HR.storageMode || HR.storageMode.enabled()) {
        try { localStorage.setItem('hr.theme', next); } catch (e) { /* ignore */ }
      }
    });
    try {
      const t = localStorage.getItem('hr.theme');
      if (t) document.documentElement.setAttribute('data-theme', t);
      else if (HR.brand.state.defaultTheme) {
        /* The brand's default; a visitor's own toggle, once made, wins. */
        document.documentElement.setAttribute('data-theme', HR.brand.state.defaultTheme);
      }
    } catch (e) { /* ignore */ }

    HR.nav.init();
    measureChrome();
    window.addEventListener('resize', measureChrome);

    /* drag & drop anywhere */
    const veil = document.getElementById('drop-veil');
    let dragDepth = 0;
    window.addEventListener('dragenter', e => { e.preventDefault(); if (++dragDepth === 1) veil.hidden = false; });
    window.addEventListener('dragover', e => e.preventDefault());
    window.addEventListener('dragleave', () => { if (--dragDepth <= 0) { dragDepth = 0; veil.hidden = true; } });
    window.addEventListener('drop', e => {
      e.preventDefault(); dragDepth = 0; veil.hidden = true;
      const f = e.dataTransfer.files && e.dataTransfer.files[0];
      if (f) handleFile(f);
    });

    window.addEventListener('hashchange', () => {
      const h = parseHash();
      if (h.view && HR.views[h.view] && (h.view !== state.view || (h.params.id || null) !== (state.params.id || null))) {
        state.view = h.view; state.params = h.params; render();
      }
    });

    /* A reload used to lose the vault and the rules, which quietly downgraded views that
       depend on them — the People overview being the visible one. */
    const dashboardData = HR.dashboard ? HR.dashboard.ready.then(() => { applyChrome(); return syncDashboardData(false); }).catch(e => { console.error(e); }) : Promise.resolve();
    const restoreContext = dashboardData.then(() => HR.store.loadContext()).then(ctx => withBusy(T('busy.restore'), () => {
      if (!ctx) return;
      state.raw = { rules: ctx.rules, vault: ctx.vault, granted: ctx.granted, history: ctx.history,
        products: ctx.products, assignments: ctx.assignments, directory: ctx.directory,
        fieldMapping: ctx.fieldMapping, saconfig: ctx.saconfig };
      /* Context saved before import times were tracked still has one useful timestamp:
         when it was written. Better than showing nothing for every restored file. */
      state.importedAt = ctx.importedAt || {};
      state.fileNames = ctx.fileNames || {};
      state.demo = ctx.demo || null;
      state.noAutoRecon = !!ctx.noAutoRecon;
      const named = (k, fallback) => state.fileNames[k] || fallback;
      ['rules', 'vault', 'granted', 'history', 'products', 'assignments', 'directory', 'audit', 'saconfig'].forEach(k => {
        if (ctx[k] && !state.importedAt[k]) state.importedAt[k] = ctx.savedAt || null;
      });
      try { if (ctx.directory) state.directory = HR.directory.parse(ctx.directory, named('directory', 'directory.json')); } catch (e) { /* stale */ }
      try { if (ctx.audit) state.audit = HR.audit.parse(ctx.audit, named('audit', 'helloid-audit.json')); } catch (e) { /* stale */ }
      try { if (ctx.saconfig) state.saconfig = parseSaConfig(JSON.parse(ctx.saconfig), named('saconfig', 'helloid-sa-config.json')); } catch (e) { /* stale */ }
      try { if (ctx.fieldMapping) state.fieldMapping = HR.fieldmap.parse(ctx.fieldMapping, named('fieldMapping', 'fieldMapping.json')); } catch (e) { /* stale */ }
      try { if (ctx.enforcement) state.enforcement = JSON.parse(ctx.enforcement); } catch (e) { /* stale */ }
      try { if (ctx.tenantConfig) { state.tenantConfig = JSON.parse(ctx.tenantConfig); state.raw.tenantConfig = ctx.tenantConfig; } } catch (e) { /* stale */ }
      try { if (ctx.rules) state.ruleSet = HR.rules.parse(ctx.rules, named('rules', 'rules.csv')); } catch (e) { /* stale */ }
      try { if (ctx.vault) state.vault = HR.vault.parse(ctx.vault, named('vault', 'vault.json')); } catch (e) { /* stale */ }
      try { if (ctx.granted) state.granted = HR.activity.parse(ctx.granted, named('granted', 'entitlements.csv')); } catch (e) { /* stale */ }
      try { if (ctx.history) state.history = HR.activity.parse(ctx.history, named('history', 'historicactions.csv')); } catch (e) { /* stale */ }
      try { if (ctx.products) state.products = HR.products.parseProducts(ctx.products, named('products', 'products.json')); } catch (e) { /* stale */ }
      try { if (ctx.assignments) state.assignments = HR.products.parseAssignments(ctx.assignments, named('assignments', 'product-assignments.csv')); } catch (e) { /* stale */ }
    }));

    restoreContext.then(() => refreshSnapshots()).then(async () => {
      /* Switched into the demo workspace to load the demo: finish that now. */
      if (HR.workspace && HR.workspace.takePendingDemo()) { await HR.demo.load(); return; }
      const h = parseHash();
      if (h.view && HR.views[h.view]) { state.view = h.view; state.params = h.params; }
      else if (HR.dashboard && HR.dashboard.active()) state.view = HR.dashboard.landing();
      else if (HR.edition && HR.edition.chosen()) state.view = HR.edition.landing();
      if (state.snapshots.length && !state.noAutoRecon) {
        const byDate = (a, b) => (b.dataDate - a.dataDate) || (b.importedAt - a.importedAt);
        const newest = state.snapshots.slice().sort(byDate)[0];
        await loadSnapshot(newest.id);
        const prev = previousDataPoint(newest.id);
        if (prev) await setBaseline(prev.id, true);
      } else {
        /* A vault-only start builds the model here, with nothing else to hide it. */
        await withBusy(T('busy.restore'), () => rebuild());
      }
    });
  }

  const REPO_URL = 'https://github.com/arnoutvandervorst/helloid_sidekick';

  HR.app = {
    tenantKeep, tenantDelete, tenantMove, deleteDataPoint, vocabAck, recomputeDiff, REPO_URL, state, go, rebuild, rebuildBusy, batch, loadSnapshot, setBaseline, refreshSnapshots, rescoreDataPoints, importText, render, applyChrome, updateTopbar,
    importFileAs, clearSource, clearRecon, detectKind, loadSample, findSample, sampleName: () => sampleFile || null,
    demoAvailable: () => demoManifest, holdNav };
  document.addEventListener('DOMContentLoaded', init);
})(window.HR);
