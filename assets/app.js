(function () {
  'use strict';
  var R = document.body.dataset.racine || '';
  var MOTS = window.MOTS || [];
  var norme = function (s) {
    return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, ' ');
  };
  var serre = function (s) { return norme(s).replace(/[^a-z0-9]/g, ''); };
  MOTS.forEach(function (m) { m.k = serre(m.m); m.n = norme(m.m); m.f = norme(m.d); });
  var lien = function (m) { return R + 'mots/' + m.s + '.html'; };

  function chercher(q) {
    var k = serre(q), n = norme(q).trim();
    if (!k) return [];
    return MOTS.map(function (m) {
      var p = 0;
      if (m.k === k) p = 100;
      else if (m.k.indexOf(k) === 0) p = 80;
      else if (m.n.split(/[ ,-]+/).some(function (x) { return x.indexOf(n) === 0; })) p = 70;
      else if (m.k.indexOf(k) > 0) p = 60;
      else if (n.length > 2 && (' ' + m.f).search(new RegExp('[^a-z0-9]' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))) >= 0) p = 20;
      return { m: m, p: p };
    }).filter(function (r) { return r.p; })
      .sort(function (a, b) { return b.p - a.p || a.m.k.localeCompare(b.m.k); })
      .map(function (r) { return r.m; });
  }

  document.querySelectorAll('.recherche').forEach(function (boite, i) {
    var champ = boite.querySelector('input'), liste = boite.querySelector('ul'), dit = boite.querySelector('.cache[aria-live]');
    var choix = [], actif = -1;
    function fermer() { liste.hidden = true; champ.setAttribute('aria-expanded', 'false'); champ.removeAttribute('aria-activedescendant'); actif = -1; }
    function viser(j) {
      actif = j;
      Array.prototype.forEach.call(liste.children, function (li, x) { li.setAttribute('aria-selected', x === j); });
      if (j >= 0) champ.setAttribute('aria-activedescendant', 'r' + i + '-' + j);
    }
    function montrer() {
      liste.textContent = '';
      if (!champ.value.trim()) { dit.textContent = ''; return fermer(); }
      var tous = chercher(champ.value);
      choix = tous.slice(0, 7);
      choix.forEach(function (m, j) {
        var li = document.createElement('li'), b = document.createElement('b'), s = document.createElement('span');
        li.id = 'r' + i + '-' + j; li.setAttribute('role', 'option');
        b.textContent = m.m; s.textContent = m.t; li.append(b, s);
        li.addEventListener('mousedown', function (e) { e.preventDefault(); });
        li.addEventListener('click', function () { location.href = lien(m); });
        liste.append(li);
      });
      if (!choix.length) {
        var v = document.createElement('li'); v.className = 'rien'; v.setAttribute('role', 'presentation');
        v.textContent = 'Aucun mot trouvé pour « ' + champ.value.trim() + ' ».'; liste.append(v);
      }
      dit.textContent = tous.length ? tous.length + ' résultat' + (tous.length > 1 ? 's' : '') : 'Aucun résultat';
      liste.hidden = false; champ.setAttribute('aria-expanded', 'true');
      viser(choix.length ? 0 : -1);
    }
    champ.addEventListener('input', montrer);
    champ.addEventListener('focus', function () { if (champ.value.trim()) montrer(); });
    champ.addEventListener('blur', fermer);
    champ.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { fermer(); return; }
      if (e.key === 'Enter') { e.preventDefault(); if (liste.hidden) montrer(); if (choix[actif]) location.href = lien(choix[actif]); return; }
      if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && choix.length && !liste.hidden) {
        e.preventDefault(); viser((actif + (e.key === 'ArrowDown' ? 1 : -1) + choix.length) % choix.length);
      }
    });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) {
      var c = document.querySelector('.recherche input'); if (c) { e.preventDefault(); c.focus(); }
    }
  });

  // Mode sombre : le choix est garde d'une page a l'autre
  var lune = document.querySelector('.lune'), racine = document.documentElement;
  if (lune) {
    var lire = function () { try { return localStorage.getItem('theme') === 'sombre'; } catch (e) { return racine.classList.contains('sombre'); } };
    var peindre = function (nuit) {
      racine.classList.toggle('sombre', nuit);
      var t = nuit ? 'Passer en mode clair' : 'Passer en mode sombre';
      lune.setAttribute('aria-label', t); lune.title = t;
    };
    peindre(lire()); lune.hidden = false;
    lune.addEventListener('click', function () {
      var nuit = !racine.classList.contains('sombre');
      try { localStorage.setItem('theme', nuit ? 'sombre' : 'clair'); } catch (e) { /* stockage bloque : le choix vaut pour cette page */ }
      peindre(nuit);
    });
    window.addEventListener('pageshow', function (e) { if (e.persisted) peindre(lire()); });
    window.addEventListener('storage', function (e) { if (e.key === 'theme') peindre(lire()); });
  }

  // Mot du jour et mot au hasard
  var jour = document.getElementById('jour');
  if (jour && MOTS.length) {
    var d = new Date(), rang = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
    var poser = function (m) {
      var a = jour.querySelector('.mot a'); a.textContent = m.m; a.href = lien(m);
      jour.querySelector('.api').textContent = '[' + m.a + ']';
      jour.querySelector('.cat').textContent = m.c;
      jour.querySelector('.def').textContent = m.t;
      jour.querySelector('.btn').href = lien(m);
    };
    poser(MOTS[(rang * 47) % MOTS.length]);
  }
  document.querySelectorAll('[data-hasard]').forEach(function (b) {
    b.hidden = false;
    b.addEventListener('click', function () { location.href = lien(MOTS[Math.floor(Math.random() * MOTS.length)]); });
  });

  // Filtres du dictionnaire
  var filtres = document.querySelector('.filtres');
  if (filtres) {
    filtres.hidden = false;
    filtres.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      filtres.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      var f = b.dataset.f, total = 0;
      document.querySelectorAll('.lettre').forEach(function (sec) {
        var vus = 0;
        sec.querySelectorAll('li').forEach(function (li) {
          var ok = !f || li.dataset.f.split('|').indexOf(f) >= 0; li.hidden = !ok; vus += ok;
        });
        sec.hidden = !vus; total += vus;
      });
      document.querySelector('.compte').textContent = total + ' mot' + (total > 1 ? 's' : '');
    });
  }

  // Prononciation par synthese vocale
  var son = document.querySelector('[data-son]');
  if (son && 'speechSynthesis' in window) {
    var voix = function () {
      var l = son.dataset.lang;
      return speechSynthesis.getVoices().filter(function (v) { return v.lang.toLowerCase().indexOf(l) === 0; })[0];
    };
    var verifier = function () { son.hidden = !voix(); };
    verifier(); speechSynthesis.addEventListener('voiceschanged', verifier);
    son.addEventListener('click', function () {
      var u = new SpeechSynthesisUtterance(son.dataset.son), v = voix();
      u.voice = v; u.lang = v.lang; u.rate = .85; speechSynthesis.cancel(); speechSynthesis.speak(u);
    });
  }

  // Citation
  var cite = document.getElementById('citation');
  if (cite) {
    var url = location.href.split('#')[0].split('?')[0];
    cite.textContent = cite.textContent.trim() + ' ' + (location.protocol === 'file:' ? '' : url + ' ') +
      '(consulté le ' + new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) + ').';
    var btn = document.getElementById('copier');
    btn.hidden = !navigator.clipboard;
    btn.addEventListener('click', function () {
      navigator.clipboard.writeText(cite.textContent).then(function () { btn.textContent = 'Citation copiée'; },
        function () { btn.textContent = 'Copie impossible : sélectionnez le texte'; });
      setTimeout(function () { btn.textContent = 'Copier la citation'; }, 2500);
    });
  }
})();
