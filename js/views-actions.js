/* The entitlement actions view: what HelloID still has to do, and what it could not do.
   Read from a helloid-portal tenant export (parts.enforcement).

   Runs shows each system's enforcement run with its progress; a run that has not moved
   for an hour before the export is flagged, because a stalled run holds every action
   behind it. Open actions are the queue itself. Blocked are the entitlements a threshold
   stopped, waiting for somebody to release them. Failed are the history actions that did
   not succeed, with the log HelloID kept for each. */
(function (HR) {
  'use strict';

  const U = HR.util, el = U.el;
  const T = (k, p) => HR.i18n.t(k, p);
  const { card, tile, tabbed, openDrawer, dl } = HR.viewkit;

  /* Enums from the portal bundle. The open-action status has no names there: shown as its number. */
  const OPERATION = ['Grant', 'Revoke', 'Update', 'Unmanage'];
  const RESULT = ['ValidationError', 'Succeeded', 'SucceededWithWarnings', 'Failed'];
  const ORIGIN = ['PersonUpdated', 'MatchingContractsUpdated', 'ManualRetry', 'ProcessBlocked', 'Retry', 'ManualUpdate', 'PersonMerged', 'RemovedFromRules', 'AccountUnmanaged', 'Imported', 'ToxicPolicy'];
  const STALL_MS = 60 * 60 * 1000;

  const named = (list, v) => typeof v === 'number' && list[v] ? list[v] : (v == null ? '—' : String(v));
  const ts = s => s ? Date.parse(s) : null;
  const sys = (en, id) => (en.systems && en.systems[id]) || id || '—';
  const entName = a => a.entitlement ? a.entitlement.displayName + (a.entitlement.permissionDefinitionDisplayName ? ` (${a.entitlement.permissionDefinitionDisplayName})` : '') : (a.entitlementName || '—');
  const stalled = (en, r) => (r.totalPercentageCompleted || 0) < 100 && ts(en.exportedAt) - ts(r.lastChanged) > STALL_MS;
  const opPill = v => el('span', { class: v === 1 ? 'pill warn' : 'pill', text: named(OPERATION, v) });

  function runsTab(en, runs) {
    return card(null, null, HR.table.make({
      columns: [
        { key: 'system', label: T('ac.cSystem'), value: r => sys(en, r.systemId) },
        { key: 'created', label: T('ac.cStarted'), value: r => ts(r.createdOn), render: r => U.fmtDate(ts(r.createdOn)) },
        { key: 'changed', label: T('ac.cLastChange'), value: r => ts(r.lastChanged), render: r => U.fmtDate(ts(r.lastChanged)) },
        { key: 'done', label: T('ac.cProgress'), num: true, value: r => r.totalPercentageCompleted,
          render: r => `${U.fmtInt(r.totalProcessed || 0)} / ${U.fmtInt(r.totalCount || 0)} (${Math.round(r.totalPercentageCompleted || 0)}%)` },
        { key: 'state', label: T('ac.cState'), value: r => stalled(en, r) ? 0 : 1,
          render: r => stalled(en, r) ? el('span', { class: 'pill warn', text: T('ac.stalled') })
            : el('span', { class: (r.totalPercentageCompleted || 0) >= 100 ? 'pill ok' : 'pill', text: T((r.totalPercentageCompleted || 0) >= 100 ? 'ac.done' : 'ac.running') }) },
        ...['grantAccount', 'updateAccount', 'revokeAccount', 'enableAccount', 'disableAccount', 'grantPermission', 'updatePermission', 'revokePermission']
          .map(k => ({ key: k, label: T('ac.k.' + k), num: true, value: r => (r[k] && r[k].count) || 0,
            render: r => r[k] && r[k].count ? `${U.fmtInt(r[k].processed || 0)} / ${U.fmtInt(r[k].count)}` : '—' }))
      ],
      rows: runs, pageSize: 50, exportName: 'enforcement-runs',
      initialSort: { key: 'changed', dir: -1 }
    }));
  }

  function openTab(en) {
    if (!en.openActions.length) return card(null, null, el('p', { class: 'note', text: T('ac.noOpen') }));
    return card(null, null, HR.table.make({
      columns: [
        { key: 'system', label: T('ac.cSystem'), value: a => sys(en, a.entitlement && a.entitlement.systemIdentifier) },
        { key: 'person', label: T('ac.cPerson'), value: a => (a.personRef && a.personRef.displayName) || '—' },
        { key: 'ent', label: T('ac.cEntitlement'), value: entName },
        { key: 'op', label: T('ac.cOperation'), value: a => named(OPERATION, a.operation), render: a => opPill(a.operation) },
        { key: 'origin', label: T('ac.cOrigin'), value: a => (a.origins || []).map(o => named(ORIGIN, o)).join(', ') || '—' },
        { key: 'created', label: T('ac.cCreated'), value: a => ts(a.createdOn), render: a => U.fmtDate(ts(a.createdOn)) },
        { key: 'status', label: T('ac.cStatus'), value: a => a.status == null ? '—' : String(a.status) }
      ],
      rows: en.openActions, pageSize: 50, exportName: 'open-actions',
      search: (a, q) => ((a.personRef && a.personRef.displayName) + ' ' + entName(a)).toLowerCase().includes(q),
      initialSort: { key: 'created', dir: 1 }
    }));
  }

  function drawerBlocked(en, b) {
    openDrawer(el('h2', { text: `${sys(en, b.systemId)} · ${named(OPERATION, b.operation)}` }), el('div', { class: 'stack' }, [
      dl([[T('ac.cType'), String(b.type)], [T('ac.cBlocked'), U.fmtInt(b.count || 0)], [T('ac.cConfig'), b.configuration == null ? '—' : String(b.configuration)]]),
      card(T('ac.blockedPersons'), null, HR.table.make({
        columns: [
          { key: 'person', label: T('ac.cPerson'), value: d => d.personDisplayName || d.displayName || '—' },
          { key: 'ent', label: T('ac.cEntitlement'), value: d => d.entitlementName + (d.permissionDefinitionDisplayName ? ` (${d.permissionDefinitionDisplayName})` : '') }
        ],
        rows: b.details || [], pageSize: 25, exportName: 'blocked-entitlements'
      }))
    ]));
  }

  function blockedTab(en) {
    if (!en.blocked.length) return card(null, null, el('p', { class: 'note', text: T('ac.noBlocked') }));
    return card(null, null, HR.table.make({
      columns: [
        { key: 'system', label: T('ac.cSystem'), value: b => sys(en, b.systemId) },
        { key: 'type', label: T('ac.cType'), value: b => String(b.type) },
        { key: 'op', label: T('ac.cOperation'), value: b => named(OPERATION, b.operation), render: b => opPill(b.operation) },
        { key: 'count', label: T('ac.cBlocked'), num: true, value: b => b.count || 0 },
        { key: 'cfg', label: T('ac.cConfig'), value: b => b.configuration == null ? '—' : String(b.configuration) }
      ],
      rows: en.blocked, pageSize: 50, exportName: 'blocked',
      onRowClick: b => drawerBlocked(en, b)
    }));
  }

  function drawerFailed(en, a) {
    const log = el('div', { class: 'stack' }, (a.logging || []).map(l => el('div', {}, [
      el('div', { class: 'note', text: `${U.fmtDate(ts(l.messageTimeUtc))} · ${l.level}` }),
      el('pre', { class: 'mono', style: 'white-space:pre-wrap;word-break:break-word;font-size:12px;margin:2px 0 0', text: l.message })
    ])));
    openDrawer(el('h2', { text: entName(a) }), el('div', { class: 'stack' }, [
      dl([
        [T('ac.cSystem'), sys(en, a.entitlement && a.entitlement.systemIdentifier)],
        [T('ac.cPerson'), (a.personRef && a.personRef.displayName) || '—'],
        [T('ac.cOperation'), named(OPERATION, a.operation)],
        [T('ac.cResult'), named(RESULT, a.result)],
        [T('ac.cOrigin'), (a.origins || []).map(o => named(ORIGIN, o)).join(', ') || '—'],
        [T('ac.cRules'), (a.fromRules || []).join(', ') || '—'],
        [T('ac.cCreated'), U.fmtDate(ts(a.createdOn))],
        [T('ac.cFinished'), U.fmtDate(ts(a.finishedOn))]
      ]),
      card(T('ac.log'), null, (a.logging || []).length ? log : el('p', { class: 'note', text: T('ac.noLog') }))
    ]));
  }

  function failedTab(en) {
    if (!en.failed.length) return card(null, null, el('p', { class: 'note', text: T('ac.noFailed') }));
    return card(null, null, HR.table.make({
      columns: [
        { key: 'created', label: T('ac.cCreated'), value: a => ts(a.createdOn), render: a => U.fmtDate(ts(a.createdOn)) },
        { key: 'system', label: T('ac.cSystem'), value: a => sys(en, a.entitlement && a.entitlement.systemIdentifier) },
        { key: 'person', label: T('ac.cPerson'), value: a => (a.personRef && a.personRef.displayName) || '—' },
        { key: 'ent', label: T('ac.cEntitlement'), value: entName },
        { key: 'op', label: T('ac.cOperation'), value: a => named(OPERATION, a.operation), render: a => opPill(a.operation) },
        { key: 'result', label: T('ac.cResult'), value: a => named(RESULT, a.result),
          render: a => el('span', { class: a.result === 2 ? 'pill' : 'pill warn', text: named(RESULT, a.result) }) },
        { key: 'msg', label: T('ac.cMessage'), sortable: false,
          value: a => { const l = (a.logging || []).find(x => /error|warn/i.test(x.level)) || (a.logging || [])[0]; return l ? String(l.message).slice(0, 120) : '—'; } }
      ],
      rows: en.failed, pageSize: 50, exportName: 'failed-actions',
      search: (a, q) => ((a.personRef && a.personRef.displayName) + ' ' + entName(a)).toLowerCase().includes(q),
      initialSort: { key: 'created', dir: -1 },
      onRowClick: a => drawerFailed(en, a)
    }));
  }

  function actionsView(m, params) {
    const f = document.createDocumentFragment();
    const en = HR.app.state.enforcement;
    f.appendChild(el('div', { class: 'view-head' }, el('div', {}, [
      el('h1', { text: T('ac.title') }),
      el('p', { text: en ? T('ac.leadLoaded', { date: U.fmtDate(ts(en.exportedAt)) }) : T('ac.lead') })
    ])));
    if (!en) {
      f.appendChild(el('div', { class: 'grid' }, card(T('ac.emptyTitle'), null, el('div', { class: 'stack' }, [
        el('p', { text: T('ac.emptyBody') }),
        el('div', { class: 'row' }, el('button', { class: 'btn primary', text: T('sy.emptyImport'), onclick: () => {
          const inp = el('input', { type: 'file', accept: '.json' });
          inp.onchange = () => { if (inp.files[0]) HR.app.importFileAs(inp.files[0]); };
          inp.click();
        } }))
      ]))));
      return f;
    }
    const runs = Object.values(en.runs || {}).filter(Boolean);   // a system without a run maps to null
    const nStalled = runs.filter(r => stalled(en, r)).length;
    const nBlocked = U.sum(en.blocked, b => b.count || 0);
    const tiles = el('div', { class: 'grid g4' });
    tiles.append(
      tile(T('ac.tOpen'), U.fmtInt(en.openActions.length), null, { small: true }),
      tile(T('ac.tStalled'), U.fmtInt(nStalled), T('ac.tStalledFoot'), { small: true, severity: nStalled ? 'high' : 'good' }),
      tile(T('ac.tBlocked'), U.fmtInt(nBlocked), T('ac.tBlockedFoot'), { small: true, severity: nBlocked ? 'medium' : 'good' }),
      tile(T('ac.tFailed'), U.fmtInt(en.failed.length), T('ac.tFailedFoot'), { small: true, severity: en.failed.length ? 'medium' : 'good' })
    );
    f.appendChild(tiles);
    f.appendChild(el('div', { style: 'margin-top:14px' }, tabbed('actions', [
      { id: 'runs', label: T('ac.runs'), count: runs.length, build: () => runsTab(en, runs) },
      { id: 'open', label: T('ac.open'), count: en.openActions.length, build: () => openTab(en) },
      { id: 'blocked', label: T('ac.blocked'), count: en.blocked.length, build: () => blockedTab(en) },
      { id: 'failed', label: T('ac.failed'), count: en.failed.length, build: () => failedTab(en) }
    ], params)));
    return f;
  }

  HR.views.actions = actionsView;
})(window.HR);
