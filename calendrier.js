(() => {
  'use strict';

  const EVENEMENTS = [
    { titre: 'Journée du club (exemple)', debut: '2027-01-09', fin: '', heure: '14H00', lieu: 'Piscine municipale', categorie: 'animation', page: 'article-2-journee-du-club-exemple.html' },
    { titre: 'Réunion des parents (exemple)', debut: '2027-01-23', fin: '', heure: '19H00', lieu: 'Salle du club', categorie: 'reunion', page: '' },
    { titre: 'Compétition régionale (exemple)', debut: '2027-02-14', fin: '', heure: '', lieu: 'Ville', categorie: 'competition', page: 'article-3-competition-regionale-exemple.html' },
    { titre: 'Stage de printemps (exemple)', debut: '2027-02-22', fin: '2027-02-26', heure: '', lieu: 'Piscine municipale', categorie: 'stage', page: '' },
  ];
  const CATEGORIES = { competition: 'Compétition', stage: 'Stage', animation: 'Animation', reunion: 'Réunion' };
  const NOMS_MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const CLE = 'evt-';

  const evenements = () => {
    const c = window.Essai.lire().calendrier?.champs;
    let liste = EVENEMENTS.map((e) => ({ ...e }));
    if (c && Array.isArray(c[`${CLE}titre[]`])) {
      const champ = (nom, i) => (c[`${CLE}${nom}[]`] || [])[i] || '';
      liste = c[`${CLE}titre[]`].map((titre, i) => ({ titre: titre.trim(), debut: champ('debut', i), fin: champ('fin', i), heure: champ('heure', i).trim(), lieu: champ('lieu', i).trim(), categorie: champ('categorie', i) || 'competition', page: champ('page', i) }))
        .filter((e) => e.titre && /^\d{4}-\d{2}-\d{2}$/.test(e.debut));
    }
    liste.forEach((e) => { if (e.fin && e.fin < e.debut) e.fin = ''; });
    liste.forEach((e) => {
      const a = e.page ? window.Essai.articlePage(e.page) : null;
      if (!a) return;
      if (a.titreBase && window.Essai.norm(e.titre) === window.Essai.norm(a.titreBase)) e.titre = a.titre;
      if (!a.visible) e.pageRetiree = true;
    });
    liste.sort((a, b) => a.debut.localeCompare(b.debut) || a.titre.localeCompare(b.titre, 'fr'));
    liste.forEach((e, i) => { e.id = `evt-${e.debut}-${i}`; });
    return liste;
  };

  const date = (iso) => { const [a, m, j] = iso.split('-').map(Number); return new Date(a, m - 1, j); };
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const jourCourt = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: '2-digit', month: 'short' });
  const jourLong = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const libelleDate = (e) => {
    const annee = date(e.fin || e.debut).getFullYear();
    const texte = e.fin && e.fin !== e.debut ? `du ${jourCourt.format(date(e.debut))} au ${jourCourt.format(date(e.fin))} ${annee}` : `${jourCourt.format(date(e.debut))} ${annee}`;
    return e.heure ? `${texte} à ${e.heure}` : texte;
  };
  const echapper = (s) => window.Essai.echapper(s);
  const jourSemaine = new Intl.DateTimeFormat('fr-FR', { weekday: 'short' });
  const MOIS_COURTS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  const pastilleDate = (e) => {
    const d = date(e.debut);
    const f = e.fin && e.fin !== e.debut ? date(e.fin) : null;
    return `<div class="cal-date" aria-hidden="true"><span class="cal-date-sem">${echapper(jourSemaine.format(d))}</span><span class="cal-date-jour">${d.getDate()}</span><span class="cal-date-mois">${MOIS_COURTS[d.getMonth()]}</span>${f ? `<span class="cal-date-fin">au ${f.getDate()} ${MOIS_COURTS[f.getMonth()]}</span>` : ''}</div>`;
  };

  const protegerIcs = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  const plier = (ligne) => {
    const encodeur = new TextEncoder();
    if (encodeur.encode(ligne).length <= 75) return ligne;
    const morceaux = [];
    let courant = '';
    [...ligne].forEach((c) => { if (encodeur.encode(courant + c).length > (morceaux.length ? 74 : 75)) { morceaux.push(courant); courant = c; } else courant += c; });
    morceaux.push(courant);
    return morceaux.map((m, i) => (i ? ' ' : '') + m).join('\r\n');
  };
  const jourIcs = (d) => iso(d).replace(/-/g, '');
  const fichierIcs = (liste) => {
    const maintenant = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const lignes = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Club de natation//Maquette du site//FR', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Club de natation'];
    liste.forEach((e) => {
      const fin = date(e.fin || e.debut);
      fin.setDate(fin.getDate() + 1);
      lignes.push('BEGIN:VEVENT', `UID:${e.id}@club.example`, `DTSTAMP:${maintenant}`, `DTSTART;VALUE=DATE:${jourIcs(date(e.debut))}`, `DTEND;VALUE=DATE:${jourIcs(fin)}`, `SUMMARY:${protegerIcs(e.titre)}`);
      if (e.lieu) lignes.push(`LOCATION:${protegerIcs(e.lieu)}`);
      lignes.push(`DESCRIPTION:${protegerIcs([CATEGORIES[e.categorie] || '', e.heure ? `À ${e.heure}` : ''].filter(Boolean).join(' · ') || 'Club de natation')}`, `CATEGORIES:${protegerIcs(CATEGORIES[e.categorie] || 'Club')}`, 'END:VEVENT');
    });
    lignes.push('END:VCALENDAR');
    return lignes.map(plier).join('\r\n') + '\r\n';
  };
  const telecharger = (nom, liste) => {
    const lien = document.createElement('a');
    lien.href = URL.createObjectURL(new Blob([fichierIcs(liste)], { type: 'text/calendar;charset=utf-8' }));
    lien.download = nom;
    document.body.append(lien);
    lien.click();
    lien.remove();
    setTimeout(() => URL.revokeObjectURL(lien.href), 1000);
  };
  const identifiantFichier = (e) => `${e.titre.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50)}`;

  const page = document.querySelector('[data-calendrier]');
  if (page) {
    const tous = evenements();
    const grille = page.querySelector('[data-grille]');
    const liste = page.querySelector('[data-liste]');
    const titre = page.querySelector('[data-mois-titre]');
    const annonce = page.querySelector('[data-annonce]');
    const prec = page.querySelector('[data-mois-prec]');
    const suiv = page.querySelector('[data-mois-suiv]');
    const aujourdhui = iso(new Date());
    let categorie = '';
    const demande = /^(\d{4})-(\d{2})$/.exec(new URLSearchParams(location.search).get('mois') || '');
    const premier = tous.find((e) => (e.fin || e.debut) >= aujourdhui) || tous[tous.length - 1];
    let mois = demande ? new Date(Number(demande[1]), Number(demande[2]) - 1, 1) : (premier ? new Date(date(premier.debut).getFullYear(), date(premier.debut).getMonth(), 1) : new Date());

    const visibles = () => tous.filter((e) => !categorie || e.categorie === categorie);
    const duMois = (liste_) => {
      const debutMois = iso(mois);
      const finMois = iso(new Date(mois.getFullYear(), mois.getMonth() + 1, 0));
      return liste_.filter((e) => e.debut <= finMois && (e.fin || e.debut) >= debutMois);
    };
    const lien = (e) => (e.page && !e.pageRetiree ? `<a class="cal-titre" href="${echapper(e.page)}">${echapper(e.titre)}</a>` : `<span class="cal-titre">${echapper(e.titre)}</span>`);

    const dessiner = () => {
      const annee = mois.getFullYear();
      const m = mois.getMonth();
      titre.textContent = `${NOMS_MOIS[m][0].toUpperCase()}${NOMS_MOIS[m].slice(1)} ${annee}`;
      const evts = visibles();
      const decalage = (new Date(annee, m, 1).getDay() + 6) % 7;
      const nbJours = new Date(annee, m + 1, 0).getDate();
      const semaines = Math.ceil((decalage + nbJours) / 7);
      let html = '<thead><tr>' + ['lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.', 'dim.'].map((j, i) => `<th scope="col"><abbr title="${['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'][i]}">${j}</abbr></th>`).join('') + '</tr></thead><tbody>';
      for (let s = 0; s < semaines; s += 1) {
        html += '<tr>';
        for (let j = 0; j < 7; j += 1) {
          const n = s * 7 + j - decalage + 1;
          if (n < 1 || n > nbJours) { html += '<td class="cal-vide"></td>'; continue; }
          const d = iso(new Date(annee, m, n));
          const du = evts.filter((e) => e.debut <= d && (e.fin || e.debut) >= d);
          const contenu = du.map((e) => {
            const suite = e.debut < d;
            const encore = (e.fin || e.debut) > d;
            const titreVu = !suite || j === 0;
            const classes = ['cal-evt', `cal-${e.categorie}`, suite && 'cal-suite', encore && 'cal-encore'].filter(Boolean).join(' ');
            return `<a class="${classes}" href="#${e.id}"><span class="cal-evt-texte${titreVu ? '' : ' cal-fantome'}"${titreVu ? '' : ' aria-hidden="true"'}>${echapper(e.titre)}</span><span class="sr">${titreVu ? ' ' : `${echapper(e.titre)} `}(${echapper(CATEGORIES[e.categorie] || '')}${suite ? ', suite' : ''})</span></a>`;
          }).join('');
          const classes = [d === aujourdhui && 'cal-auj', du.length && 'cal-avec'].filter(Boolean).join(' ');
          html += `<td${classes ? ` class="${classes}"` : ''}${d === aujourdhui ? ' aria-current="date"' : ''}><span class="cal-jour"><span class="sr">${jourLong.format(new Date(annee, m, n))}</span><span aria-hidden="true">${n}</span></span>${contenu}</td>`;
        }
        html += '</tr>';
      }
      grille.innerHTML = html + '</tbody>';
      const duMoisListe = duMois(evts);
      liste.innerHTML = duMoisListe.length ? duMoisListe.map((e) => `<li class="cal-carte cal-carte-date cat-${e.categorie}" id="${e.id}">
        ${pastilleDate(e)}
        <div class="cal-corps">
          <p class="cal-quand"><time datetime="${e.debut}">${echapper(libelleDate(e))}</time><span class="puce">${echapper(CATEGORIES[e.categorie] || '')}</span></p>
          <h3>${lien(e)}</h3>
          ${e.lieu ? `<p class="cal-lieu">${echapper(e.lieu)}</p>` : ''}
          <p><button class="bouton bouton-ligne bouton-petit" type="button" data-ics="${e.id}">Ajouter à mon agenda<span class="sr"> : ${echapper(e.titre)} (fichier .ics)</span></button></p>
        </div>
      </li>`).join('') : '<li class="cal-vide-mois">Aucun événement ce mois-ci.</li>';
      annonce.textContent = `${titre.textContent} : ${duMoisListe.length} événement${duMoisListe.length > 1 ? 's' : ''}.`;
    };
    const aller = (delta) => { mois = new Date(mois.getFullYear(), mois.getMonth() + delta, 1); dessiner(); };
    prec.addEventListener('click', () => aller(-1));
    suiv.addEventListener('click', () => aller(1));
    page.querySelector('[data-aujourdhui]')?.addEventListener('click', () => { const d = new Date(); mois = new Date(d.getFullYear(), d.getMonth(), 1); dessiner(); });
    page.addEventListener('click', (e) => {
      const puce = e.target.closest('.filtre-boutons button');
      if (puce) { page.querySelectorAll('.filtre-boutons button').forEach((p) => p.setAttribute('aria-pressed', String(p === puce))); categorie = puce.dataset.val || ''; dessiner(); return; }
      const ics = e.target.closest('[data-ics]');
      if (ics) { const evt = tous.find((x) => x.id === ics.dataset.ics); telecharger(`${identifiantFichier(evt)}.ics`, [evt]); return; }
      if (e.target.closest('[data-ics-tout]')) telecharger('calendrier-club.ics', visibles());
    });
    dessiner();
    const ancre = location.hash && document.getElementById(location.hash.slice(1));
    if (ancre) ancre.scrollIntoView();
  }

  const agenda = document.querySelector('[data-agenda] .agenda');
  const essaiAgenda = window.Essai.lire();
  if (agenda && (essaiAgenda.calendrier || Object.keys(essaiAgenda.articles || {}).length || (essaiAgenda.articlesSupprimes || []).length)) {
    const liste = evenements();
    const parMois = new Map();
    liste.forEach((e) => { const cle = e.debut.slice(0, 7); if (!parMois.has(cle)) parMois.set(cle, []); parMois.get(cle).push(e); });
    agenda.innerHTML = [...parMois.entries()].map(([cle, evts]) => {
      const nom = NOMS_MOIS[Number(cle.slice(5)) - 1];
      return `<div class="mois" style="--n:${evts.length}"><h3 class="mois-titre">${nom[0].toUpperCase()}${nom.slice(1)}</h3><ul class="evenements">${evts.map((e) => {
        const corps = `<time class="evt-date" datetime="${e.debut}">${echapper(libelleDate(e))}</time><span class="evt-titre">${echapper(e.titre)}</span>`;
        return `<li class="evt">${e.page && !e.pageRetiree ? `<a class="lien-etire" href="${echapper(e.page)}">${corps}</a>` : `<span class="evt-sans-lien">${corps}</span>`}</li>`;
      }).join('')}</ul></div>`;
    }).join('') || '<p class="partie-vide">Aucun événement pour le moment.</p>';
  }

  document.querySelector('[data-ics-admin]')?.addEventListener('click', () => telecharger('calendrier-club.ics', evenements()));

  window.Calendrier = { evenements, fichierIcs, libelleDate, EVENEMENTS, CATEGORIES };
})();
