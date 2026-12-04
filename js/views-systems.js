/* The systems view: source and target system configuration and thresholds, read from a
   helloid-portal tenant export (helloid-tenant.json).

   Targets and Sources list every system with what the configuration screens hold —
   connector, settings, correlation, scripts, permissions, the latest snapshot or import —
   and open the full configuration in a drawer. Thresholds puts every system's threshold
   side by side, because a threshold that is off is a decision somebody should know about:
   without one, HelloID carries out a mass revoke or a mass removal without stopping. */
(function (HR) {
  'use strict';

  const U = HR.util, el = U.el;
  const T = (k, p) => HR.i18n.t(k, p);
  const { card, tile, tabbed, openDrawer, dl } = HR.viewkit;

  const CONNECTOR = { activedirectory: 'Active Directory', azureactivedirectory: 'Entra ID', 'powershell-target': 'PowerShell v2', 'powershell-onpremise': 'PowerShell v1' };
  /* Enums from the portal bundle: EntitlementType and the threshold operation. */
  const TYPES = [[1, 'account'], [2, 'access'], [3, 'permission']];
  const OPS = [[0, 'grant'], [1, 'revoke'], [2, 'update']];

  const json = v => { if (typeof v !== 'string') return v; try { return JSON.parse(v); } catch (e) { return v; } };
  const yesNo = v => T(v ? 'sy.yes' : 'sy.no');
  const lines = s => String(s).split('\n').length;
  const ts = s => s ? Date.parse(s) : null;

  /* The settings tab's fields: the form gives the labels, the configuration the values. */
  function settings(cfg) {
    const form = json(cfg.scriptConfigurationForm);
    const fields = Array.isArray(form) ? form : (form && form.fields) || [];
    const values = json(cfg.scriptConfiguration) || {};
    const label = Object.fromEntries(fields.map(f => [f.key, (f.templateOptions && f.templateOptions.label) || f.key]));
    return Object.entries(values).map(([k, v]) => [label[k] || k, v != null && typeof v === 'object' ? JSON.stringify(v) : String(v)]);
  }

  /* Every script in a configuration, named by where it sits: scripts.accountCreate,
     permissions · Groups · grantPermissionScript, containerSelectorPowershellScript. */
  function scripts(cfg) {
    const out = [];
    const walk = (v, name, parentScript) => {
      if (typeof v === 'string') { if (v.trim() && (parentScript || /script$/i.test(name))) out.push([name, v]); return; }
      if (!v || typeof v !== 'object') return;
      if (Array.isArray(v)) { v.forEach((x, i) => walk(x, `${name} · ${(x && (x.displayName || x.identification)) || i + 1}`, parentScript)); return; }
      Object.entries(v).forEach(([k, x]) => walk(x, name ? `${name} · ${k}` : k,
        /^(scripts|postActionPowerShellConfiguration)$/.test(k) || parentScript));
    };
    walk(cfg, '', false);
    return out;
  }
  const scriptLines = cfg => U.sum(scripts(cfg), s => lines(s[1]));

  function scriptCards(cfg) {
    return scripts(cfg).map(([name, text]) => {
      const pre = el('pre', { class: 'mono', text });
      pre.style.cssText = 'white-space:pre;overflow:auto;max-height:320px;font-size:12px';
      return card(name, T('sy.lines', { n: U.fmtInt(lines(text)) }), pre);
    });
  }

  /* ---------------------------------------------------------------- thresholds */

  function cell(th) {
    if (!th) return el('span', { class: 'note', text: '—' });
    if (!th.enabled) return el('span', { class: 'pill muted', text: T('sy.off') });
    const abs = th.absoluteNumber != null ? th.absoluteNumber : th.absolute;
    const parts = [abs ? U.fmtInt(abs) : null, th.percentage ? th.percentage + '%' : null].filter(Boolean);
    return el('span', { class: 'pill', text: parts.join(' · ') || '0' });
  }
  const targetTh = (cfg, type, op) => (cfg.thresholds || []).find(t => t.entitlementType === type && t.operation === op);
  /* The two thresholds that stop a mass removal: account revoke on a target, remove on a source. */
  const targetUnguarded = cfg => { const t = targetTh(cfg, 1, 1); return !t || !t.enabled; };
  const sourceUnguarded = cfg => { const r = (cfg.thresholds || {}).remove; return !r || !r.enabled; };

  function thresholdsTab(tc) {
    const wrap = el('div', { class: 'stack' });
    wrap.appendChild(el('p', { class: 'note', text: T('sy.thLead') }));
    wrap.appendChild(card(T('sy.targets'), null, HR.table.make({
      columns: [
        { key: 'name', label: T('sy.cSystem'), value: t => t.system.displayName },
        ...TYPES.flatMap(([type, tk]) => OPS.map(([op, ok]) => ({
          key: `t${type}o${op}`, label: `${T('sy.type.' + tk)} · ${T('sy.op.' + ok)}`, sortable: false,
          render: t => cell(targetTh(t.configuration, type, op))
        })))
      ],
      rows: tc.targets, pageSize: 50, exportName: 'target-thresholds',
      onRowClick: t => drawerTarget(t)
    })));
    wrap.appendChild(card(T('sy.sources'), null, HR.table.make({
      columns: [
        { key: 'name', label: T('sy.cSystem'), value: s => s.system.displayName },
        ...['add', 'remove', 'importValidation'].map(k => ({ key: k, label: T('sy.src.' + k), sortable: false,
          render: s => cell((s.configuration.thresholds || {})[k]) })),
        { key: 'req', label: T('sy.src.required'), num: true,
          value: s => (s.configuration.thresholds || {}).requiredPercentageValidatedAfterMapping, render: s => {
            const v = (s.configuration.thresholds || {}).requiredPercentageValidatedAfterMapping;
            return v == null ? '—' : v + '%';
          } }
      ],
      rows: tc.sources, pageSize: 50, exportName: 'source-thresholds',
      onRowClick: s => drawerSource(s)
    })));
    return wrap;
  }

  /* ------------------------------------------------------------------- targets */

  function drawerTarget(t) {
    const c = t.configuration, s = t.snapshot;
    const corr = c.correlationConfiguration || {};
    const lim = c.limitConcurrentActionsConfiguration;
    const head = el('div', {}, [el('h2', { text: t.system.displayName }), el('div', { class: 'row' }, [
      el('span', { class: 'pill', text: CONNECTOR[c.templateIdentifier] || c.templateIdentifier }),
      c.isDisabled ? el('span', { class: 'pill muted', text: T('sy.disabled') }) : null,
      targetUnguarded(c) ? el('span', { class: 'pill warn', text: T('sy.unguarded') }) : null
    ])]);
    const body = el('div', { class: 'stack' });
    body.appendChild(card(T('sy.general'), null, dl([
      [T('sy.onPrem'), yesNo(c.executeOnPremises)],
      lim ? [T('sy.concurrency'), lim.enabled ? U.fmtInt(lim.maxConcurrentActions) : T('sy.off')] : null,
      [T('sy.correlation'), corr.enabled ? corr.personPropertyPath : T('sy.off')],
      [T('sy.mappingFields'), t.mappingFields == null ? '—' : U.fmtInt(t.mappingFields)],
      [T('sy.entitlements'), U.fmtInt(t.entitlements)],
      t.resources ? [T('sy.resources'), U.fmtInt(t.resources.length)] : null,
      [T('sy.dependents'), (t.dependents || []).map(d => d.displayName || d).join(', ') || '—'],
      c.domain ? [T('sy.domain'), c.domain] : null,
      c.deleteAccounts != null ? [T('sy.deleteAccounts'), yesNo(c.deleteAccounts)] : null,
      s ? [T('sy.snapshot'), T('sy.snapshotLine', { date: U.fmtDate(ts(s.completedOn)), a: U.fmtInt(s.accountsImported || 0), p: U.fmtInt(s.permissionsImported || 0) })] : null
    ].filter(Boolean))));
    const st = settings(c);
    if (st.length) body.appendChild(card(T('sy.settings'), T('sy.settingsNote'), dl(st)));
    body.appendChild(card(T('sy.thresholds'), null, dl(TYPES.flatMap(([type, tk]) =>
      OPS.map(([op, ok]) => [`${T('sy.type.' + tk)} · ${T('sy.op.' + ok)}`, cell(targetTh(c, type, op))])))));
    (c.permissions || []).forEach(p => body.appendChild(card(T('sy.permission', { name: p.displayName }), null, dl([
      [T('sy.subPermissions'), yesNo(p.hasSubPermissions)],
      [T('sy.retrieveScript'), yesNo(p.useScriptToRetrievePermissions)],
      [T('sy.separateScripts'), yesNo(p.useSeparateScriptForEachAction)]
    ]))));
    scriptCards(c).forEach(x => body.appendChild(x));
    openDrawer(head, body);
  }

  function targetsTab(tc) {
    return card(null, null, HR.table.make({
      columns: [
        { key: 'name', label: T('sy.cSystem'), value: t => t.system.displayName },
        { key: 'conn', label: T('sy.cConnector'), value: t => CONNECTOR[t.system.templateIdentifier] || t.system.templateIdentifier },
        { key: 'state', label: T('sy.cState'), value: t => t.configuration.isDisabled ? 1 : 0,
          render: t => el('span', { class: t.configuration.isDisabled ? 'pill muted' : 'pill ok', text: T(t.configuration.isDisabled ? 'sy.disabled' : 'sy.enabled') }) },
        { key: 'onprem', label: T('sy.onPrem'), value: t => yesNo(t.configuration.executeOnPremises) },
        { key: 'scripts', label: T('sy.cScripts'), num: true, value: t => scripts(t.configuration).length },
        { key: 'lines', label: T('sy.cLines'), num: true, value: t => scriptLines(t.configuration) },
        { key: 'perms', label: T('sy.cPermissions'), num: true, value: t => (t.configuration.permissions || []).length },
        { key: 'ents', label: T('sy.entitlements'), num: true, value: t => t.entitlements },
        { key: 'fields', label: T('sy.mappingFields'), num: true, value: t => t.mappingFields },
        { key: 'corr', label: T('sy.correlation'), value: t => (t.configuration.correlationConfiguration || {}).enabled ? yesNo(true) : T('sy.off') },
        { key: 'guard', label: T('sy.cGuard'), value: t => targetUnguarded(t.configuration) ? 0 : 1,
          render: t => targetUnguarded(t.configuration) ? el('span', { class: 'pill warn', text: T('sy.unguarded') }) : el('span', { class: 'pill ok', text: T('sy.guarded') }) },
        { key: 'snap', label: T('sy.snapshot'), value: t => t.snapshot ? ts(t.snapshot.completedOn) : 0,
          render: t => t.snapshot ? U.fmtDate(ts(t.snapshot.completedOn)) : '—' }
      ],
      rows: tc.targets, pageSize: 50, exportName: 'target-systems',
      search: (t, q) => t.system.displayName.toLowerCase().includes(q),
      onRowClick: t => drawerTarget(t)
    }));
  }

  /* ------------------------------------------------------------------- sources */

  function drawerSource(s) {
    const c = s.configuration, im = s.import, th = c.thresholds || {}, repo = c.repositoryMetaData;
    const head = el('div', {}, [el('h2', { text: s.system.displayName }),
      sourceUnguarded(c) ? el('div', { class: 'row' }, el('span', { class: 'pill warn', text: T('sy.unguarded') })) : null]);
    const body = el('div', { class: 'stack' });
    body.appendChild(card(T('sy.general'), null, dl([
      [T('sy.onPrem'), yesNo(c.executeOnPremises)],
      repo ? [T('sy.repo'), `${repo.name || '—'} ${repo.release || ''}`.trim()] : null,
      [T('sy.personFields'), U.fmtInt(((c.mappingConfiguration || {}).personMappings || []).length)],
      [T('sy.contractFields'), U.fmtInt(((c.mappingConfiguration || {}).contractMappings || []).length)],
      im ? [T('sy.import'), T('sy.importLine', { date: U.fmtDate(ts(im.endTimeUtc)), n: U.fmtInt(im.importedIdentities || 0), total: U.fmtInt(im.totalIdentities || 0), b: U.fmtInt(im.blockedIdentities || 0) })] : null
    ].filter(Boolean))));
    const st = settings(c);
    if (st.length) body.appendChild(card(T('sy.settings'), T('sy.settingsNote'), dl(st)));
    body.appendChild(card(T('sy.thresholds'), null, dl([
      ...['add', 'remove', 'importValidation'].map(k => [T('sy.src.' + k), cell(th[k])]),
      [T('sy.src.required'), th.requiredPercentageValidatedAfterMapping == null ? '—' : th.requiredPercentageValidatedAfterMapping + '%']
    ])));
    scriptCards(c).forEach(x => body.appendChild(x));
    openDrawer(head, body);
  }

  function sourcesTab(tc) {
    return card(null, null, HR.table.make({
      columns: [
        { key: 'name', label: T('sy.cSystem'), value: s => s.system.displayName },
        { key: 'onprem', label: T('sy.onPrem'), value: s => yesNo(s.configuration.executeOnPremises) },
        { key: 'lines', label: T('sy.cLines'), num: true, value: s => scriptLines(s.configuration) },
        { key: 'fields', label: T('sy.personFields'), num: true, value: s => ((s.configuration.mappingConfiguration || {}).personMappings || []).length },
        { key: 'guard', label: T('sy.cGuard'), value: s => sourceUnguarded(s.configuration) ? 0 : 1,
          render: s => sourceUnguarded(s.configuration) ? el('span', { class: 'pill warn', text: T('sy.unguarded') }) : el('span', { class: 'pill ok', text: T('sy.guarded') }) },
        { key: 'import', label: T('sy.import'), value: s => s.import ? ts(s.import.endTimeUtc) : 0,
          render: s => s.import ? U.fmtDate(ts(s.import.endTimeUtc)) : '—' },
        { key: 'persons', label: T('sy.cPersons'), num: true, value: s => s.import ? s.import.importedIdentities : null },
        { key: 'blocked', label: T('sy.cBlocked'), num: true, value: s => s.import ? s.import.blockedIdentities : null }
      ],
      rows: tc.sources, pageSize: 50, exportName: 'source-systems',
      onRowClick: s => drawerSource(s)
    }));
  }

  /* ---------------------------------------------------------------------- view */

  function systemsView(m, params) {
    const f = document.createDocumentFragment();
    const tc = HR.app.state.tenantConfig;
    f.appendChild(el('div', { class: 'view-head' }, el('div', {}, [
      el('h1', { text: T('sy.title') }),
      el('p', { text: tc ? T('sy.leadLoaded', { tenant: tc.tenant, date: U.fmtDate(ts(tc.exportedAt)) }) : T('sy.lead') })
    ])));
    if (!tc) {
      f.appendChild(el('div', { class: 'grid' }, card(T('sy.emptyTitle'), null, el('div', { class: 'stack' }, [
        el('p', { text: T('sy.emptyBody') }),
        el('div', { class: 'row' }, el('button', { class: 'btn primary', text: T('sy.emptyImport'), onclick: () => {
          const inp = el('input', { type: 'file', accept: '.json' });
          inp.onchange = () => { if (inp.files[0]) HR.app.importFileAs(inp.files[0]); };
          inp.click();
        } }))
      ]))));
      return f;
    }
    const unguarded = tc.targets.filter(t => !t.configuration.isDisabled && targetUnguarded(t.configuration)).length +
      tc.sources.filter(s => sourceUnguarded(s.configuration)).length;
    const tiles = el('div', { class: 'grid g4' });
    tiles.append(
      tile(T('sy.targets'), U.fmtInt(tc.targets.length), T('sy.tDisabled', { n: U.fmtInt(tc.targets.filter(t => t.configuration.isDisabled).length) }), { small: true }),
      tile(T('sy.sources'), U.fmtInt(tc.sources.length), null, { small: true }),
      tile(T('sy.tScripts'), U.fmtInt(U.sum([...tc.targets, ...tc.sources], x => scriptLines(x.configuration))), T('sy.tScriptsFoot'), { small: true }),
      tile(T('sy.tUnguarded'), U.fmtInt(unguarded), T('sy.tUnguardedFoot'), { small: true, severity: unguarded ? 'medium' : 'good' })
    );
    f.appendChild(tiles);
    f.appendChild(el('div', { style: 'margin-top:14px' }, tabbed('systems', [
      { id: 'targets', label: T('sy.targets'), count: tc.targets.length, build: () => targetsTab(tc) },
      { id: 'sources', label: T('sy.sources'), count: tc.sources.length, build: () => sourcesTab(tc) },
      { id: 'thresholds', label: T('sy.thresholds'), build: () => thresholdsTab(tc) }
    ], params)));
    return f;
  }

  HR.views.systems = systemsView;
})(window.HR);
