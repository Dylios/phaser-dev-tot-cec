/* Point d'entrée : charge la pièce (JSON) et la liste des assets, puis lance Phaser. */
/* Version publique (save the date) : window.EXP_PUBLIC = true verrouille ?piece, ?edit, ?debug, ?brouillon et ?flags.
   window.EXP_READY (promesse facultative) retarde le démarrage ; window.EXP_FLAGS_KEY nomme la clé de sauvegarde locale. */
(window.EXP_READY || Promise.resolve()).catch(function () {}).then(function () {
  const pub = !!window.EXP_PUBLIC;
  const params = new URLSearchParams(pub ? '' : location.search);
  const roomId = (pub && window.EXP_PIECE) || params.get('piece') || 'bibliotheque';
  const debug = params.has('debug');
  const edit = params.has('edit');                  // éditeur de pièce
  const draft = edit || params.has('brouillon');    // jouer / éditer le brouillon enregistré dans ce navigateur
  const DRAFT_KEY = 'exp2028:draft:' + roomId;

  // rendu net sur écrans haute densité (plafonné à 2 pour rester léger sur mobile)
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  /* Choix du personnage (game.json : playerChoice) : écran affiché AVANT le chargement de la scène.
     Le choix est mémorisé par personne (clé locale = clé de progression + ':perso'). */
  const PERSO_KEY = (window.EXP_FLAGS_KEY || 'exp2028:flags') + ':perso';
  function pickPlayer(res) {
    const pc = res[3] && res[3].playerChoice;
    const room0 = res[0];
    if (!pc || edit || !window.ExpPerso || (pc.rooms || []).indexOf(roomId) < 0) return Promise.resolve();
    let saved = null;
    try { saved = localStorage.getItem(PERSO_KEY); } catch (e) { /* tant pis */ }
    if (!pub && params.get('perso')) saved = params.get('perso');            // essai : ?perso=invite_f30_01
    const apply = function (key) {
      if (!key || !res[2][key]) return;
      room0.player = room0.player || { x: 100, y: 100 };
      room0.player.key = key;
      room0.assetScale = room0.assetScale || {};
      room0.assetScale[key] = pc.scale || 0.35;
    };
    if (saved && res[2][saved] && (pc.keys || []).indexOf(saved) >= 0 && !(!pub && params.has('choix'))) { apply(saved); return Promise.resolve(); }
    return window.ExpPerso.choose({ keys: pc.keys, chars: res[2], title: pc.title, sub: pc.sub, ok: pc.ok }).then(function (key) {
      try { if (key) localStorage.setItem(PERSO_KEY, key); } catch (e) { /* tant pis */ }
      apply(key);
    });
  }

  Promise.all([
    fetch('data/' + roomId + '.json').then((r) => r.json()),
    fetch('data/assets.json').then((r) => r.json()),
    fetch('data/characters.json').then((r) => r.json()).catch(function () { return {}; }),
    fetch('data/game.json').then((r) => r.json()).catch(function () { return {}; })
  ]).then(function (res) {
    return pickPlayer(res).then(function () { return res; });
  }).then(function (res) {
    let room = res[0];
    const assets = res[1];
    let fromDraft = false;
    if (draft) {
      try {
        const saved = localStorage.getItem(DRAFT_KEY);
        if (saved) { room = JSON.parse(saved); fromDraft = true; }
      } catch (e) { console.warn('brouillon illisible', e); }
    }
    window.__draftKey = DRAFT_KEY;
    window.__original = res[0];

    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: 'game',
      width: Math.round(window.innerWidth * dpr),
      height: Math.round(window.innerHeight * dpr),
      backgroundColor: '#0b0705',
      pixelArt: false,
      antialias: true,
      roundPixels: false,
      scale: { mode: Phaser.Scale.NONE, zoom: 1 / dpr },
      scene: []
    });

    game.scene.add('room', window.RoomScene, true, { room: room, assets: assets, chars: res[2], game: res[3], dpr: dpr, debug: debug, edit: edit, fromDraft: fromDraft });

    window.addEventListener('resize', function () {
      game.scale.resize(Math.round(window.innerWidth * dpr), Math.round(window.innerHeight * dpr));
    });
    window.__game = game;

    // bouton « recommencer » : efface la progression de ce navigateur et repart du début
    const rb = document.getElementById('reset');
    if (rb) rb.addEventListener('click', function () {
      if (!window.confirm('Recommencer le jeu depuis le début ?\nLa progression sera effacée.')) return;
      try { localStorage.removeItem(window.EXP_FLAGS_KEY || 'exp2028:flags'); localStorage.removeItem(PERSO_KEY); } catch (e) { /* tant pis */ }
      const keep = new URLSearchParams();
      if (params.has('debug')) keep.set('debug', '');
      if (params.has('brouillon')) keep.set('brouillon', '');
      const q = keep.toString().replace(/=(&|$)/g, '$1');
      location.href = location.pathname + (q ? '?' + q : '');
    });

    // bandeau quand on joue le brouillon
    if (draft && !edit) {
      const bar = document.createElement('div');
      bar.id = 'draftbar';
      bar.innerHTML = fromDraft
        ? 'Brouillon · <a href="?piece=' + roomId + '&edit">Modifier</a> · <a href="?piece=' + roomId + '">Version publiée</a>'
        : 'Aucun brouillon enregistré · <a href="?piece=' + roomId + '&edit">Ouvrir l’éditeur</a>';
      document.body.appendChild(bar);
    }
  }).catch(function (e) {
    document.body.insertAdjacentHTML('beforeend',
      '<pre style="position:fixed;inset:20px;color:#f88;white-space:pre-wrap">Erreur de chargement : ' + e + '\n\n' +
      'Ouvre le jeu via un serveur (GitHub Pages ou « python -m http.server »), pas en double-cliquant sur index.html.</pre>');
    console.error(e);
  });
});
