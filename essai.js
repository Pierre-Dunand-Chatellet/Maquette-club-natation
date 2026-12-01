(() => {
  'use strict';

  const CLE = 'club-essai';
  const CLE_THEME = 'club-theme';
  const FICHIER = decodeURIComponent(location.pathname.split('/').pop() || '') || 'index.html';
  const EST_ADMIN = FICHIER.startsWith('admin');
  const SUITE = ' | Club de natation';

  const lire = () => { try { return JSON.parse(localStorage.getItem(CLE)) || {}; } catch (erreur) { return {}; } };
  const ecrire = (essai) => { try { localStorage.setItem(CLE, JSON.stringify(essai)); return true; } catch (erreur) { return false; } };
  const modifier = (fonction) => { const essai = lire(); fonction(essai); return ecrire(essai); };
  const contenu = (v) => (Array.isArray(v) ? v.length > 0 : v && typeof v === 'object' ? Object.keys(v).length > 0 : Boolean(v));
  const plein = (essai) => Object.values(essai).some(contenu);
  const aUnTheme = () => { try { return Boolean(JSON.parse(localStorage.getItem(CLE_THEME))?.css); } catch (erreur) { return false; } };

  const echapper = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s).replace(/[\s  ]+/g, ' ').trim().toLowerCase();
  const premierTexte = (el) => [...el.childNodes].find((n) => n.nodeType === 3 && n.nodeValue.trim());
  const identifiant = () => `a${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
  const adresseSure = (a) => (/^(javascript|data|vbscript):/i.test(String(a).replace(/[\u0000- ]/g, '')) ? '#' : String(a).trim());
  const nettoyer = (html) => {
    const t = document.createElement('template');
    t.innerHTML = html;
    t.content.querySelectorAll('script, style, iframe, object, embed, link, meta, form').forEach((n) => n.remove());
    t.content.querySelectorAll('*').forEach((n) => [...n.attributes].forEach((a) => {
      if (/^on/i.test(a.name) || /^\s*javascript:/i.test(a.value)) n.removeAttribute(a.name);
    }));
    return t.innerHTML;
  };
  const brut = (s) => String(s).replace(/[\s  ]+/g, '').toLowerCase();
  const vraiTexte = (html) => { const t = document.createElement('template'); t.innerHTML = html; return brut(t.content.textContent); };
  const ICONE_FLECHE = '<svg class="i" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true" focusable="false"><path d="M221.66,133.66l-72,72a8,8,0,0,1-11.32-11.32L196.69,136H40a8,8,0,0,1,0-16H196.69L138.34,61.66a8,8,0,0,1,11.32-11.32l72,72A8,8,0,0,1,221.66,133.66Z"/></svg>';

  const STYLES = { fond: 'aucun', texte: 'gauche', largeur: 'normale', espace: 'normal', appareil: 'tous' };
  const styler = (el, valeur) => Object.entries(STYLES).forEach(([propriete, defaut]) => {
    const v = valeur(propriete);
    if (v && v !== defaut) el.setAttribute(`data-ps-${propriete}`, v); else el.removeAttribute(`data-ps-${propriete}`);
  });

  const poserChamp = (el, champs) => {
    const [nom, attribut] = el.dataset.champ.split('@');
    const liste = /^(.+)\[(\d+)\]$/.exec(nom);
    const valeur = liste ? (champs[`${liste[1]}[]`] || [])[Number(liste[2])] : champs[nom];
    if (typeof valeur !== 'string') return;
    if (attribut) {
      const posee = /^(href|src|action|formaction)$/i.test(attribut) ? adresseSure(valeur) : valeur;
      if (el.getAttribute(attribut) !== posee) el.setAttribute(attribut, posee);
      return;
    }
    const noeud = premierTexte(el);
    const entier = el.hasAttribute('data-mots') || el.hasAttribute('data-tout');
    const actuel = entier ? el.textContent : (noeud ? noeud.nodeValue : el.textContent);
    if (norm(actuel) === norm(valeur)) return;
    if (el.hasAttribute('data-mots')) {
      const [premier, ...reste] = valeur.trim().split(/\s+/);
      el.innerHTML = `<span>${echapper(premier || '')}</span>${reste.length ? ` <span>${echapper(reste.join(' '))}</span>` : ''}`;
    } else if (noeud && !entier) {
      noeud.nodeValue = valeur + (/\s$/.test(noeud.nodeValue) ? ' ' : '');
    } else {
      el.textContent = valeur;
    }
    if (nom === 'titre-page') document.title = valeur + SUITE;
  };

  const APRES_RICHE = {
    etapes: (el) => {
      const p = el.querySelector(':scope > p:not(.alerte)');
      if (p) p.classList.add('bonjour');
      el.querySelectorAll(':scope > ol').forEach((ol) => { ol.classList.add('etapes'); ol.querySelectorAll(':scope > li').forEach((li) => { if (!li.querySelector('p')) li.innerHTML = `<p>${li.innerHTML}</p>`; }); });
    },
  };
  const poserRiche = (el, champs) => {
    const valeur = champs[el.dataset.riche];
    if (typeof valeur !== 'string') return;
    const html = nettoyer(valeur);
    const titre = el.hasAttribute('data-riche-tout') ? null : el.querySelector(':scope > h1, :scope > h2, :scope > h3');
    const fin = el.dataset.richeFin ? el.querySelector(`:scope > ${el.dataset.richeFin}`) : null;
    const anciens = [];
    if (titre) { for (let n = titre.nextSibling; n && n !== fin; n = n.nextSibling) anciens.push(n); } else { anciens.push(...el.childNodes); }
    const avant = brut(anciens.map((n) => n.textContent).join(' '));
    if (avant && avant === vraiTexte(html)) return;
    const modele = document.createElement('template');
    modele.innerHTML = html;
    anciens.forEach((n) => n.remove());
    if (titre) titre.after(...modele.content.childNodes); else if (fin) fin.before(...modele.content.childNodes); else el.append(modele.content);
    if (el.classList.contains('intro-page')) el.hidden = !vraiTexte(html);
    APRES_RICHE[el.dataset.riche]?.(el);
  };

  const poserTuiles = (nav, champs) => {
    const titres = champs['acces-titre[]'];
    if (!Array.isArray(titres)) return;
    const aides = champs['acces-aide[]'] || [];
    const cibles = champs['acces-cible[]'] || [];
    const existantes = [...nav.querySelectorAll(':scope > a.acces-lien')];
    const modele = existantes[existantes.length - 1];
    const reste = existantes.map((el) => ({ el, titre: norm(el.querySelector('[data-slot="titre"]').textContent) }));
    const suite = titres.map((titre, i) => {
      const pris = reste.findIndex((t) => t.titre === norm(titre));
      const el = pris >= 0 ? reste.splice(pris, 1)[0].el : modele.cloneNode(true);
      el.querySelector('[data-slot="titre"]').textContent = titre;
      el.querySelector('[data-slot="aide"]').textContent = aides[i] || '';
      el.classList.toggle('acces-principal', i === 0);
      el.removeAttribute('data-champ');
      if (cibles[i]) { el.href = adresseSure(cibles[i]); el.classList.remove('acces-vide'); el.removeAttribute('role'); el.removeAttribute('aria-disabled'); }
      else { el.removeAttribute('href'); el.classList.add('acces-vide'); el.setAttribute('role', 'link'); el.setAttribute('aria-disabled', 'true'); }
      return el;
    });
    nav.replaceChildren(...suite);
  };

  const ALBUMS = {
    "photos.html": {"titre": "Album d'exemple", "page": "photos.html", "photos": ["images/photo-exemple.svg", "images/photo-exemple.svg", "images/photo-exemple.svg", "images/photo-exemple.svg", "images/photo-exemple.svg", "images/photo-exemple.svg"]},
  };
  const enTete = (a, classes = 'titre-bloc') => (a.champs['partie-titre'] || a.champs['photos-titre'] || a.champs['docs-titre'] || a.champs['contact-titre']
    ? `<h2 class="${classes}">${echapper(a.champs['partie-titre'] || a.champs['photos-titre'] || a.champs['docs-titre'] || a.champs['contact-titre'])}</h2>` : '');
  const CORPS = {
    texte: (a) => `${enTete(a)}<div class="prose">${nettoyer(a.champs['partie-texte'] || '')}</div>`,
    image: (a) => (a.image
      ? `<figure class="partie-image"><img src="${a.image}" alt="${echapper(a.champs['image-alt'] || '')}" loading="lazy">${a.champs['image-legende'] ? `<figcaption>${echapper(a.champs['image-legende'])}</figcaption>` : ''}</figure>`
      : `<p class="partie-vide">Aucune image choisie.</p>`),
    photos: (a) => {
      const album = ALBUMS[a.champs['photos-album']];
      if (!album) return `${enTete(a)}<p class="partie-vide">Choisissez un album.</p>`;
      const vignettes = album.photos.slice(0, 8).map((src) => `<li><a href="${album.page}"><img src="${src}" alt="" loading="lazy"></a></li>`).join('');
      return `${enTete(a)}<ul class="galerie partie-galerie">${vignettes}</ul><p><a class="bouton bouton-ligne" href="${album.page}">Voir tout l'album${ICONE_FLECHE}</a></p>`;
    },
    documents: (a) => {
      const titres = [].concat(a.champs['doc-titre'] || []).filter(Boolean);
      return `${enTete(a)}<ul class="docs">${titres.map((t) => `<li><a class="doc" href="inscriptions.html" data-essai-fichier>${echapper(t)}</a></li>`).join('')}</ul>${titres.length ? '' : '<p class="partie-vide">Aucun document.</p>'}`;
    },
    bouton: (a) => {
      const adresse = a.champs['bouton-adresse'];
      const cible = adresse || a.champs['bouton-cible'];
      const externe = adresse ? ' target="_blank" rel="noopener"' : '';
      return cible ? `<p><a class="bouton bouton-plein" href="${echapper(adresseSure(cible))}"${externe}>${echapper(a.champs['bouton-texte'] || 'Bouton')}</a></p>`
        : `<p><span class="bouton bouton-plein acces-vide" aria-disabled="true">${echapper(a.champs['bouton-texte'] || 'Bouton')}</span></p>`;
    },
    contact: (a) => `${enTete(a)}<div class="succes" role="status" tabindex="-1" hidden><p>Maquette : rien n'est envoyé.</p></div>
      <form data-maquette novalidate>
        <div class="champ"><label for="${a.id}-nom">Nom <span class="etoile" aria-hidden="true">*</span></label><input id="${a.id}-nom" name="nom" type="text" required autocomplete="family-name" aria-describedby="e-${a.id}-nom"><p class="champ-erreur" id="e-${a.id}-nom" hidden></p></div>
        <div class="champ"><label for="${a.id}-mail">Adresse e-mail <span class="etoile" aria-hidden="true">*</span></label><input id="${a.id}-mail" name="mail" type="email" required autocomplete="email" inputmode="email" aria-describedby="e-${a.id}-mail"><p class="champ-erreur" id="e-${a.id}-mail" hidden></p></div>
        <div class="champ"><label for="${a.id}-msg">Message <span class="etoile" aria-hidden="true">*</span></label><textarea id="${a.id}-msg" name="message" rows="5" required aria-describedby="e-${a.id}-msg"></textarea><p class="champ-erreur" id="e-${a.id}-msg" hidden></p></div>
        <button class="bouton bouton-plein bouton-envoi" type="submit">${echapper(a.champs['contact-bouton'] || 'Envoyer')}</button>
      </form>`,
  };
  const rendrePartie = (a) => {
    const el = document.createElement('section');
    el.className = 'bloc conteneur partie-ajoutee';
    el.dataset.partie = a.id;
    el.dataset.type = a.type;
    el.innerHTML = CORPS[a.type](a);
    styler(el, (p) => a.style?.[p]);
    if (a.type === 'documents') el.querySelectorAll('[data-essai-fichier]').forEach((lien) => lien.addEventListener('click', (e) => e.preventDefault()));
    return el;
  };

  const poserDocuments = (ul, champs) => {
    const titres = champs['doc-titre[]'];
    if (!Array.isArray(titres)) return;
    const urls = champs['doc-url[]'] || [];
    const modele = ul.querySelector(':scope > li');
    ul.replaceChildren(...titres.map((titre, i) => {
      const li = modele.cloneNode(true);
      const lien = li.querySelector('a.doc');
      li.querySelector('a.doc > span:not(.sr)').textContent = titre;
      if (urls[i]) { lien.href = adresseSure(urls[i]); } else { lien.href = '#'; lien.removeAttribute('target'); lien.addEventListener('click', (e) => e.preventDefault()); }
      return li;
    }));
  };
  const poserEtapes = (ol, champs) => {
    const textes = champs['etape-texte[]'];
    if (!Array.isArray(textes)) return;
    const items = [...ol.children];
    while (items.length > textes.length) items.pop().remove();
    while (items.length < textes.length) {
      const li = items[items.length - 1].cloneNode(true);
      li.className = '';
      li.removeAttribute('aria-current');
      li.removeAttribute('data-champ');
      li.querySelector('.parcours-texte').removeAttribute('data-champ');
      li.querySelector('.parcours-marque').textContent = String(items.length + 1);
      li.querySelector('.parcours-texte .sr').textContent = ' (à venir)';
      ol.append(li);
      items.push(li);
    }
    items.forEach((li, i) => { const noeud = premierTexte(li.querySelector('.parcours-texte')); if (noeud) noeud.nodeValue = textes[i]; });
  };
  const poserChampsCompte = (form, champs) => {
    const libelles = champs['champ-libelle[]'];
    if (!Array.isArray(libelles)) return;
    const types = champs['champ-type[]'] || [];
    const obligatoires = champs['champ-obligatoire[]'] || [];
    const anciens = [...form.querySelectorAll(':scope > .champ')];
    const pris = new Set();
    let mail = '';
    const html = libelles.map((libelle, i) => {
      const texte = libelle.trim() || `Champ ${i + 1}`;
      const type = ['text', 'email', 'tel', 'date'].includes(types[i]) ? types[i] : 'text';
      const obligatoire = obligatoires[i] !== 'non';
      const confirmation = type === 'email' && /^confirmation/i.test(texte) && mail;
      let nom = `compte-champ-${i + 1}`;
      if (norm(texte) === 'nom') nom = 'compte-nom';
      else if (norm(texte) === 'prénom') nom = 'compte-prenom';
      else if (confirmation) nom = 'compte-conf-email';
      else if (type === 'email' && !mail) nom = 'compte-email';
      if (pris.has(nom)) nom = `compte-champ-${i + 1}`;
      pris.add(nom);
      if (nom === 'compte-email') mail = nom;
      const auto = { 'compte-nom': 'family-name', 'compte-prenom': 'given-name', 'compte-email': 'email' }[nom] || 'off';
      const mode = type === 'email' ? ' inputmode="email" spellcheck="false"' : type === 'tel' ? ' inputmode="tel"' : '';
      return `<div class="champ">
          <label for="${nom}">${echapper(texte)}${obligatoire ? ' <span class="etoile" aria-hidden="true">*</span>' : ''}</label>
          <input id="${nom}" name="${nom}" type="${type}"${obligatoire ? ' required' : ''} autocomplete="${auto}"${mode}${confirmation ? ` data-egal-a="${mail}"` : ''} aria-describedby="e-${nom}">
          <p class="champ-erreur" id="e-${nom}" hidden></p>
        </div>`;
    }).join('');
    (anciens[0] || form.querySelector('.note-champs')).insertAdjacentHTML('beforebegin', html);
    anciens.forEach((el) => el.remove());
  };

  const appliquerPage = (etat) => {
    const champs = etat.champs || {};
    const principal = document.querySelector('main');
    principal.querySelectorAll('[data-champ]').forEach((el) => poserChamp(el, champs));
    principal.querySelectorAll('[data-riche]').forEach((el) => poserRiche(el, champs));
    const tuiles = principal.querySelector('[data-liste="acces"]');
    if (tuiles) poserTuiles(tuiles, champs);
    const docs = principal.querySelector('[data-liste="docs"]');
    if (docs) poserDocuments(docs, champs);
    const etapes = principal.querySelector('[data-liste="etapes"]');
    if (etapes) poserEtapes(etapes, champs);
    const compte = principal.querySelector('form[data-champs-compte]');
    if (compte) poserChampsCompte(compte, champs);
    if (typeof champs['titre-page'] === 'string' && champs['titre-page'].trim() && !principal.querySelector('[data-champ="titre-page"]')) document.title = champs['titre-page'].trim() + SUITE;
    principal.querySelectorAll(':scope [data-partie]').forEach((el) => {
      const cle = el.dataset.partie;
      el.classList.toggle('essai-cache', champs[`afficher-${cle}`] === false);
      styler(el, (p) => champs[`style-${p}-${cle}`]);
    });
    const ajoutees = new Map((etat.ajoutees || []).map((a) => [a.id, rendrePartie(a)]));
    ajoutees.forEach((el) => principal.append(el));
    if (Array.isArray(etat.ordre)) {
      const parties = new Map([...principal.querySelectorAll(':scope > [data-partie]')].map((el) => [el.dataset.partie, el]));
      etat.ordre.forEach((cle) => { const el = parties.get(cle); if (el) principal.append(el); });
    }
    principal.querySelectorAll(':scope > .partie-ajoutee').forEach((el) => { el.classList.toggle('essai-cache', etat.masquees?.includes(el.dataset.partie) === true); });
    document.dispatchEvent(new CustomEvent('essai:page'));
  };

  const menu = () => document.querySelector('#menu .menu-liens');
  const groupes = () => [...document.querySelectorAll('#menu .menu-liens > li > details.menu-groupe')];
  const nomGroupe = (g) => norm(premierTexte(g.querySelector('summary'))?.nodeValue || '');
  const sansGroupeVide = () => {
    document.querySelectorAll('#menu .menu-saison').forEach((s) => { if (!s.querySelector('.sous-saison li')) s.closest('li').remove(); });
    groupes().forEach((g) => { if (!g.querySelector('.sous li')) g.closest('li').remove(); });
  };
  const rendreInerte = (a) => {
    a.removeAttribute('href'); a.removeAttribute('target');
    a.setAttribute('role', 'link'); a.setAttribute('aria-disabled', 'true');
    a.classList.add('lien-inerte');
  };
  const SELECTEURS = { 'lien:records': 'a[href*="example.com/records"]', 'lien:boutique': 'a[href*="example.com/boutique"]' };
  const PAGES_PHOTOS = ['photos'].map((p) => `${p}.html`);
  const estSupprimee = (essai, fichier) => (essai.supprimees || []).includes(fichier) || ((essai.supprimees || []).includes('groupe:photos') && PAGES_PHOTOS.includes(fichier));
  const retirer = (cle) => {
    const choisis = cle === 'groupe:photos' ? PAGES_PHOTOS.map((p) => `a[href="${p}"]`)
      : [SELECTEURS[cle] || `a[href="${cle.startsWith('creee:') ? `page.html?p=${cle.slice(6)}` : cle}"]`];
    document.querySelectorAll(choisis.join(',')).forEach((a) => {
      const enMenu = a.closest('#menu .menu-liens, .pied-liens, .menu-compte');
      if (enMenu) { (a.closest('li') && !a.closest('.menu-compte') ? a.closest('li') : a).remove(); } else if (!EST_ADMIN) { rendreInerte(a); }
    });
  };
  const appliquerSuppressions = (essai) => {
    (essai.supprimees || []).forEach(retirer);
    sansGroupeVide();
  };

  const rangerDansLeMenu = (href, menuVoulu, nom, nouveau) => {
    const racine = menu();
    if (!racine) return;
    const existant = [...racine.querySelectorAll(`a[href="${href}"]`)][0];
    const li = existant ? existant.closest('li') : document.createElement('li');
    if (!existant) { const a = document.createElement('a'); a.href = href; li.append(a); }
    rangerLi(li, menuVoulu, nom, nouveau);
  };
  const rangerLi = (li, menuVoulu, nom, nouveau) => {
    const racine = menu();
    if (!racine) return;
    const lien = li.querySelector('a');
    const noeud = premierTexte(lien);
    if (nom && norm(noeud ? noeud.nodeValue : lien.textContent) !== norm(nom)) { if (noeud) noeud.nodeValue = nom; else lien.prepend(nom); }
    if (!menuVoulu || menuVoulu === 'Pas dans le menu') { li.remove(); sansGroupeVide(); return; }
    const compte = racine.querySelector(':scope > li.compte');
    let cible;
    if (menuVoulu === 'Barre du haut') { cible = racine; }
    else {
      const label = menuVoulu === '__nouveau__' ? (nouveau || 'Nouveau menu') : menuVoulu;
      let g = groupes().find((x) => nomGroupe(x) === norm(label));
      if (!g) {
        const gli = document.createElement('li');
        gli.innerHTML = `<details class="menu-groupe"><summary>${echapper(label)}<svg class="i" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true" focusable="false"><path d="M213.66,101.66l-80,80a8,8,0,0,1-11.32,0l-80-80A8,8,0,0,1,53.66,90.34L128,164.69l74.34-74.35a8,8,0,0,1,11.32,11.32Z"/></svg></summary><ul class="sous"></ul></details>`;
        racine.insertBefore(gli, compte);
        g = gli.querySelector('details');
      }
      cible = g.querySelector('.sous');
    }
    if (li.parentElement !== cible) { if (cible === racine) racine.insertBefore(li, compte); else cible.append(li); }
    sansGroupeVide();
  };
  const appliquerMenu = (essai) => {
    Object.entries(essai.pages || {}).forEach(([fichier, etat]) => {
      const c = etat.champs || {};
      if (c.menu === undefined && c['menu-nom'] === undefined) return;
      rangerDansLeMenu(fichier, c.menu, c['menu-nom'], c['menu-nouveau']);
    });
    Object.entries(essai.creees || {}).forEach(([slug, page]) => {
      if (page.etat === 'brouillon' || (essai.supprimees || []).includes(`creee:${slug}`)) return;
      rangerDansLeMenu(`page.html?p=${slug}`, page.menu, page.nom || page.titre, page.menuNouveau);
    });
  };

  const remplacerContenu = (titre, texte, boutons) => {
    const principal = document.querySelector('main');
    if (!principal) return;
    principal.innerHTML = `<section class="bandeau"><div class="conteneur"><h1>${echapper(titre)}</h1></div></section>
      <div class="conteneur contenu"><p class="note-maquette" role="note"><span>${texte}</span></p><p class="essai-actions">${boutons}</p></div>`;
    document.title = titre + SUITE;
  };
  const verifierPage = (essai) => {
    if (estSupprimee(essai, FICHIER)) {
      remplacerContenu('Page supprimée', 'Cette page a été supprimée dans l\'essai (administration > Pages). Rien n\'est supprimé sur le serveur.',
        '<a class="bouton bouton-plein" href="index.html">Retour à l\'accueil</a> <a class="bouton bouton-ligne" href="admin-pages.html">Rétablir dans l\'administration</a>');
      return true;
    }
    if (essai.pages?.[FICHIER]?.champs?.etat === 'brouillon') {
      remplacerContenu('Page en brouillon', 'Cette page est en brouillon dans l\'essai : les visiteurs ne la voient pas.',
        '<a class="bouton bouton-plein" href="index.html">Retour à l\'accueil</a> <a class="bouton bouton-ligne" href="admin-pages.html">Voir dans l\'administration</a>');
      return true;
    }
    return false;
  };

  const rendrePageCreee = (essai) => {
    const slug = new URLSearchParams(location.search).get('p');
    const page = slug && essai.creees?.[slug];
    if (!page || (essai.supprimees || []).includes(`creee:${slug}`)) {
      remplacerContenu('Page introuvable', 'Cette page n\'existe pas dans cet essai : elle n\'a pas été créée dans ce navigateur, ou elle a été supprimée.', '<a class="bouton bouton-plein" href="index.html">Retour à l\'accueil</a>');
      return;
    }
    if (page.etat === 'brouillon') {
      remplacerContenu('Page en brouillon', 'Cette page est en brouillon dans l\'essai : les visiteurs ne la voient pas.', '<a class="bouton bouton-plein" href="index.html">Retour à l\'accueil</a>');
      return;
    }
    document.title = page.titre + SUITE;
    document.querySelector('main h1').textContent = page.titre;
    const zone = document.querySelector('main .page-creee');
    const parties = new Map((page.ajoutees || []).map((a) => [a.id, a]));
    (page.ordre || [...parties.keys()]).forEach((id) => { const a = parties.get(id); if (a) zone.append(rendrePartie(a)); });
    if (!zone.children.length) zone.innerHTML = '<p class="partie-vide">Cette page n\'a pas encore de contenu.</p>';
  };

  const CIBLES = {
    accueil: 'index.html', inscriptions: 'inscriptions.html', connexion: 'connexion.html', 'creer-un-compte': 'creer-un-compte.html', profil: 'profil.html',
    articles: 'articles.html', actualites: 'categorie-actualites.html', 'en-ligne': 'categorie-en-ligne.html',
  };
  const poserValeur = (c, valeur) => {
    if (c.type === 'checkbox') c.checked = Boolean(valeur);
    else if (c.type === 'radio') c.checked = c.value === valeur;
    else if (c.type !== 'file') c.value = valeur;
  };
  const dansPartieAjoutee = (el) => Boolean(el.closest('.admin-partie[data-type]'));
  const listesDe = (racine) => [...racine.querySelectorAll('.admin-lignes')].filter((l) => l.querySelector(':scope > template') && !dansPartieAjoutee(l) === !dansPartieAjoutee(racine));
  const nomsDeListe = (liste) => [...new Set([...liste.querySelector(':scope > template').content.querySelectorAll('[name]')].map((c) => c.name))];
  const ajusterLignes = (liste, n) => {
    const modele = liste.querySelector(':scope > template');
    let lignes = [...liste.children].filter((l) => l.matches('[data-ligne]'));
    while (lignes.length > n) lignes.pop().remove();
    while (lignes.length < n) { const l = modele.content.firstElementChild.cloneNode(true); liste.insertBefore(l, modele); lignes = [...liste.children].filter((x) => x.matches('[data-ligne]')); }
  };
  const remplirControles = (racine, champs) => {
    listesDe(racine).forEach((liste) => {
      const noms = nomsDeListe(liste);
      const valeurs = champs[noms[0]];
      if (!Array.isArray(valeurs)) return;
      ajusterLignes(liste, valeurs.length);
      noms.forEach((nom) => [...liste.querySelectorAll(`[name="${nom}"]`)].forEach((c, i) => { if (champs[nom] && champs[nom][i] !== undefined) poserValeur(c, champs[nom][i]); }));
    });
    racine.querySelectorAll('[name]').forEach((c) => {
      if (dansPartieAjoutee(c) !== dansPartieAjoutee(racine) || c.closest('.admin-lignes') || c.name.endsWith('[]')) return;
      if (c.type === 'radio') { if (champs[c.name] !== undefined) c.checked = c.value === champs[c.name]; return; }
      if (champs[c.name] !== undefined) poserValeur(c, champs[c.name]);
    });
  };
  const lireControles = (racine) => {
    const champs = {};
    racine.querySelectorAll('[name]').forEach((c) => {
      if (c.type === 'file' || c.type === 'submit' || c.disabled) return;
      if (dansPartieAjoutee(c) !== dansPartieAjoutee(racine)) return;
      if (c.type === 'radio') { if (c.checked) champs[c.name] = c.value; return; }
      const valeur = c.type === 'checkbox' ? c.checked : c.value;
      if (c.name.endsWith('[]')) (champs[c.name] = champs[c.name] || []).push(valeur); else champs[c.name] = valeur;
    });
    listesDe(racine).forEach((liste) => nomsDeListe(liste).forEach((nom) => { champs[nom] = champs[nom] || []; }));
    return champs;
  };
  const cleDePartie = (p) => p.dataset.id || p.querySelector('[data-afficher]')?.name.replace(/^afficher-/, '');

  const lirePartie = (p) => {
    const champs = {};
    const style = {};
    p.querySelectorAll('[name]').forEach((c) => {
      if (c.type === 'file') return;
      const m = /^style-(\w+)\[\]$/.exec(c.name);
      if (m) { style[m[1]] = c.value; return; }
      const nom = c.name.replace(/\[\]$/, '');
      if (nom === 'doc-titre') (champs[nom] = champs[nom] || []).push(c.value); else champs[nom] = c.value;
    });
    return { id: p.dataset.id, type: p.dataset.type, champs, style, image: p.dataset.image || '' };
  };
  const remplirPartie = (p, a) => {
    p.dataset.id = a.id;
    const lignes = p.querySelector('.admin-lignes');
    if (lignes && Array.isArray(a.champs['doc-titre'])) ajusterLignes(lignes, a.champs['doc-titre'].length);
    p.querySelectorAll('[name]').forEach((c) => {
      if (c.type === 'file') return;
      const m = /^style-(\w+)\[\]$/.exec(c.name);
      if (m) { if (a.style?.[m[1]]) c.value = a.style[m[1]]; return; }
      const nom = c.name.replace(/\[\]$/, '');
      const v = a.champs[nom];
      if (nom === 'doc-titre') { const i = [...p.querySelectorAll('[name="doc-titre[]"]')].indexOf(c); if (Array.isArray(v) && v[i] !== undefined) c.value = v[i]; }
      else if (v !== undefined) c.value = v;
    });
    p.querySelectorAll('[data-style]').forEach((s) => { const apercu = s.closest('.admin-style')?.querySelector('.admin-style-apercu'); if (apercu) apercu.dataset[s.dataset.style] = s.value; });
    if (a.image) { p.dataset.image = a.image; const img = p.querySelector('[data-apercu] img'); if (img) { img.src = a.image; img.hidden = false; p.querySelector('[data-apercu] figcaption').textContent = 'Image actuelle'; } }
  };

  const miniature = (fichier, { max = 1000, carre = false, qualite = 0.8 } = {}) => new Promise((resolve) => {
    const image = new Image();
    const adresse = URL.createObjectURL(fichier);
    image.onload = () => {
      const cote = Math.min(image.naturalWidth, image.naturalHeight);
      const [sx, sy, sl, sh] = carre ? [(image.naturalWidth - cote) / 2, (image.naturalHeight - cote) / 2, cote, cote] : [0, 0, image.naturalWidth, image.naturalHeight];
      const echelle = Math.min(1, max / Math.max(sl, sh));
      const toile = document.createElement('canvas');
      toile.width = Math.round(sl * echelle);
      toile.height = Math.round(sh * echelle);
      toile.getContext('2d').drawImage(image, sx, sy, sl, sh, 0, 0, toile.width, toile.height);
      URL.revokeObjectURL(adresse);
      resolve(toile.toDataURL('image/jpeg', qualite));
    };
    image.onerror = () => { URL.revokeObjectURL(adresse); resolve(''); };
    image.src = adresse;
  });
  const enAttente = new Set();
  document.addEventListener('change', (e) => {
    const f = e.target;
    if (!f.matches?.('[data-apercu-image]') || !f.files?.[0]) return;
    const partie = f.closest('.admin-partie') || f.closest('form[data-article]');
    if (!partie) return;
    const travail = miniature(f.files[0]).then((url) => { partie.dataset.image = url; enAttente.delete(travail); });
    enAttente.add(travail);
  });

  const formPage = () => document.querySelector('form[data-page]');
  const cleEditeur = () => (/^admin-page-(.+)\.html$/.exec(FICHIER) || [])[1];
  const SIMPLES = {
    horaires: { fichier: 'horaires.html', titre: 'Horaires entraînements', menu: 'Saison 2026/27', aide: 'Le tableau des horaires est celui du club : on peut ajouter un texte au-dessus, des parties en dessous.' },
    contact: { fichier: 'contact.html', titre: 'Contact', menu: 'Pas dans le menu', aide: 'Le formulaire (on y choisit d\'écrire au bureau ou à l\'entraîneur) garde sa place : on peut ajouter un texte au-dessus, des parties en dessous.' },
    'mot-de-passe-oublie': { fichier: 'mot-de-passe-oublie.html', titre: 'Mot de passe oublié', menu: 'Pas dans le menu', aide: 'Le formulaire garde sa place : on peut ajouter un texte au-dessus, des parties en dessous.' },
    reglement: { fichier: 'reglement.html', titre: 'Règlement de la cotisation', menu: 'Pas dans le menu', aide: 'Le récapitulatif et les moyens de paiement gardent leur place : on peut ajouter un texte au-dessus, des parties en dessous.' },
    'mentions-legales': { fichier: 'mentions-legales.html', titre: 'Mentions Légales', menu: 'Pas dans le menu', intro: "<h2>Nature du site</h2><p>Ce site est une maquette de démonstration pour un club de natation fictif. Les noms, textes, dates et tarifs sont des exemples. Rien n'y est vendu et aucune inscription n'y est réellement enregistrée.</p><h2>Éditeur</h2><p>[Nom de l'association], association loi de 1901, [adresse du siège], [code postal] [Ville]. Numéro RNA : [à compléter]. Directeur ou directrice de la publication : [nom].</p><p>Contact : par le <a href=\"contact.html\">formulaire de contact</a>.</p><h2>Hébergeur</h2><p>[Nom de l'hébergeur], [adresse], [téléphone].</p><h2>Contenus et droit à l'image</h2><p>Les textes et les images du site appartiennent au club ou à leurs auteurs. Toute personne qui veut qu'une photo ou un nom soit retiré peut le demander par le formulaire de contact.</p><h2>Données personnelles</h2><p>Cette maquette ne collecte aucune donnée : les formulaires sont fictifs, rien n'est envoyé ni enregistré sur un serveur. Ce que l'on règle dans l'administration est gardé dans le navigateur de la personne seulement (stockage local).</p><p>Il n'y a ni cookie, ni outil de mesure d'audience, ni contenu chargé depuis un autre site.</p>", aide: "Le texte ci-dessous est celui de la maquette (éditeur, hébergeur, contenus, données). Pour un vrai site, le club devra y mettre ses propres informations (association, siège, président)." },
    'protection-des-donnees': { fichier: 'protection-des-donnees.html', titre: 'Protection des données', menu: 'Pas dans le menu', intro: "<h2>Responsable</h2><p>[Nom de l'association], représentée par son président ou sa présidente (voir les mentions légales).</p><h2>Données collectées</h2><p>Aucune dans cette maquette. Les formulaires (contact, inscription, connexion, règlement) sont fictifs : rien n'est envoyé et rien n'est enregistré sur un serveur. Ce que l'on règle dans l'administration est gardé dans le navigateur de la personne seulement (stockage local).</p><p>Il n'y a ni cookie, ni outil de mesure d'audience, ni contenu chargé depuis un autre site.</p><h2>Pour un vrai site</h2><p>Le club doit décrire les données réellement collectées (compte, inscription, licence, photos, paiement), leur durée de conservation et les droits de chaque personne (accès, rectification, effacement), avec la personne à contacter.</p>", aide: "Le texte ci-dessous est celui de la maquette (aucune donnée collectée). Pour un vrai site, le club devra décrire ses vrais traitements de données (comptes, inscriptions, photos, paiement)." },
  };
  const cleSimple = () => (cleEditeur() === 'simple' ? new URLSearchParams(location.search).get('p') : null);
  const fichierEdite = () => (cleSimple() ? SIMPLES[cleSimple()]?.fichier : CIBLES[cleEditeur()]);
  const preparerEditeurSimple = () => {
    const cfg = SIMPLES[cleSimple()];
    const form = formPage();
    if (!cfg || !form) return;
    form.querySelector('[name="titre-page"]').value = cfg.titre;
    form.querySelector('[name="menu"]').value = cfg.menu;
    form.querySelector('[name="menu-nom"]').value = cfg.titre;
    form.querySelector('[name="adresse"]').value = cfg.fichier;
    if (cfg.intro) form.querySelector('[name="intro"]').value = cfg.intro;
    document.querySelector('[data-statut]').textContent = `Modifier la page : ${cfg.titre}`;
    document.querySelector('.admin-aide.petit').textContent = cfg.aide;
    form.querySelector('.editeur-actions a[href="#"]').href = cfg.fichier;
    document.title = `Modifier la page : ${cfg.titre} | Administration${SUITE}`;
  };
  const creeeEditee = () => (cleEditeur() === 'nouvelle' ? new URLSearchParams(location.search).get('p') : null);

  const remplirEditeur = (essai) => {
    const form = formPage();
    if (!form) return;
    const cle = cleEditeur();
    const etat = cle === 'nouvelle' ? (creeeEditee() && essai.creees?.[creeeEditee()]) : essai.pages?.[fichierEdite()];
    if (!etat) return;
    const champs = etat.champs || {};
    remplirControles(form, champs);
    const liste = form.querySelector('.admin-parties[data-lignes]');
    (etat.ajoutees || []).forEach((a) => {
      let partie = liste.querySelector(`.admin-partie[data-id="${a.id}"]`);
      if (!partie) { partie = document.getElementById(`partie-${a.type}`).content.firstElementChild.cloneNode(true); liste.append(partie); }
      remplirPartie(partie, a);
    });
    if (Array.isArray(etat.ordre)) {
      const parties = new Map([...liste.querySelectorAll(':scope > .admin-partie')].map((p) => [cleDePartie(p), p]));
      etat.ordre.forEach((c) => { const p = parties.get(c); if (p) liste.append(p); });
    }
    if (cle === 'nouvelle' && creeeEditee()) {
      const titre = document.querySelector('[data-statut]');
      if (titre) titre.textContent = 'Modifier la page';
      form.querySelectorAll('[data-adresse]').forEach((a) => { a.readOnly = true; delete a.dataset.nouvelle; a.value = `page.html?p=${creeeEditee()}`; });
    }
    document.addEventListener('DOMContentLoaded', () => {
      form.querySelectorAll('[data-menu-select], [data-style]').forEach((c) => c.dispatchEvent(new Event('change', { bubbles: true })));
    });
  };

  const enregistrerPage = async (form, brouillon = false) => {
    await Promise.all([...enAttente]);
    const cle = cleEditeur();
    const liste = form.querySelector('.admin-parties[data-lignes]');
    const champs = lireControles(form);
    const parties = [...liste.querySelectorAll(':scope > .admin-partie')];
    const etat = { champs, ordre: parties.map(cleDePartie).filter(Boolean), ajoutees: parties.filter((p) => p.dataset.type).map((p) => { if (!p.dataset.id) p.dataset.id = identifiant(); return lirePartie(p); }) };
    etat.ordre = parties.map(cleDePartie).filter(Boolean);
    if (cle === 'nouvelle') {
      if (brouillon) champs.etat = 'brouillon';
      const adresse = (champs.adresse || '').replace(/\.html$/, '');
      const sansTitre = !(champs['titre-page'] || '').trim();
      let slug = creeeEditee() || (sansTitre ? '' : adresse.replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, ''));
      if (!slug && !brouillon) return { ok: false, message: 'Donnez un titre à la page : il sert à fabriquer son adresse.' };
      if (!slug) slug = `brouillon-${identifiant()}`;
      const titre = (champs['titre-page'] || '').trim() || 'Brouillon sans titre';
      const ok = modifier((essai) => {
        essai.creees = essai.creees || {};
        if (!creeeEditee() && essai.creees[slug]) { etat.erreurExiste = true; return; }
        essai.creees[slug] = { titre, menu: champs.menu === 'Pas dans le menu' ? '' : champs.menu, menuNouveau: champs['menu-nouveau'], nom: champs['menu-nom'] || titre, etat: champs.etat === 'brouillon' ? 'brouillon' : 'publiee', champs, ordre: etat.ordre, ajoutees: etat.ajoutees };
        if (essai.supprimees) essai.supprimees = essai.supprimees.filter((k) => k !== `creee:${slug}`);
      });
      if (etat.erreurExiste) return { ok: false, message: 'Une page de ce nom existe déjà dans l\'essai : changez le titre.' };
      if (ok && !creeeEditee()) {
        history.replaceState(null, '', `admin-page-nouvelle.html?p=${slug}`);
        document.querySelector('[data-statut]')?.replaceChildren('Modifier la page');
        form.querySelectorAll('[data-adresse]').forEach((a) => { a.readOnly = true; delete a.dataset.nouvelle; a.value = `page.html?p=${slug}`; });
      }
      return { ok, slug, lien: `page.html?p=${slug}`, message: ok ? 'Page enregistrée dans l\'essai (ce navigateur seulement).' : 'Ce navigateur ne permet pas de garder l\'essai.' };
    }
    const ok = modifier((essai) => { essai.pages = essai.pages || {}; essai.pages[fichierEdite()] = etat; });
    return { ok, lien: fichierEdite(), message: ok ? 'Modifications enregistrées dans l\'essai (ce navigateur seulement).' : 'Ce navigateur ne permet pas de garder l\'essai.' };
  };

  const bandeau = () => {
    document.querySelector('.bandeau-essai')?.remove();
    const essai = lire();
    const theme = aUnTheme();
    if (!plein(essai) && !theme) return;
    const reste = { ...essai }; delete reste.role;
    const quoi = [theme && 'le style', plein(reste) && 'des modifications', essai.role && `le rôle « ${libelleRole(roleDe(essai))} »`].filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' et $1');
    const rappel = document.createElement('p');
    rappel.className = 'bandeau-essai';
    rappel.setAttribute('role', 'status');
    rappel.innerHTML = `<span>Essai en cours dans ce navigateur : ${quoi}<span class="essai-detail"> (rien n'est enregistré sur le serveur)</span>.</span>`;
    const retour = document.createElement('button');
    retour.type = 'button';
    retour.textContent = 'Tout remettre comme le club';
    retour.addEventListener('click', () => {
      try { localStorage.removeItem(CLE); localStorage.removeItem(CLE_THEME); } catch (erreur) {}
      location.reload();
    });
    rappel.append(retour);
    document.body.prepend(rappel);
  };

  const supprimerPage = (cle) => modifier((e) => { e.supprimees = [...new Set([...(e.supprimees || []), cle])]; });
  const retablirPage = (cle) => modifier((e) => { e.supprimees = (e.supprimees || []).filter((k) => k !== cle); });
  const preparerListePages = (e) => {
    const zone = document.querySelector('[data-essai-pages]');
    if (!zone) return;
    const liste = zone.querySelector('[data-lignes]');
    const modele = document.getElementById('modele-page-creee');
    Object.entries(e.creees || {}).forEach(([slug, page]) => {
      const menuTexte = !page.menu ? 'Pas dans le menu' : page.menu === 'Barre du haut' ? 'Barre du haut' : `Menu « ${page.menu === '__nouveau__' ? page.menuNouveau : page.menu} »`;
      const nom = page.nom || page.titre;
      liste.insertAdjacentHTML('beforeend', modele.innerHTML.replaceAll('{{nom}}', echapper(nom)).replaceAll('{{slug}}', echapper(slug)).replaceAll('{{ou}}', echapper(menuTexte))
        .replaceAll('{{texte}}', echapper(`${nom} page créée dans l'essai ${menuTexte}`.toLowerCase())).replaceAll('{{place}}', page.menu ? 'menu' : 'hors').replaceAll('{{liens}}', 'le menu')
        .replaceAll('{{etat}}', page.etat === 'brouillon' ? 'Brouillon' : 'Publiée').replaceAll('{{etatclasse}}', page.etat === 'brouillon' ? 'brouillon' : 'publie'));
    });
    const modeleLien = document.getElementById('modele-lien-cree');
    Object.entries(e.liens?.crees || {}).forEach(([id, l]) => {
      const menuTexte = !l.menu || l.menu === 'Pas dans le menu' ? 'Pas dans le menu' : l.menu === 'Barre du haut' ? 'Barre du haut' : `Menu « ${l.menu === '__nouveau__' ? l['menu-nouveau'] : l.menu} »`;
      liste.insertAdjacentHTML('beforeend', modeleLien.innerHTML.replaceAll('{{nom}}', echapper(l['menu-nom'])).replaceAll('{{id}}', echapper(id)).replaceAll('{{ou}}', echapper(menuTexte))
        .replaceAll('{{texte}}', echapper(`${l['menu-nom']} lien créé dans l'essai ${menuTexte}`.toLowerCase())).replaceAll('{{place}}', l.menu && l.menu !== 'Pas dans le menu' ? 'menu' : 'hors'));
    });
    const bloc = zone.querySelector('[data-pages-supprimees]');
    const retirees = [];
    liste.querySelectorAll(':scope > [data-ligne]').forEach((ligne) => {
      if (!(e.supprimees || []).includes(ligne.dataset.cle)) return;
      ligne.hidden = true;
      retirees.push(ligne);
    });
    if (retirees.length) {
      const ul = bloc.querySelector('ul');
      retirees.forEach((ligne) => {
        const li = document.createElement('li');
        li.className = 'admin-ligne';
        li.innerHTML = `<span class="admin-menu-nom">${echapper(ligne.dataset.nom)}</span><button class="bouton bouton-ligne bouton-petit" type="button" data-retablir="${echapper(ligne.dataset.cle)}">Rétablir<span class="sr"> : ${echapper(ligne.dataset.nom)}</span></button>`;
        ul.append(li);
      });
      bloc.hidden = false;
      bloc.addEventListener('click', (ev) => {
        const b = ev.target.closest('[data-retablir]');
        if (!b) return;
        retablirPage(b.dataset.retablir);
        location.reload();
      });
    }
  };

  const lireMenu = (ul) => [...ul.children].filter((li) => li.matches('.admin-menu-entree')).map((li) => {
    const champ = li.querySelector(':scope > .admin-menu-tete input[name="menu-nom[]"]');
    const sous = li.querySelector(':scope > .admin-menu-sous');
    return { cle: li.dataset.cle, libelle: champ ? champ.value.trim() : li.dataset.nom, enfants: sous ? lireMenu(sous) : [] };
  });
  const enregistrerMenu = (form) => {
    const arbre = lireMenu(form.querySelector('.admin-menu'));
    const ok = modifier((e) => { e.menu = arbre; });
    return { ok, message: ok ? 'Ordre et noms du menu enregistrés dans l\'essai (ce navigateur seulement).' : 'Ce navigateur ne permet pas de garder l\'essai.' };
  };
  const remplirMenu = (ul, arbre) => {
    const parCle = new Map([...ul.children].filter((li) => li.matches('.admin-menu-entree')).map((li) => [li.dataset.cle, li]));
    arbre.forEach((n) => {
      const li = parCle.get(n.cle);
      if (!li) return;
      ul.append(li);
      const champ = li.querySelector(':scope > .admin-menu-tete input[name="menu-nom[]"]');
      if (champ && n.libelle) champ.value = n.libelle;
      const sous = li.querySelector(':scope > .admin-menu-sous');
      if (sous) remplirMenu(sous, n.enfants || []);
    });
  };
  const cleDuLi = (li) => {
    const lien = li.querySelector(':scope > a');
    if (lien) return lien.getAttribute('href') || '';
    const resume = li.querySelector(':scope > details > summary');
    return resume ? `groupe:${(premierTexte(resume)?.nodeValue || '').trim()}` : '';
  };
  const ordonnerMenu = (ul, noeuds) => {
    const rang = new Map(noeuds.map((n, i) => [n.cle, i]));
    const avantCompte = (rang.get('groupe:Compte') ?? 999) - 0.5;
    const lis = [...ul.children];
    lis.sort((a, b) => (rang.get(cleDuLi(a)) ?? avantCompte) - (rang.get(cleDuLi(b)) ?? avantCompte));
    const cles = lis.map(cleDuLi);
    ul.append(...lis);
    lis.forEach((li, i) => {
      const n = noeuds.find((x) => x.cle === cles[i]);
      if (!n) return;
      const cible = li.querySelector(':scope > a, :scope > details > summary');
      const texte = cible && premierTexte(cible);
      if (n.libelle && texte && norm(texte.nodeValue) !== norm(n.libelle)) texte.nodeValue = n.libelle;
      const sous = li.querySelector(':scope > details > .sous, :scope > details > .sous-saison');
      if (sous) ordonnerMenu(sous, n.enfants || []);
    });
  };

  const EXEMPLE = { prenom: 'Prénom', nom: 'Nom', email: 'prenom.nom@example.com', club: 'Club de natation', saison: '2026/2027', montant: '190,00 €', lien: '[lien du site]' };
  const SIGNATURE = '\n\nSportivement,\nLe {club}';
  const EMAILS = {
    'confirmation-compte': { titre: 'Confirmation de la création du compte', quand: 'Envoyé quand quelqu\'un crée un compte.',
      sujet: 'Bienvenue au {club}',
      corps: 'Bonjour {prenom},\n\nVotre compte sur le site du {club} est créé.\n\nProchaine étape : passer le test avec l\'entraîneur, puis remplir le formulaire en ligne et le formulaire FFN depuis votre profil : {lien}' + SIGNATURE },
    'dossier-verifie': { titre: 'Dossier vérifié : lien de règlement', quand: 'Envoyé quand le club a vérifié un dossier d\'inscription.',
      sujet: 'Votre dossier est vérifié : réglez votre cotisation {saison}',
      corps: 'Bonjour {prenom},\n\nVotre dossier d\'inscription est vérifié. Vous pouvez régler la cotisation de {montant} par carte bancaire avec ce lien sécurisé : {lien}\n\nVous pouvez aussi la régler par chèque ou en espèces auprès du club.' + SIGNATURE },
    'mot-de-passe': { titre: 'Mot de passe oublié', quand: 'Envoyé quand quelqu\'un demande à changer son mot de passe.',
      sujet: 'Choisissez un nouveau mot de passe',
      corps: 'Bonjour,\n\nVous avez demandé à changer votre mot de passe sur le site du {club}. Pour en choisir un nouveau, ouvrez ce lien : {lien}\n\nSi vous n\'êtes pas à l\'origine de cette demande, ignorez simplement ce message : votre mot de passe ne change pas.' + SIGNATURE },
    'rappel-reglement': { titre: 'Rappel de règlement', quand: 'Envoyé aux personnes dont la cotisation n\'est pas encore réglée.',
      sujet: 'Rappel : votre cotisation {saison}',
      corps: 'Bonjour {prenom},\n\nNous n\'avons pas encore reçu le règlement de votre cotisation ({montant}). Tant qu\'il n\'est pas reçu, l\'adhésion n\'est pas effective. Vous pouvez régler ici : {lien}\n\nSi vous avez déjà réglé, merci de ne pas tenir compte de ce message.' + SIGNATURE },
    'adhesion-effective': { titre: 'Adhésion effective', quand: 'Envoyé quand le règlement est reçu.',
      sujet: 'Votre adhésion {saison} est effective',
      corps: 'Bonjour {prenom},\n\nNous avons bien reçu votre règlement de {montant} : votre adhésion pour la saison {saison} est effective. Bonne saison !' + SIGNATURE },
  };
  const emailDe = (cle, essai = lire()) => ({ actif: true, ...EMAILS[cle], ...(essai.emails?.[cle] || {}) });
  const remplirMots = (texte, valeurs) => texte.replace(/\{(\w+)\}/g, (m, mot) => (mot in valeurs ? valeurs[mot] : m));
  const carteEmail = (m, valeurs) => {
    const v = { ...EXEMPLE, ...valeurs };
    const carte = document.createElement('div');
    carte.className = 'email-carte';
    [['À', v.email], ['Objet', remplirMots(m.sujet, v)]].forEach(([nom, valeur]) => {
      const p = document.createElement('p');
      p.className = 'email-ligne';
      const n = document.createElement('span');
      n.textContent = nom;
      p.append(n, ' ' + valeur);
      carte.append(p);
    });
    const corps = document.createElement('div');
    corps.className = 'email-corps';
    remplirMots(m.corps, v).split(/\n{2,}/).forEach((bloc) => {
      const p = document.createElement('p');
      bloc.split('\n').forEach((ligne, i) => { if (i) p.append(document.createElement('br')); p.append(ligne); });
      corps.append(p);
    });
    carte.append(corps);
    return carte;
  };
  const afficherEmail = (apres, cle, valeurs) => {
    document.querySelector('.email-apercu-public')?.remove();
    const m = emailDe(cle);
    const bloc = document.createElement('aside');
    bloc.className = 'email-apercu email-apercu-public';
    bloc.setAttribute('aria-label', 'Aperçu du message automatique');
    const note = document.createElement('p');
    note.className = 'email-note';
    note.textContent = m.actif ? 'Voici le message que le site enverrait (maquette : rien n\'est envoyé).' : 'Ce message automatique est désactivé (administration > E-mails) : le site n\'enverrait rien.';
    bloc.append(note);
    if (m.actif) bloc.append(carteEmail(m, valeurs));
    apres.after(bloc);
  };
  const preparerEmails = (essai) => {
    const form = document.querySelector('form[data-emails]');
    if (!form) return;
    form.querySelectorAll('[data-email]').forEach((bloc) => {
      const cle = bloc.dataset.email;
      const m = emailDe(cle, essai);
      bloc.querySelector(`[name="actif-${cle}"]`).checked = m.actif;
      bloc.querySelector(`[name="sujet-${cle}"]`).value = m.sujet;
      bloc.querySelector(`[name="corps-${cle}"]`).value = m.corps;
      const apercu = bloc.querySelector('[data-apercu-email]');
      const dessiner = () => apercu.replaceChildren(carteEmail({ sujet: bloc.querySelector(`[name="sujet-${cle}"]`).value, corps: bloc.querySelector(`[name="corps-${cle}"]`).value }, {}));
      dessiner();
      bloc.addEventListener('input', dessiner);
    });
    form.querySelector('[data-emails-reinit]')?.addEventListener('click', () => { modifier((e) => { delete e.emails; }); location.reload(); });
  };
  const enregistrerEmails = (form) => {
    const emails = {};
    form.querySelectorAll('[data-email]').forEach((bloc) => {
      const cle = bloc.dataset.email;
      emails[cle] = { actif: bloc.querySelector(`[name="actif-${cle}"]`).checked, sujet: bloc.querySelector(`[name="sujet-${cle}"]`).value, corps: bloc.querySelector(`[name="corps-${cle}"]`).value };
    });
    const ok = modifier((e) => { e.emails = emails; });
    return { ok, message: ok ? 'Messages enregistrés dans l\'essai (ce navigateur seulement). Rien n\'est envoyé.' : 'Ce navigateur ne permet pas de garder l\'essai.' };
  };

  const ROLES = [['president', 'Président'], ['bureau', 'Bureau'], ['ca', 'Conseil d\'administration'], ['officiel', 'Officiels'], ['parent', 'Parents'], ['nageur', 'Nageurs']];
  const DROITS = [['voir', 'Entrer dans l\'administration'], ['articles', 'Écrire et publier des articles'], ['pages', 'Modifier les pages et le menu'], ['calendrier', 'Gérer le calendrier'],
    ['photos', 'Envoyer des photos'], ['membres', 'Voir et valider les membres'], ['cotisations', 'Voir les cotisations et les règlements'], ['emails', 'Modifier les messages automatiques'],
    ['site', 'Changer les infos du site'], ['roles', 'Changer les droits des rôles']];
  const DROITS_DEFAUT = {
    bureau: ['voir', 'articles', 'calendrier', 'photos', 'membres', 'cotisations', 'emails'],
    ca: ['voir', 'articles', 'calendrier', 'photos', 'membres'],
    officiel: [], parent: [], nageur: [],
  };
  const roleDe = (essai = lire()) => (ROLES.some(([r]) => r === essai.role) ? essai.role : 'president');
  const peut = (role, droit, essai = lire()) => role === 'president' || (essai.droits?.[role]?.[droit] ?? (DROITS_DEFAUT[role] || []).includes(droit)) === true;
  const libelleRole = (r) => (ROLES.find(([cle]) => cle === r) || [])[1] || r;
  const droitDePage = (f) => (f === 'admin.html' ? 'voir' : f === 'admin-roles.html' ? 'roles' : f === 'admin-emails.html' ? 'emails' : /^admin-articles?\.html$/.test(f) ? 'articles'
    : f === 'admin-calendrier.html' ? 'calendrier' : f === 'admin-photos.html' ? 'photos' : f === 'admin-membres.html' ? 'membres' : f === 'admin-infos.html' ? 'site' : 'pages');
  const choisirRole = (role) => modifier((e) => { if (role === 'president') delete e.role; else e.role = role; });
  const appliquerRole = (essai) => {
    const role = roleDe(essai);
    if (!peut(role, 'voir', essai)) document.querySelectorAll('a[href="admin.html"]').forEach((a) => (a.closest('li') && !a.closest('.menu-compte') ? a.closest('li') : a).remove());
    if (!EST_ADMIN || role === 'president') return;
    const zone = document.querySelector('.conteneur.admin');
    if (!zone) return;
    document.querySelectorAll('.admin-onglets li, .admin-tuile').forEach((li) => {
      const href = li.querySelector('a')?.getAttribute('href') || '';
      if (/^admin(-.*)?\.html/.test(href) && !peut(role, droitDePage(href.split('?')[0]), essai)) li.remove();
    });
    const note = zone.querySelector('.note-maquette');
    const rappel = document.createElement('p');
    rappel.className = 'note-maquette';
    rappel.setAttribute('role', 'note');
    rappel.innerHTML = `<span>Essai : vous voyez l'administration en tant que <strong>${echapper(libelleRole(role))}</strong>. </span>`;
    const retour = document.createElement('button');
    retour.type = 'button';
    retour.className = 'bouton bouton-ligne bouton-petit';
    retour.textContent = 'Revenir au président';
    retour.addEventListener('click', () => { choisirRole('president'); location.reload(); });
    rappel.append(retour);
    (note || zone.querySelector('.admin-onglets')).after(rappel);
    const droit = droitDePage(FICHIER);
    if (!peut(role, 'voir', essai) || !peut(role, droit, essai)) {
      const manque = DROITS.find(([d]) => d === (peut(role, 'voir', essai) ? droit : 'voir'))[1];
      [...zone.children].forEach((el) => { if (!el.matches('.admin-onglets, .note-maquette')) el.remove(); });
      const bloc = document.createElement('section');
      bloc.className = 'admin-gestion';
      bloc.innerHTML = `<h2 class="titre-bloc">Accès réservé</h2><p class="admin-aide">Ce rôle n'a pas le droit « ${echapper(manque)} ». Sur un vrai site, le serveur refuserait cette page ; ici, c'est un essai : les droits se règlent dans l'administration, onglet Rôles.</p><p class="essai-actions"><a class="bouton bouton-plein" href="admin.html">Tableau de bord</a></p>`;
      zone.append(bloc);
      if (!peut(role, 'voir', essai)) bloc.querySelector('.essai-actions a').remove();
    }
  };
  const preparerRoles = (essai) => {
    const form = document.querySelector('form[data-droits]');
    if (!form) return;
    form.querySelectorAll('input[name^="droit-"]').forEach((c) => { const [, role, droit] = /^droit-(\w+)-(\w+)$/.exec(c.name); c.checked = peut(role, droit, essai); });
    const choix = document.querySelector('form[data-role-essai]');
    const actuel = roleDe(essai);
    choix.querySelectorAll('input[name="role-essai"]').forEach((r) => { r.checked = r.value === actuel; });
    choix.addEventListener('change', (e) => { if (e.target.name !== 'role-essai') return; choisirRole(e.target.value); location.reload(); });
    form.querySelector('[data-droits-reinit]')?.addEventListener('click', () => { modifier((e) => { delete e.droits; }); location.reload(); });
  };
  const enregistrerDroits = (form) => {
    const droits = {};
    form.querySelectorAll('input[name^="droit-"]:not([disabled])').forEach((c) => { const [, role, droit] = /^droit-(\w+)-(\w+)$/.exec(c.name); (droits[role] = droits[role] || {})[droit] = c.checked; });
    const ok = modifier((e) => { e.droits = droits; });
    return { ok, message: ok ? 'Droits enregistrés dans l\'essai (ce navigateur seulement). Pour les voir à l\'œuvre, essayez un rôle ci-dessus.' : 'Ce navigateur ne permet pas de garder l\'essai.' };
  };

  const suivreLesArticles = (essai) => {
    const listes = [...document.querySelectorAll('select[name="evt-page[]"]'), ...[...document.querySelectorAll('template')].flatMap((t) => [...t.content.querySelectorAll('select[name="evt-page[]"]')])];
    const articles = tousLesArticles(essai).filter((a) => !a.supprime);
    listes.forEach((s) => articles.forEach((a) => {
      const option = [...s.options].find((o) => o.value === a.fichier);
      if (!option) s.add(new Option(a.titre, a.fichier));
      else if (a.regle && option.textContent !== a.titre) option.textContent = a.titre;
    }));
  };
  const preparerEvenements = (essai) => {
    const form = document.querySelector('form[data-evenements]');
    if (!form) return;
    suivreLesArticles(essai);
    if (essai.calendrier?.champs) remplirControles(form, essai.calendrier.champs);
    form.querySelector('[data-evenements-reinit]')?.addEventListener('click', () => { modifier((e) => { delete e.calendrier; }); location.reload(); });
  };
  const enregistrerEvenements = (form) => {
    const champs = lireControles(form);
    const ok = modifier((e) => { e.calendrier = { champs }; });
    return { ok, message: ok ? 'Événements enregistrés dans l\'essai (ce navigateur seulement) : ils sont dans l\'agenda de l\'accueil et dans la page Calendrier.' : 'Ce navigateur ne permet pas de garder l\'essai.' };
  };

  const ICONE_EXTERNE = '<svg class="i" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true" focusable="false"><path d="M200,64V168a8,8,0,0,1-16,0V83.31L69.66,197.66a8,8,0,0,1-11.32-11.32L172.69,72H88a8,8,0,0,1,0-16H192A8,8,0,0,1,200,64Z"/></svg>';
  const lienDuClub = (cle) => document.querySelectorAll(SELECTEURS[`lien:${cle}`]);
  const appliquerLiens = (essai) => {
    Object.entries(essai.liens?.modifies || {}).forEach(([cle, l]) => {
      const trouves = [...lienDuClub(cle)];
      trouves.forEach((a) => {
        const noeud = premierTexte(a);
        if (l['menu-nom'] && noeud && norm(noeud.nodeValue) !== norm(l['menu-nom'])) noeud.nodeValue = l['menu-nom'];
        if (l['lien-adresse'] && a.getAttribute('href') !== l['lien-adresse']) a.href = adresseSure(l['lien-adresse']);
      });
      const dansLeMenu = trouves.find((a) => a.closest('#menu .menu-liens'));
      if (dansLeMenu && l.menu) rangerLi(dansLeMenu.closest('li'), l.menu, '', l['menu-nouveau']);
    });
    Object.entries(essai.liens?.crees || {}).forEach(([id, l]) => {
      if ((essai.supprimees || []).includes(`lien-cree:${id}`)) return;
      const li = document.createElement('li');
      li.dataset.lienId = id;
      const a = document.createElement('a');
      const type = l['lien-type'];
      if (type === 'site' && l['lien-adresse']) { a.href = adresseSure(l['lien-adresse']); a.target = '_blank'; a.rel = 'noopener'; a.append(l['menu-nom']); a.insertAdjacentHTML('beforeend', `${ICONE_EXTERNE}<span class="sr"> (autre site, nouvel onglet)</span>`); }
      else if (type === 'page' && l['lien-page']) { a.href = adresseSure(l['lien-page']); a.append(l['menu-nom']); }
      else { a.className = 'menu-vide'; a.setAttribute('role', 'link'); a.setAttribute('aria-disabled', 'true'); a.append(l['menu-nom']); }
      li.append(a);
      rangerLi(li, l.menu, '', l['menu-nouveau']);
    });
  };
  const cleLienEditeur = () => (/^admin-lien-(records|boutique)\.html$/.exec(FICHIER) || [])[1];
  const lienCreeEdite = () => (FICHIER === 'admin-lien-nouveau.html' ? new URLSearchParams(location.search).get('l') : null);
  const formLien = () => document.querySelector('form[data-lien]');
  const preparerLien = (essai) => {
    const form = formLien();
    if (!form) return;
    const etat = cleLienEditeur() ? essai.liens?.modifies?.[cleLienEditeur()] : (lienCreeEdite() && essai.liens?.crees?.[lienCreeEdite()]);
    if (etat) remplirControles(form, etat);
    if (lienCreeEdite() && etat) {
      const titre = document.querySelector('[data-statut]');
      if (titre) titre.textContent = 'Modifier le lien';
      form.querySelector('.admin-actions-bas [type="submit"]').textContent = 'Enregistrer le lien';
    }
  };
  const enregistrerLien = (form) => {
    const champs = lireControles(form);
    if (champs['lien-type'] === 'site' && !champs['lien-adresse']) return { ok: false, message: 'Écrivez l\'adresse du site vers lequel mène ce lien.' };
    let id = lienCreeEdite();
    const creation = !cleLienEditeur() && !id;
    if (creation) id = identifiant();
    const ok = modifier((e) => {
      e.liens = e.liens || {};
      if (cleLienEditeur()) { (e.liens.modifies = e.liens.modifies || {})[cleLienEditeur()] = champs; }
      else { (e.liens.crees = e.liens.crees || {})[id] = champs; if (e.supprimees) e.supprimees = e.supprimees.filter((k) => k !== `lien-cree:${id}`); }
    });
    if (ok && creation) {
      history.replaceState(null, '', `admin-lien-nouveau.html?l=${id}`);
      document.querySelector('[data-statut]')?.replaceChildren('Modifier le lien');
      form.querySelector('.admin-actions-bas [type="submit"]').textContent = 'Enregistrer le lien';
    }
    return { ok, message: ok ? 'Lien enregistré dans l\'essai (ce navigateur seulement) : il est dans le menu de toutes les pages.' : 'Ce navigateur ne permet pas de garder l\'essai.' };
  };

  const ARTICLES = {
    1: {"f": "article-1-article-d-exemple.html", "t": "Article d'exemple", "c": ["en-ligne"], "d": "2027-01-15", "e": "", "i": "images/photo-exemple.svg", "p": "50% 50%", "g": "Actualité"},
    2: {"f": "article-2-journee-du-club-exemple.html", "t": "Journée du club (exemple)", "c": ["en-ligne"], "d": "2027-01-04", "e": "09 janvier 2027 de 14H00 à 18H00", "i": "images/photo-exemple.svg", "p": "50% 50%", "g": "Animation"},
    3: {"f": "article-3-competition-regionale-exemple.html", "t": "Compétition régionale (exemple)", "c": ["en-ligne"], "d": "2027-01-02", "e": "14 février 2027", "i": "images/photo-exemple.svg", "p": "50% 50%", "g": "Compétition"},
  };
  const ORDRE_SITE = ['1', '2', '3'];
  const CATEGORIES = { actualites: 'Actualités', 'en-ligne': 'En ligne' };
  const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const DATE_FR = /(\d{1,2})(?:er)?\s+(janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre)\s+(\d{4})/i;
  const deuxChiffres = (n) => String(n).padStart(2, '0');
  const jourLong = (iso) => { const [a, m, j] = String(iso || '').split('-').map(Number); return a && m && j ? `${deuxChiffres(j)} ${MOIS[m - 1]} ${a}` : ''; };
  const dateAffichee = (a) => { const m = DATE_FR.exec(a.evenement || ''); return m ? `${deuxChiffres(m[1])} ${m[2].toLowerCase()} ${m[3]}` : jourLong(a.date); };
  const dateIso = (a) => { const m = DATE_FR.exec(a.evenement || ''); return m ? `${m[3]}-${deuxChiffres(MOIS.indexOf(m[2].toLowerCase()) + 1)}-${deuxChiffres(m[1])}` : a.date; };
  const lienArticle = (id) => (ARTICLES[id] ? ARTICLES[id].f : `article.html?a=${id}`);
  const idDeLien = (href) => { const g = /^article-(\d+)-[^/?#]*\.html$/.exec(href || '') || /^article\.html\?a=([\w-]+)$/.exec(href || ''); return g ? g[1] : null; };
  const fusion = (essai, id) => {
    const b = ARTICLES[id];
    const o = essai.articles?.[id];
    if (!b && !o) return null;
    const a = { id, fichier: lienArticle(id), titre: b?.t || '', categories: b?.c || [], date: b?.d || '', evenement: b?.e || '', image: b?.i || '', position: b?.p || '50% 50%', tag: b?.g || '', etat: 'publie', ...(o || {}) };
    a.titreBase = b?.t || '';
    a.tag = a.tag || CATEGORIES[a.categories[0]] || 'Article';
    a.regle = Boolean(o);
    a.supprime = (essai.articlesSupprimes || []).includes(String(id));
    a.visible = !a.supprime && a.etat !== 'brouillon';
    return a;
  };
  const tousLesArticles = (essai) => {
    const ecrits = Object.keys(essai.articles || {}).filter((id) => !ARTICLES[id]).sort((x, y) => (essai.articles[y].cree || 0) - (essai.articles[x].cree || 0));
    return [...ecrits, ...ORDRE_SITE].map((id) => fusion(essai, id));
  };
  const articlePage = (href) => { const id = idDeLien(href); return id ? fusion(lire(), id) : null; };
  const nettoyerArticle = (html) => {
    const t = document.createElement('template');
    t.innerHTML = nettoyer(html);
    t.content.querySelectorAll('[href]').forEach((n) => { n.setAttribute('href', adresseSure(n.getAttribute('href'))); if (n.getAttribute('target') === '_blank') n.setAttribute('rel', 'noopener'); });
    t.content.querySelectorAll('[src]').forEach((n) => { if (!/^(images\/|https?:\/\/)/i.test(n.getAttribute('src').trim())) n.remove(); });
    t.content.querySelectorAll('[srcset], [style], [action], [formaction]').forEach((n) => ['srcset', 'style', 'action', 'formaction'].forEach((x) => n.removeAttribute(x)));
    return t.innerHTML;
  };
  const interieurProse = (html) => {
    const t = document.createElement('template');
    t.innerHTML = html;
    const seul = t.content.children.length === 1 && t.content.firstElementChild.matches('div.prose') && !t.content.textContent.replace(t.content.firstElementChild.textContent, '').trim();
    return seul ? t.content.firstElementChild.innerHTML : html;
  };

  const carteHtml = (a, avecImage, niveau) => `<li class="art-carte${a.image && avecImage ? ' avec-image' : ''}">${a.image && avecImage ? `<img src="${echapper(a.image)}" alt="" width="120" height="120" style="object-position: ${echapper(a.position)}" loading="lazy">` : ''}<div><p class="meta"><span class="tag">${echapper(a.tag)}</span><time datetime="${echapper(dateIso(a))}">${echapper(dateAffichee(a))}</time></p><h${niveau}><a class="lien-etire" href="${echapper(a.fichier)}">${echapper(a.titre)}</a></h${niveau}></div></li>`;
  const majCarte = (li, a) => {
    const lien = li.querySelector('a.lien-etire');
    if (lien && lien.textContent !== a.titre) lien.textContent = a.titre;
    const t = li.querySelector('time');
    if (t) { t.textContent = dateAffichee(a); if (t.hasAttribute('datetime')) t.setAttribute('datetime', dateIso(a)); }
    const img = li.querySelector('img');
    if (img && a.image && img.getAttribute('src') !== a.image) { img.setAttribute('src', a.image); img.style.objectPosition = a.position; }
  };
  const appliquerListes = (essai) => {
    const tout = new Map(tousLesArticles(essai).map((a) => [a.id, a]));
    document.querySelectorAll('ul.liste-articles').forEach((ul) => {
      const categories = (ul.dataset.categories || '').split(' ').filter(Boolean);
      const avecImage = Boolean(ul.querySelector(':scope > li.avec-image'));
      const niveau = ul.querySelector('h2') ? 2 : 3;
      const presentes = new Set();
      [...ul.querySelectorAll(':scope > li.art-carte')].forEach((li) => {
        const id = idDeLien(li.querySelector('a[href]')?.getAttribute('href'));
        const a = id && tout.get(id);
        if (!a) return;
        if (!a.visible || (categories.length && !a.categories.some((c) => categories.includes(c)))) { li.remove(); return; }
        presentes.add(id);
        if (a.regle) majCarte(li, a);
      });
      if (!categories.length) return;
      const aAjouter = [...tout.values()].filter((a) => a.visible && !presentes.has(a.id) && a.categories.some((c) => categories.includes(c)));
      ul.insertAdjacentHTML('afterbegin', aAjouter.map((a) => carteHtml(a, avecImage, niveau)).join(''));
    });
  };
  const carteAccueil = (a, une) => `<article class="actu ${une ? 'actu-une' : 'actu-compacte'}${a.image ? '' : ' sans-image'}">${a.image ? `<img src="${echapper(a.image)}" alt="" width="${une ? 900 : 306}" height="${une ? 675 : 433}" style="object-position: ${echapper(a.position)}" loading="lazy">` : ''}<div class="actu-texte"><p class="meta"><span class="tag">${echapper(a.tag)}</span><time datetime="${echapper(dateIso(a))}">${echapper(dateAffichee(a))}</time></p><h3><a class="lien-etire" href="${echapper(a.fichier)}">${echapper(a.titre)}</a></h3><p class="lire" aria-hidden="true">Lire ${ICONE_FLECHE}</p></div></article>`;
  const appliquerAccueil = (essai) => {
    const bloc = document.querySelector('.actus');
    if (!bloc || !(Object.keys(essai.articles || {}).length || (essai.articlesSupprimes || []).length)) return;
    const trois = tousLesArticles(essai).filter((a) => a.visible && a.categories.includes('en-ligne')).slice(0, 3);
    bloc.innerHTML = trois.length ? trois.map((a, i) => carteAccueil(a, i === 0)).join('') : '<p class="partie-vide">Aucun article pour le moment.</p>';
  };
  const boutonsArticles = '<a class="bouton bouton-plein" href="articles.html">Tous les articles</a> <a class="bouton bouton-ligne" href="admin-articles.html">Voir dans l\'administration</a>';
  const articleIndisponible = (a) => {
    if (a.supprime) { remplacerContenu('Article supprimé', 'Cet article a été supprimé dans l\'essai (administration > Articles). Rien n\'est supprimé sur le serveur.', boutonsArticles); return true; }
    if (a.etat === 'brouillon') { remplacerContenu('Article en brouillon', 'Cet article est en brouillon dans l\'essai : les visiteurs ne le voient pas.', boutonsArticles); return true; }
    return false;
  };
  const appliquerPageArticle = (essai) => {
    const principal = document.querySelector('main[data-article]');
    const a = principal && fusion(essai, principal.dataset.article);
    if (!a || !(a.regle || a.supprime) || articleIndisponible(a)) return;
    document.title = a.titre + SUITE;
    principal.querySelector('h1').textContent = a.titre;
    const dates = principal.querySelector('.art-dates');
    if (dates) {
      let fort = dates.querySelector('strong');
      if (a.evenement) {
        if (!fort) { fort = document.createElement('strong'); dates.prepend(fort); }
        const noeud = premierTexte(fort);
        if (noeud) noeud.nodeValue = a.evenement; else fort.append(a.evenement);
      } else if (fort) { fort.remove(); }
      const publie = dates.querySelector('.publie');
      if (publie && a.date) publie.textContent = `Publié le ${jourLong(a.date)} à 00H00`;
    }
    const texte = principal.querySelector('article > .prose');
    if (texte && typeof a.contenu === 'string') texte.innerHTML = nettoyerArticle(interieurProse(a.contenu));
  };
  const rendreArticleCree = (essai) => {
    const id = new URLSearchParams(location.search).get('a');
    const a = id && !ARTICLES[id] && fusion(essai, id);
    if (!a) { remplacerContenu('Article introuvable', 'Cet article n\'existe pas dans cet essai : il n\'a pas été écrit dans ce navigateur.', '<a class="bouton bouton-plein" href="articles.html">Tous les articles</a>'); return; }
    if (articleIndisponible(a)) return;
    document.title = a.titre + SUITE;
    const principal = document.querySelector('main');
    principal.dataset.article = a.id;
    principal.innerHTML = `<section class="bandeau"><div class="conteneur"><h1>${echapper(a.titre)}</h1></div></section>
      <article class="conteneur contenu article"><p class="art-dates">${a.evenement ? `<strong>${echapper(a.evenement)}</strong>` : ''}<span class="publie">Publié le ${echapper(jourLong(a.date))} à 00H00</span></p>
      <div class="prose">${nettoyerArticle(interieurProse(a.contenu || ''))}</div></article>`;
  };

  const supprimerArticle = (id) => modifier((e) => { e.articlesSupprimes = [...new Set([...(e.articlesSupprimes || []), String(id)])]; });
  const retablirArticle = (id) => modifier((e) => { e.articlesSupprimes = (e.articlesSupprimes || []).filter((x) => x !== String(id)); });
  const preparerListeArticles = (essai) => {
    const zone = document.querySelector('[data-essai-articles]');
    const liste = zone?.querySelector('[data-lignes]');
    if (!liste) return;
    const vide = liste.querySelector('.admin-vignette.vide')?.outerHTML || '<span class="admin-vignette vide" aria-hidden="true"></span>';
    const ligneHtml = (a, photos) => `<li class="admin-article" data-ligne data-article="${echapper(a.id)}" data-nom="${echapper(a.titre)}" data-texte="${echapper(a.titre.toLowerCase())}" data-cat="${echapper(a.categories.join(' '))}">${a.image ? `<img class="admin-vignette" src="${echapper(a.image)}" alt="" width="120" height="120" loading="lazy">` : vide}
        <div class="admin-article-texte">
          <h3>${echapper(a.titre)}</h3>
          <p class="admin-meta"><time>${echapper(dateAffichee(a))}</time>${a.categories.map((c) => `<span class="puce">${echapper(CATEGORIES[c] || c)}</span>`).join('')}<span class="puce ${a.etat === 'brouillon' ? 'brouillon' : 'publie'}">${a.etat === 'brouillon' ? 'Brouillon' : 'Publié'}</span>${photos || ''}</p>
        </div>
        <div class="admin-actions">
          <a class="bouton bouton-ligne bouton-petit" href="admin-article.html?article=${echapper(a.id)}">Modifier<span class="sr"> : ${echapper(a.titre)}</span></a>
          <button class="bouton bouton-ligne bouton-petit" type="button" data-supprimer>Supprimer<span class="sr"> : ${echapper(a.titre)}</span></button>
        </div>
      </li>`;
    const retirees = [];
    liste.querySelectorAll(':scope > [data-article]').forEach((ligne) => {
      const a = fusion(essai, ligne.dataset.article);
      if (!a) return;
      if (a.supprime) { ligne.hidden = true; retirees.push(a); return; }
      if (!a.regle) return;
      const photos = ligne.querySelector('.admin-meta > span:not(.puce)')?.outerHTML;
      ligne.outerHTML = ligneHtml(a, photos);
    });
    tousLesArticles(essai).filter((a) => a.cree !== undefined && !ARTICLES[a.id]).reverse().forEach((a) => {
      if (a.supprime) { retirees.push(a); return; }
      liste.insertAdjacentHTML('afterbegin', ligneHtml(a));
    });
    const bloc = zone.querySelector('[data-articles-supprimes]');
    if (bloc && retirees.length) {
      bloc.querySelector('ul').innerHTML = retirees.map((a) => `<li class="admin-ligne"><span class="admin-menu-nom">${echapper(a.titre)}</span><button class="bouton bouton-ligne bouton-petit" type="button" data-retablir-article="${echapper(a.id)}">Rétablir<span class="sr"> : ${echapper(a.titre)}</span></button></li>`).join('');
      bloc.hidden = false;
      bloc.addEventListener('click', (ev) => {
        const b = ev.target.closest('[data-retablir-article]');
        if (!b) return;
        retablirArticle(b.dataset.retablirArticle);
        location.reload();
      });
    }
  };

  const idArticleEdite = () => new URLSearchParams(location.search).get('article');
  const articleEdite = (base) => {
    const id = idArticleEdite();
    if (!id) return null;
    const b = base?.[id];
    const o = lire().articles?.[id];
    return b || o ? { ...(b || {}), ...(o || {}) } : null;
  };
  const enregistrerArticle = async (form, brouillon, zone) => {
    await Promise.all([...enAttente]);
    const champs = form.elements;
    const existant = idArticleEdite();
    const id = existant || `n${Date.now().toString(36)}`;
    const ancien = lire().articles?.[id];
    const figure = form.querySelector('[data-apercu] img');
    const source = figure && !figure.hidden ? (figure.getAttribute('src') || '') : '';
    const image = form.dataset.image || (/^(images\/|data:image\/)/.test(source) ? source : '');
    const categories = [...form.querySelectorAll('[name=categorie]:checked')].map((c) => c.value);
    const entree = {
      titre: champs.titre.value.trim() || 'Article sans titre',
      contenu: nettoyerArticle(zone ? zone.innerHTML : form.querySelector('textarea[data-editeur]').value),
      categories: ARTICLES[id]?.c.includes('evenement') ? ['evenement'] : (categories.length ? categories : ['actualites']),
      date: champs.date.value || '',
      evenement: champs.evenement.value.trim(),
      image,
      etat: brouillon ? 'brouillon' : 'publie',
    };
    if (ancien?.cree) entree.cree = ancien.cree; else if (!ARTICLES[id]) entree.cree = Date.now();
    if (ARTICLES[id] && image !== ARTICLES[id].i) entree.position = '50% 50%';
    const ok = modifier((e) => { e.articles = e.articles || {}; e.articles[id] = entree; e.articlesSupprimes = (e.articlesSupprimes || []).filter((x) => x !== id); });
    if (ok && !existant) {
      history.replaceState(null, '', `admin-article.html?article=${id}`);
      document.querySelector('[data-statut]')?.replaceChildren('Modifier l\'article');
    }
    return { ok, id, brouillon, lien: lienArticle(id),
      message: !ok ? 'Ce navigateur ne permet pas de garder l\'essai.'
        : brouillon ? 'Brouillon enregistré dans l\'essai (ce navigateur seulement) : les visiteurs ne le voient pas.'
          : 'Article enregistré dans l\'essai (ce navigateur seulement) : il est sur le site, dans les listes et à l\'accueil.' };
  };

  const poserPhoto = (ligne, photo) => {
    const av = ligne.querySelector('[data-avatar]');
    if (!av) return;
    const initiales = av.querySelector('.avatar-initiales');
    let img = av.querySelector('.avatar-photo');
    if (photo) {
      if (!img) { img = document.createElement('img'); img.className = 'avatar-photo'; img.alt = ''; av.prepend(img); }
      img.src = photo;
      if (initiales) initiales.hidden = true;
    } else {
      img?.remove();
      if (initiales) initiales.hidden = false;
    }
    const retirer = ligne.querySelector('[data-avatar-retirer]');
    if (retirer) retirer.hidden = !photo;
  };
  const creerMembre = (corps, m) => {
    const nom = `${m.prenom} ${m.nom}`;
    const initiales = ((m.prenom[0] || '') + (m.nom[0] || '')).toUpperCase();
    corps.insertAdjacentHTML('afterbegin', document.getElementById('modele-membre').innerHTML
      .replaceAll('{{nom}}', echapper(nom)).replaceAll('{{mail}}', echapper(m.mail)).replaceAll('{{ini}}', echapper(initiales)));
    const ligne = corps.firstElementChild;
    ligne.dataset.texte = `${nom} ${m.mail}`.toLowerCase();
    const role = ligne.querySelector('[data-role-select]');
    role.value = m.role;
    ligne.dataset.role = role.value;
    ligne.dataset.equipe = role.selectedOptions[0].dataset.equipe;
    ligne.querySelector('select[name="groupe[]"]').value = m.groupe;
    if (m.id) ligne.dataset.membre = m.id;
    if (m.photo) poserPhoto(ligne, m.photo);
    return ligne;
  };
  const garderMembre = async (ligne, m, fichier) => {
    const id = identifiant();
    ligne.dataset.membre = id;
    const photo = fichier ? await miniature(fichier, { max: 160, carre: true, qualite: 0.85 }) : '';
    if (photo) poserPhoto(ligne, photo);
    modifier((e) => { e.membres = e.membres || {}; e.membres.ajoutes = [...(e.membres.ajoutes || []), { id, prenom: m.prenom, nom: m.nom, mail: m.mail, role: m.role, groupe: m.groupe, photo }]; });
    bandeau();
  };
  const enregistrerPhoto = (ligne, url) => {
    poserPhoto(ligne, url);
    modifier((e) => {
      e.membres = e.membres || {};
      if (ligne.dataset.membre) {
        const m = (e.membres.ajoutes || []).find((x) => x.id === ligne.dataset.membre);
        if (m) m.photo = url;
      } else if (ligne.dataset.licence) {
        e.membres.photos = e.membres.photos || {};
        if (url) e.membres.photos[ligne.dataset.licence] = url; else delete e.membres.photos[ligne.dataset.licence];
      }
      if (e.membres.photos && !Object.keys(e.membres.photos).length) delete e.membres.photos;
      if (!Object.keys(e.membres).length) delete e.membres;
    });
    const dire = document.querySelector('.membres')?.closest('[data-gestion]')?.querySelector('[data-annonce]');
    if (dire) dire.textContent = `${ligne.dataset.nom} : photo de profil ${url ? 'changée' : 'retirée'} (dans l'essai, ce navigateur seulement).`;
    bandeau();
  };
  const preparerMembres = (essai) => {
    const corps = document.querySelector('.membres [data-lignes]');
    if (!corps) return;
    (essai.membres?.ajoutes || []).forEach((m) => creerMembre(corps, m));
    corps.querySelectorAll(':scope > [data-ligne]').forEach((ligne) => {
      const photo = ligne.dataset.membre ? '' : essai.membres?.photos?.[ligne.dataset.licence];
      if (photo) poserPhoto(ligne, photo);
    });
    document.addEventListener('change', (ev) => {
      const champ = ev.target;
      if (!champ.matches?.('[data-avatar-fichier]') || !champ.files?.[0]) return;
      const ligne = champ.closest('[data-ligne]');
      const fichier = champ.files[0];
      champ.value = '';
      miniature(fichier, { max: 160, carre: true, qualite: 0.85 }).then((url) => { if (url) enregistrerPhoto(ligne, url); });
    });
    document.addEventListener('click', (ev) => {
      const b = ev.target.closest?.('[data-avatar-retirer]');
      if (b) enregistrerPhoto(b.closest('[data-ligne]'), '');
    });
  };

  const essai = lire();
  appliquerSuppressions(essai);
  appliquerMenu(essai);
  if (Array.isArray(essai.menu) && menu()) ordonnerMenu(menu(), essai.menu);
  appliquerLiens(essai);
  if (EST_ADMIN && FICHIER === 'admin-emails.html') preparerEmails(essai);
  if (EST_ADMIN && FICHIER === 'admin-roles.html') preparerRoles(essai);
  if (EST_ADMIN && FICHIER === 'admin-calendrier.html') preparerEvenements(essai);
  if (EST_ADMIN && FICHIER === 'admin-pages.html') {
    preparerListePages(essai);
    if (Array.isArray(essai.menu)) remplirMenu(document.querySelector('.admin-menu'), essai.menu);
  }
  if (EST_ADMIN) {
    preparerLien(essai);
    preparerEditeurSimple();
    remplirEditeur(essai);
  } else if (!verifierPage(essai)) {
    if (FICHIER === 'page.html') rendrePageCreee(essai);
    else if (FICHIER === 'article.html') rendreArticleCree(essai);
    else if (essai.pages?.[FICHIER]) appliquerPage(essai.pages[FICHIER]);
    appliquerPageArticle(essai);
    appliquerListes(essai);
    appliquerAccueil(essai);
  }
  if (EST_ADMIN && FICHIER === 'admin-articles.html') preparerListeArticles(essai);
  if (EST_ADMIN && FICHIER === 'admin-membres.html') preparerMembres(essai);
  appliquerRole(essai);
  bandeau();

  window.Essai = { lire, ecrire, modifier, bandeau, nettoyer, echapper, norm, enregistrerPage, enregistrerMenu, enregistrerEmails, afficherEmail, enregistrerDroits, enregistrerEvenements, enregistrerLien, choisirRole, supprimerPage, retablirPage, identifiant, miniature, ALBUMS, FICHIER, CIBLES, articlePage, articleEdite, enregistrerArticle, supprimerArticle, retablirArticle, creerMembre, garderMembre };
})();
