/* Écran « Choisis ton personnage » : 4 cartes animées (arrêt de face), affiché avant le chargement de la scène.
   window.ExpPerso.choose({ keys, chars, title, sub, ok }) -> Promise<clé du personnage>
   Rendu en HTML/CSS (pas de Phaser) : les feuilles de data/characters.json sont animées image par image. */
(function () {
  function el(tag, cls, txt) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt) e.textContent = txt;
    return e;
  }

  function choose(opt) {
    return new Promise(function (resolve) {
      const keys = (opt.keys || []).filter(function (k) { return opt.chars[k]; });
      if (!keys.length) { resolve(null); return; }

      const root = el('div'); root.id = 'perso';
      const box = el('div', 'pc-in');
      box.appendChild(el('h2', '', opt.title || 'Choisis ton personnage'));
      if (opt.sub) box.appendChild(el('p', 'pc-sub', opt.sub));
      const row = el('div', 'pc-row');
      const btn = el('button', 'pc-ok', opt.ok || 'Partir');
      btn.type = 'button'; btn.disabled = true;
      box.appendChild(row); box.appendChild(btn);
      root.appendChild(box);
      document.body.appendChild(root);

      const cards = [];
      let sel = -1, tick = 0;

      keys.forEach(function (k, i) {
        const d = opt.chars[k];
        const card = el('button', 'pc-card');
        card.type = 'button';
        card.setAttribute('aria-label', 'Personnage ' + (i + 1));
        const spr = el('div', 'pc-spr');
        spr.style.backgroundImage = 'url("assets/' + d.sheet + '")';
        card.appendChild(spr);
        row.appendChild(card);
        cards.push({ key: k, def: d, card: card, spr: spr });
        card.addEventListener('click', function () { select(i); });
      });

      function select(i) {
        sel = i;
        cards.forEach(function (c, j) { c.card.classList.toggle('on', j === i); });
        btn.disabled = false;
      }

      /* taille : la hauteur disponible décide ; les 4 sprites ont la même hauteur affichée */
      function layout() {
        const vh = window.innerHeight, vw = window.innerWidth;
        const h = Math.max(90, Math.min(240, vh - 190, (vw - 90) / 4 * 1.9));
        cards.forEach(function (c) {
          const cw = c.def.cell[0], ch = c.def.cell[1], s = h / ch;
          c.s = s;
          c.spr.style.width = Math.round(cw * s) + 'px';
          c.spr.style.height = Math.round(h) + 'px';
          c.spr.style.backgroundSize = Math.round(cw * s * (c.def.frames || 1)) + 'px auto';
          c.card.style.minWidth = Math.round(cw * s + 22) + 'px';
        });
        frame();
      }
      function frame() {
        cards.forEach(function (c, i) {
          const d = c.def, n = (d.counts && d.counts.down) || d.frames || 1;
          const f = (tick + i) % n;                 // départs décalés : pas de clignement synchrone
          const row = d.rows.down || 0;
          c.spr.style.backgroundPosition = (-f * d.cell[0] * c.s) + 'px ' + (-row * d.cell[1] * c.s) + 'px';
        });
      }
      layout();
      window.addEventListener('resize', layout);
      const timer = setInterval(function () { tick++; frame(); }, 500);

      function done() {
        clearInterval(timer);
        window.removeEventListener('resize', layout);
        document.removeEventListener('keydown', onKey);
        root.classList.add('out');
        setTimeout(function () { if (root.parentNode) root.parentNode.removeChild(root); }, 350);
        resolve(keys[sel]);
      }
      btn.addEventListener('click', function () { if (sel >= 0) done(); });

      function onKey(e) {
        if (e.key === 'ArrowLeft') select(sel <= 0 ? keys.length - 1 : sel - 1);
        else if (e.key === 'ArrowRight') select((sel + 1) % keys.length);
        else if (e.key === 'Enter' && sel >= 0) done();
        else return;
        e.preventDefault();
      }
      document.addEventListener('keydown', onKey);
    });
  }

  window.ExpPerso = { choose: choose };
})();
