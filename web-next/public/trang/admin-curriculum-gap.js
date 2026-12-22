import { DOMAIN_META } from '/js/engine/domain.js';

const REGISTRY = {
  preschool:  () => import('/js/domains/preschool/index.js'),
  primary:    () => import('/js/domains/primary/index.js'),
  secondary:  () => import('/js/domains/secondary/index.js'),
  highschool: () => import('/js/domains/highschool/index.js'),
  it:         () => import('/js/domains/it/index.js'),
  pharmacy:   () => import('/js/domains/pharmacy/index.js'),
};

const TARGET_WEEKS = 35;  // chuẩn GDPT 2018 mọi cấp

function statusBadge(s) {
  const cls = s === 'ready' ? 'ready' : s === 'preview' ? 'preview' : 'locked';
  const txt = s === 'ready' ? 'READY' : s === 'preview' ? 'PREVIEW' : 'SẮP MỞ';
  return `<span class="dc-status ${cls}">${txt}</span>`;
}

function weekStatus(count) {
  if (count >= TARGET_WEEKS) return 'ok';
  if (count > 0) return 'partial';
  return 'empty';
}

async function loadDomain(id) {
  try {
    if (!REGISTRY[id]) return { id, modules: [], subjects: {}, loaded: false };
    const mod = await REGISTRY[id]();
    return { id, modules: mod.MODULES || [], subjects: mod.SUBJECTS || {}, loaded: true };
  } catch (e) {
    console.warn('[gap] load fail', id, e);
    return { id, modules: [], subjects: {}, loaded: false, err: e.message };
  }
}

function aggregateBySubject(modules, subjects) {
  const map = {};
  for (const m of modules) {
    const sid = m.subject || '_uncategorized';
    if (!map[sid]) {
      const meta = subjects[sid] || { label: sid, icon: '📘' };
      map[sid] = { id: sid, label: meta.label, icon: meta.icon, weekCount: 0, moduleCount: 0, allOptional: true };
    }
    map[sid].moduleCount += 1;
    if (!m.optional) map[sid].allOptional = false;
    // Heuristic: scenariosIds non-empty = ≥1 week of content.
    const isStub = m.status === 'in-progress' || /đang biên soạn/i.test(m.description || '');
    map[sid].weekCount += isStub ? 0 : (m.scenarioIds?.length ? TARGET_WEEKS : 0);
  }
  return Object.values(map).sort((a, b) => a.id.localeCompare(b.id));
}

function renderDomainCard(meta, agg) {
  const lockedClass = meta.status === 'locked' ? ' locked' : '';
  const subjectsTotal = agg.length;
  const subjectsFull = agg.filter(s => s.weekCount >= TARGET_WEEKS).length;
  const coverage = subjectsTotal > 0 ? Math.round((subjectsFull / subjectsTotal) * 100) : 0;

  const subjRows = agg.length
    ? agg.map(s => `
        <div class="subj-row">
          <div class="nm">${s.icon || '📘'} ${s.label}${s.allOptional ? '<span class="opt-tag">TỰ CHỌN</span>' : ''}</div>
          <div class="count">${s.weekCount}/${TARGET_WEEKS}</div>
          <div class="status ${weekStatus(s.weekCount)}">${weekStatus(s.weekCount) === 'ok' ? '✓ Đủ' : weekStatus(s.weekCount) === 'partial' ? '⚠ Thiếu' : '✗ Trống'}</div>
        </div>`).join('')
    : `<div style="color:var(--muted);font-size:12px;text-align:center;padding:18px 0">Chưa có module nào.</div>`;

  return `
    <div class="domain-card${lockedClass}">
      <div class="dc-head">
        <span class="icon">${meta.icon || '🏫'}</span>
        <div class="nm">
          <b>${meta.name}</b>
          <small>${meta.shortName} · ${subjectsTotal} môn</small>
        </div>
        ${statusBadge(meta.status)}
      </div>
      <div>
        <div class="progress-line"><span>Độ phủ môn</span><span><b>${subjectsFull}/${subjectsTotal}</b> (${coverage}%)</span></div>
        <div class="progress-bar"><i style="width:${coverage}%"></i></div>
      </div>
      <div class="subj-table">${subjRows}</div>
    </div>
  `;
}

(async () => {
  const grpSchool = DOMAIN_META.filter(d => d.level === 'school');
  const grpHE     = DOMAIN_META.filter(d => d.level === 'he');

  const allOpen = [...grpSchool, ...grpHE].filter(d => d.status !== 'locked');
  const data = await Promise.all(allOpen.map(d => loadDomain(d.id).then(r => ({ meta: d, ...r }))));
  const dataMap = Object.fromEntries(data.map(d => [d.id, d]));

  // Global stats
  const totalSubjects = data.reduce((s, d) => s + Object.keys(d.subjects).length, 0);
  const totalModules  = data.reduce((s, d) => s + d.modules.length, 0);
  const totalFull     = data.reduce((s, d) => s + aggregateBySubject(d.modules, d.subjects).filter(x => x.weekCount >= TARGET_WEEKS).length, 0);
  document.getElementById('globalStats').innerHTML = `
    <span><b>${data.length}</b> trường mở</span>
    <span><b>${totalModules}</b> modules</span>
    <span><b>${totalSubjects}</b> môn metadata</span>
    <span><b style="color:var(--ok)">${totalFull}</b> môn đủ ≥35 tuần</span>
  `;

  const renderGroup = (lvl, items) => {
    const cards = items.map(d => {
      const dom = dataMap[d.id];
      if (!dom || !dom.loaded) {
        // Locked / fail load — render placeholder card
        return `<div class="domain-card locked">
          <div class="dc-head"><span class="icon">${d.icon}</span>
            <div class="nm"><b>${d.name}</b><small>${d.shortName}</small></div>${statusBadge(d.status)}
          </div>
          <div style="color:var(--muted);font-size:12px;text-align:center;padding:12px 0">
            ${d.status === 'locked' ? '🔒 Trường đang khoá — sẽ mở theo roadmap.' : '⚠️ Không load được modules.'}
          </div>
        </div>`;
      }
      return renderDomainCard(d, aggregateBySubject(dom.modules, dom.subjects));
    }).join('');
    return `
      <section class="lvl-group">
        <h2 class="lvl-title">${lvl.icon} ${lvl.label} <span class="pill">${items.length} trường</span></h2>
        <div class="domain-grid">${cards}</div>
      </section>`;
  };

  document.getElementById('content').innerHTML =
    renderGroup({ icon: '🎒', label: 'Phổ thông' }, grpSchool) +
    renderGroup({ icon: '🎓', label: 'Đại học & Cao đẳng' }, grpHE);
})();
