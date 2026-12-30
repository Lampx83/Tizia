  try {
    const { DOMAIN_META } = await import('/js/engine/domain.js');
    const sel = document.getElementById('domain');
    if (sel && Array.isArray(DOMAIN_META)) {
      const cur = sel.value;
      sel.innerHTML = '';
      const groups = {
        school: { label: '🎒 Phổ thông', items: [] },
        he:     { label: '🎓 Đại học & Cao đẳng', items: [] },
      };
      for (const d of DOMAIN_META) {
        (groups[d.level] || groups.he).items.push(d);
      }
      // Sắp xếp: ready > preview > locked trong mỗi group
      const ord = { ready: 0, preview: 1, locked: 2 };
      for (const g of Object.values(groups)) {
        g.items.sort((a, b) => (ord[a.status] ?? 3) - (ord[b.status] ?? 3));
      }
      for (const [lvl, g] of Object.entries(groups)) {
        if (!g.items.length) continue;
        const og = document.createElement('optgroup');
        og.label = g.label;
        for (const d of g.items) {
          const opt = document.createElement('option');
          opt.value = d.id;
          const lockTag = d.status === 'locked' ? ' 🔒' : (d.status === 'preview' ? ' (preview)' : '');
          opt.textContent = `${d.icon || '🏫'} ${d.shortName || d.name}${lockTag}`;
          og.appendChild(opt);
        }
        sel.appendChild(og);
      }
      if (cur) sel.value = cur;
      // Trigger change để map iframe reload đúng layout
      sel.dispatchEvent(new Event('change'));
    }
  } catch (e) { console.warn('[campus-editor] domain meta load failed', e); }
