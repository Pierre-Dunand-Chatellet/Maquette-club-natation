(() => {
  'use strict';

  const bouton = document.querySelector('.menu-bouton');
  const menu = document.getElementById('menu');
  const grand = window.matchMedia('(min-width: 1200px)');
  const groupes = [...document.querySelectorAll('.menu-groupe')];

  if (bouton && menu) {
    const ouvert = () => bouton.getAttribute('aria-expanded') === 'true';
    const regler = (ouvrir, rendreLeFocus) => {
      bouton.setAttribute('aria-expanded', String(ouvrir));
      menu.hidden = !ouvrir;
      if (ouvrir) menu.querySelector('a, summary')?.focus();
      else if (rendreLeFocus) bouton.focus();
    };
    regler(false, false);
    bouton.addEventListener('click', () => regler(!ouvert(), true));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && ouvert()) regler(false, true);
    });
    document.addEventListener('click', (e) => {
      if (ouvert() && !e.target.closest('.entete')) regler(false, false);
    });
    menu.addEventListener('focusout', (e) => {
      const vers = e.relatedTarget;
      if (ouvert() && vers && !menu.contains(vers) && vers !== bouton) regler(false, false);
    });
  }

  groupes.forEach((g) => {
    g.querySelector('summary').addEventListener('click', () => {
      groupes.forEach((autre) => { if (autre !== g) autre.open = false; });
    });
    g.addEventListener('focusout', (e) => {
      if (grand.matches && g.open && e.relatedTarget && !g.contains(e.relatedTarget)) g.open = false;
    });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !grand.matches) return;
    const g = groupes.find((x) => x.open);
    if (g) { g.open = false; g.querySelector('summary').focus(); }
  });
  document.addEventListener('click', (e) => {
    if (grand.matches && !e.target.closest('.menu-groupe')) groupes.forEach((g) => { g.open = false; });
  });

  const tableau = document.querySelector('.horaires');
  if (tableau) {
    const lignes = [...tableau.querySelectorAll('tbody tr')];
    const aujourdhui = new Date().getDay();
    lignes.forEach((tr) => {
      if (Number(tr.dataset.jour) !== aujourdhui) return;
      tr.classList.add('est-aujourdhui');
      tr.setAttribute('aria-current', 'date');
      tr.querySelector('.jour-nom').insertAdjacentHTML('afterend', '<span class="auj">Aujourd\'hui</span>');
    });

    const boutons = [...document.querySelectorAll('.filtre-boutons button')];
    const etat = document.querySelector('.etat');
    boutons.forEach((b) => b.addEventListener('click', () => {
      const filtre = b.dataset.filtre;
      boutons.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      let n = 0;
      lignes.forEach((tr) => {
        const visible = filtre === 'tous' || tr.dataset.bassin === filtre;
        tr.hidden = !visible;
        if (visible) n += 1;
      });
      const qui = filtre === 'tous' ? 'Tous les bassins' : `${b.textContent} seulement`;
      etat.textContent = `${qui}, ${n} lignes affichées.`;
    }));
  }

  document.querySelectorAll('form[data-maquette]').forEach((form) => {
    const succes = form.closest('section').querySelector('.succes');
    const champs = [...form.querySelectorAll('input:not([type="file"]), textarea')];

    const probleme = (c) => {
      if (c.type === 'checkbox') return c.checked ? '' : 'Cochez cette case pour envoyer votre message.';
      if (c.type === 'radio') return form.querySelector(`input[name="${c.name}"]:checked`) ? '' : `Choisissez l'une des deux propositions.`;
      const v = c.value.trim();
      if (c.required && !v) return 'Ce champ est obligatoire.';
      if (c.type === 'email' && v && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return 'Saisissez une adresse e-mail valide, par exemple nom@example.com.';
      if (c.dataset.egalA && v && v !== form.querySelector(`#${c.dataset.egalA}`).value.trim()) return 'Les deux adresses e-mail ne correspondent pas.';
      return '';
    };
    const verifier = (c) => {
      const texte = probleme(c);
      const zone = document.getElementById(`e-${c.dataset.erreur || c.id}`);
      const groupe = c.type === 'radio' ? form.querySelectorAll(`input[name="${c.name}"]`) : [c];
      groupe.forEach((x) => x.setAttribute('aria-invalid', String(Boolean(texte))));
      zone.textContent = texte;
      zone.hidden = !texte;
      return !texte;
    };

    champs.forEach((c) => {
      c.addEventListener('blur', () => { if (c.type !== 'radio' && (c.value.trim() || c.type === 'checkbox' || c.dataset.touche)) verifier(c); });
      c.addEventListener('input', () => {
        c.dataset.touche = '1';
        if (c.getAttribute('aria-invalid') === 'true') verifier(c);
        champs.forEach((autre) => { if (autre.dataset.egalA === c.id && autre.value) verifier(autre); });
      });
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      succes.hidden = true;
      const invalides = champs.filter((c) => !verifier(c));
      if (invalides.length) {
        invalides[0].focus();
        return;
      }
      const valeurs = {};
      champs.forEach((c) => { const m = /-(prenom|nom|email)$/.exec(c.name || ''); if (m && c.value.trim()) valeurs[m[1]] = c.value.trim(); });
      if (form.dataset.messagesChamp) {
        const choix = form.querySelector(`input[name="${form.dataset.messagesChamp}"]:checked`);
        const textes = JSON.parse(form.dataset.messages || '{}');
        if (choix && textes[choix.value]) succes.querySelector('p').textContent = textes[choix.value];
      }
      form.reset();
      champs.forEach((c) => { c.removeAttribute('aria-invalid'); delete c.dataset.touche; });
      succes.hidden = false;
      if (form.dataset.email) window.Essai.afficherEmail(succes, form.dataset.email, valeurs);
      succes.focus();
    });
  });

  if (matchMedia('(max-width: 699.98px)').matches) {
    const REPLIABLES = [
      ['.admin-partie', (el) => el.querySelector('.admin-partie-actions'), 'append', (el) => el.querySelector('.admin-partie-titre')?.textContent.trim()],
      ['.admin-email', (el) => el.querySelector('h3 + .admin-aide') || el.querySelector('h3'), 'after', (el) => el.querySelector('h3').textContent.trim()],
      ['.forme-evenements > .admin-ligne', (el) => el.firstElementChild, 'after', (el) => el.querySelector('input')?.value || 'événement'],
      ['.admin-droits', (el) => el.querySelector(':scope > .admin-aide') || el.querySelector('legend'), 'after', (el) => el.querySelector('legend')?.textContent.trim()],
    ];
    REPLIABLES.forEach(([selecteur, place, comment, nom]) => document.querySelectorAll(selecteur).forEach((el) => {
      const cible = place(el);
      if (!cible) return;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'bouton bouton-ligne bouton-petit bouton-replier';
      const majBouton = () => {
        const ouvert = el.dataset.replie !== 'oui';
        b.setAttribute('aria-expanded', String(ouvert));
        b.innerHTML = `${ouvert ? 'Replier' : 'Ouvrir'}<span class="sr"> : ${nom(el) || ''}</span>`;
      };
      b.addEventListener('click', () => { el.dataset.replie = el.dataset.replie === 'oui' ? 'non' : 'oui'; majBouton(); });
      el.dataset.replie = 'oui';
      majBouton();
      cible[comment](b);
      el.closest('form')?.addEventListener('invalid', (e) => { if (el.contains(e.target) && el.dataset.replie === 'oui') { el.dataset.replie = 'non'; majBouton(); } }, true);
    }));
  }
  const onglet = document.querySelector('.admin-onglets a[aria-current="page"]');
  if (onglet) { const ligne = onglet.closest('ul'); ligne.scrollLeft += onglet.getBoundingClientRect().left - ligne.getBoundingClientRect().left - (ligne.clientWidth - onglet.offsetWidth) / 2; }
  const admin = document.querySelector('.admin');
  if (admin) {
    const echapper = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const annoncer = (zone, texte) => { const r = zone.querySelector('[data-annonce], .admin-etat'); if (r) r.textContent = texte; };

    const sansAccent = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    const appliquer = (zone) => {
      const q = sansAccent((zone.querySelector('[data-recherche]')?.value || '').trim());
      const pastille = zone.querySelector('.puce-filtre[aria-pressed="true"]');
      const cle = pastille?.dataset.cle;
      const lignes = [...zone.querySelectorAll('[data-lignes] > [data-ligne]')].filter((l) => !l.hidden);
      let n = 0;
      lignes.forEach((l) => {
        const ok = (!q || sansAccent(l.dataset.texte).includes(q)) && (!cle || (l.dataset[cle] || '').split(' ').includes(pastille.dataset.val));
        l.classList.toggle('filtre-cache', !ok);
        if (ok) n += 1;
      });
      const mot = zone.dataset.mot;
      const compteur = zone.querySelector('[data-compteur]');
      if (compteur) compteur.textContent = `${n} ${mot}${n > 1 ? 's' : ''}${n !== lignes.length ? ` sur ${lignes.length}` : ''}`;
      const vide = zone.querySelector('[data-vide]');
      if (vide) vide.hidden = n !== 0;
    };
    document.querySelectorAll('[data-gestion]').forEach(appliquer);
    admin.addEventListener('input', (e) => {
      if (e.target.matches('[data-recherche]')) appliquer(e.target.closest('[data-gestion]'));
      if (e.target.matches('[data-titre-page]')) {
        const adresse = document.querySelector('[data-adresse]');
        const mot = sansAccent(e.target.value).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
        if (adresse && adresse.dataset.nouvelle !== undefined) adresse.value = `${mot || 'titre-de-la-page'}.html`;
      }
    });
    const montrerLien = (form) => {
      const choix = form.querySelector('[data-lien-type]:checked')?.value;
      form.querySelectorAll('[data-pour]').forEach((bloc) => {
        bloc.hidden = bloc.dataset.pour !== choix;
        bloc.querySelectorAll('input, select').forEach((c) => { c.required = bloc.dataset.pour === 'site' && !bloc.hidden && c.type === 'url'; });
      });
    };
    document.querySelectorAll('form[data-lien]').forEach(montrerLien);

    const apresAction = (zone, ligne, cible) => {
      appliquer(zone);
      if (!ligne.classList.contains('filtre-cache')) { cible.focus(); return; }
      const visibles = [...zone.querySelectorAll('[data-lignes] > [data-ligne]:not([hidden]):not(.filtre-cache)')];
      const voisine = visibles.find((l) => ligne.compareDocumentPosition(l) & Node.DOCUMENT_POSITION_FOLLOWING) || visibles[visibles.length - 1];
      (voisine?.querySelector('a, button:not([hidden]), select') || zone.querySelector('[data-recherche]')).focus();
    };

    const lignesDe = (liste) => [...liste.children].filter((l) => l.matches('[data-ligne]') && !l.hidden);
    const majFleches = (liste) => {
      const lignes = lignesDe(liste);
      lignes.forEach((l, i) => {
        l.querySelector('[data-monter]')?.setAttribute('aria-disabled', String(i === 0));
        l.querySelector('[data-descendre]')?.setAttribute('aria-disabled', String(i === lignes.length - 1));
      });
    };
    document.querySelectorAll('[data-ordre]').forEach(majFleches);
    const deplacer = (bouton, sens) => {
      const ligne = bouton.closest('[data-ligne]');
      const liste = ligne.parentElement;
      const lignes = lignesDe(liste);
      const voisine = lignes[lignes.indexOf(ligne) + sens];
      if (!voisine) return;
      if (sens < 0) liste.insertBefore(ligne, voisine); else liste.insertBefore(voisine, ligne);
      majFleches(liste);
      annoncer(bouton.closest('form, [data-gestion]'), `${ligne.dataset.nom || 'Ligne'} : position ${lignesDe(liste).indexOf(ligne) + 1} sur ${lignes.length}.`);
      bouton.focus();
    };

    const derniere = new WeakMap();
    admin.addEventListener('click', (e) => {
      const pastille = e.target.closest('.puce-filtre');
      if (pastille) {
        pastille.parentElement.querySelectorAll('.puce-filtre').forEach((p) => p.setAttribute('aria-pressed', String(p === pastille)));
        appliquer(pastille.closest('[data-gestion]'));
        return;
      }
      const supprimer = e.target.closest('[data-supprimer]');
      if (supprimer) {
        const ligne = supprimer.closest('[data-ligne]');
        const zone = ligne.closest('[data-gestion]');
        const avis = zone.querySelector('.admin-notice');
        derniere.set(zone, ligne);
        ligne.hidden = true;
        if (zone.hasAttribute('data-essai-pages') && ligne.dataset.cle) { window.Essai.supprimerPage(ligne.dataset.cle); window.Essai.bandeau(); }
        if (zone.hasAttribute('data-essai-articles') && ligne.dataset.article) { window.Essai.supprimerArticle(ligne.dataset.article); window.Essai.bandeau(); }
        avis.firstElementChild.textContent = `${ligne.dataset.nom} : supprimé.${ligne.dataset.liens ? ` Les liens vers cette page (${ligne.dataset.liens}) ne mèneront plus nulle part.` : ''}`;
        avis.hidden = false;
        appliquer(zone);
        avis.querySelector('button').focus();
        return;
      }
      const annuler = e.target.closest('[data-annuler]');
      if (annuler) {
        const zone = annuler.closest('[data-gestion]');
        const ligne = derniere.get(zone);
        if (ligne) {
          ligne.hidden = false;
          derniere.delete(zone);
          if (zone.hasAttribute('data-essai-pages') && ligne.dataset.cle) { window.Essai.retablirPage(ligne.dataset.cle); window.Essai.bandeau(); }
          if (zone.hasAttribute('data-essai-articles') && ligne.dataset.article) { window.Essai.retablirArticle(ligne.dataset.article); window.Essai.bandeau(); }
        }
        annuler.closest('.admin-notice').hidden = true;
        if (ligne) apresAction(zone, ligne, ligne.querySelector('a, button:not([hidden]), select'));
        else appliquer(zone);
        return;
      }
      const messageMembre = (ligne, cle) => {
        const [prenom, ...reste] = ligne.dataset.nom.split(' ');
        const mail = ligne.querySelector('.membre-nom > span:not(.membre-licence)')?.textContent.trim();
        window.Essai.afficherEmail(ligne.closest('[data-gestion]').querySelector('[data-email-zone]'), cle, { prenom, nom: reste.join(' '), email: mail, montant: ligne.dataset.montant || undefined });
      };
      const poserEtat = (ligne, etat, texte) => {
        ligne.dataset.etat = etat;
        const puce = ligne.querySelector('.puce-etat');
        puce.className = `puce-etat ${etat}`;
        puce.querySelector('[data-etat-texte]').textContent = texte;
        const icone = document.querySelector('#icones-etat').content.querySelector(`[data-etat="${etat}"] svg`);
        if (icone) puce.querySelector('svg').replaceWith(icone.cloneNode(true));
      };
      const valider = e.target.closest('[data-valider], [data-regle]');
      if (valider) {
        const ligne = valider.closest('[data-ligne]');
        const zone = ligne.closest('[data-gestion]');
        const paiement = valider.hasAttribute('data-regle');
        const doitPayer = !paiement && ligne.dataset.role === 'nageur';
        const suite = ligne.querySelector('[data-supprimer]');
        ligne.querySelectorAll('[data-valider], [data-regle], [data-rappel]').forEach((b) => b.remove());
        if (doitPayer) {
          poserEtat(ligne, 'reglement', 'En attente de règlement');
          suite.insertAdjacentHTML('beforebegin', `<button class="bouton bouton-plein bouton-petit" type="button" data-regle>Règlement reçu<span class="sr"> de ${echapper(ligne.dataset.nom)}</span></button><button class="bouton bouton-ligne bouton-petit" type="button" data-rappel>Envoyer un rappel<span class="sr"> à ${echapper(ligne.dataset.nom)}</span></button>`);
          annoncer(zone, `${ligne.dataset.nom} : dossier validé, en attente de règlement.`);
          messageMembre(ligne, 'dossier-verifie');
        } else {
          poserEtat(ligne, 'valide', 'Validée');
          annoncer(zone, `${ligne.dataset.nom} : ${paiement ? 'règlement reçu, adhésion effective' : 'inscription validée'}.`);
          if (paiement) messageMembre(ligne, 'adhesion-effective');
        }
        apresAction(zone, ligne, ligne.querySelector('[data-regle], [data-supprimer]'));
        return;
      }
      const rappel = e.target.closest('[data-rappel]');
      if (rappel) {
        const ligne = rappel.closest('[data-ligne]');
        annoncer(ligne.closest('[data-gestion]'), `${ligne.dataset.nom} : rappel de règlement (maquette, rien n'est envoyé).`);
        messageMembre(ligne, 'rappel-reglement');
        return;
      }
      const exporter = e.target.closest('[data-export-csv]');
      if (exporter) {
        const zone = exporter.closest('[data-gestion]');
        const lignes = [...zone.querySelectorAll('[data-lignes] > [data-ligne]:not([hidden]):not(.filtre-cache)')];
        const choisi = (ligne, nom) => ligne.querySelector(`select[name="${nom}"]`)?.selectedOptions[0]?.textContent.trim() || '';
        const donnees = lignes.map((l) => {
          const [prenom, ...reste] = l.dataset.nom.split(' ');
          return [prenom, reste.join(' '), l.querySelector('.membre-nom > span:not(.membre-licence)')?.textContent.trim() || '', choisi(l, 'role[]'), choisi(l, 'groupe[]'), l.querySelector('[data-etat-texte]')?.textContent.trim() || '', l.dataset.licence || ''];
        });
        const csv = '﻿' + [['Prénom', 'Nom', 'Adresse e-mail', 'Rôle', 'Groupe', 'Inscription', 'N° de licence'], ...donnees].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(';')).join('\r\n');
        const lien = document.createElement('a');
        lien.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
        lien.download = `membres-club-${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.append(lien);
        lien.click();
        lien.remove();
        setTimeout(() => URL.revokeObjectURL(lien.href), 1000);
        annoncer(zone, `Liste exportée : ${donnees.length} personne${donnees.length > 1 ? 's' : ''}.`);
        return;
      }

      const fleche = e.target.closest('[data-monter], [data-descendre]');
      if (fleche) {
        if (fleche.getAttribute('aria-disabled') !== 'true') deplacer(fleche, fleche.hasAttribute('data-monter') ? -1 : 1);
        return;
      }

      const retirer = e.target.closest('[data-retirer]');
      if (retirer) {
        const ligne = retirer.closest('[data-ligne]');
        const liste = ligne.parentElement;
        const voisine = ligne.nextElementSibling?.matches('[data-ligne]') ? ligne.nextElementSibling : ligne.previousElementSibling;
        annoncer(retirer.closest('form'), 'Ligne supprimée.');
        ligne.remove();
        if (liste.hasAttribute('data-ordre')) majFleches(liste);
        (voisine?.querySelector('input, button') || liste.nextElementSibling)?.focus();
        return;
      }
      const ajouter = e.target.closest('[data-ajouter]');
      if (ajouter) {
        const liste = ajouter.dataset.ajouter ? document.getElementById(ajouter.dataset.ajouter) : ajouter.previousElementSibling;
        const modele = liste.querySelector(':scope > template');
        const ligne = modele.content.firstElementChild.cloneNode(true);
        liste.insertBefore(ligne, modele);
        if (liste.hasAttribute('data-ordre')) majFleches(liste);
        ligne.querySelector('input, select').focus();
        annoncer(ajouter.closest('form'), 'Ligne ajoutée.');
        return;
      }

      const nouvelle = e.target.closest('[data-nouvelle-partie]');
      if (nouvelle) {
        const zone = nouvelle.closest('[data-gestion]');
        const liste = zone.querySelector('[data-lignes]');
        const partie = document.getElementById(`partie-${nouvelle.dataset.nouvellePartie}`).content.firstElementChild.cloneNode(true);
        if (!liste.hasAttribute('data-ordre')) partie.querySelectorAll('[data-monter], [data-descendre]').forEach((b) => b.remove());
        liste.append(partie);
        partie.querySelectorAll('textarea[data-editeur]').forEach(initEditeur);
        if (liste.hasAttribute('data-ordre')) majFleches(liste);
        nouvelle.closest('details').open = false;
        partie.querySelector('input, select, [contenteditable]')?.focus();
        annoncer(zone, `${partie.dataset.nom} : ajoutée à la page.`);
        return;
      }

      const retirerPhoto = e.target.closest('[data-retirer-photo]');
      if (retirerPhoto) {
        const form = retirerPhoto.closest('form');
        const n = Number(retirerPhoto.dataset.retirerPhoto);
        URL.revokeObjectURL(photosChoisies[n].url);
        photosChoisies.splice(n, 1);
        garderDansLeChamp(form.querySelector('[data-photos-input]'));
        dessinerPhotos(form);
        form.querySelector('[data-photos-input]').focus();
      }
    });

    admin.addEventListener('change', (e) => {
      const f = e.target;
      if (f.matches('[data-menu-select]')) {
        const champ = f.closest('.admin-bloc').querySelector('[data-nouveau-menu]');
        champ.hidden = f.value !== '__nouveau__';
        champ.querySelector('input').required = f.value === '__nouveau__';
      }
      if (f.matches('[data-lien-type]')) montrerLien(f.closest('form'));
      if (f.matches('[data-style]')) f.closest('.admin-style').querySelector('.admin-style-apercu').dataset[f.dataset.style] = f.value;
      if (f.matches('[data-role-select]')) {
        const ligne = f.closest('[data-ligne]');
        ligne.dataset.role = f.value;
        ligne.dataset.equipe = f.selectedOptions[0].dataset.equipe;
        apresAction(ligne.closest('[data-gestion]'), ligne, f);
      }
      if (f.matches('[data-apercu-image]') && f.files[0]) {
        let zone = f.parentElement;
        while (zone && !zone.querySelector('[data-apercu]')) zone = zone.parentElement;
        const figure = zone.querySelector('[data-apercu]');
        const image = figure.querySelector('img');
        image.src = URL.createObjectURL(f.files[0]);
        image.alt = `Aperçu : ${f.files[0].name}`;
        image.hidden = false;
        figure.querySelector('figcaption').textContent = f.files[0].name;
      }
      if (f.matches('[data-photos-input]')) {
        [...f.files].forEach((fichier) => photosChoisies.push({ fichier, nom: fichier.name, url: URL.createObjectURL(fichier) }));
        garderDansLeChamp(f);
        f.closest('form').querySelector('#e-photos').hidden = true;
        dessinerPhotos(f.closest('form'));
      }
    });
    const photosChoisies = [];
    const garderDansLeChamp = (champ) => {
      try {
        const lot = new DataTransfer();
        photosChoisies.forEach((p) => lot.items.add(p.fichier));
        champ.files = lot.files;
      } catch (erreur) {}
    };
    const dessinerPhotos = (form) => {
      const liste = form.querySelector('.vignettes');
      liste.replaceChildren(...photosChoisies.map((p, n) => {
        const li = document.createElement('li');
        const image = document.createElement('img');
        image.src = p.url;
        image.alt = '';
        const bouton = document.createElement('button');
        bouton.type = 'button';
        bouton.dataset.retirerPhoto = String(n);
        bouton.setAttribute('aria-label', `Retirer la photo ${p.nom}`);
        bouton.textContent = '×';
        li.append(image, bouton);
        return li;
      }));
      const k = photosChoisies.length;
      form.querySelector('[data-compte-photos]').textContent = k ? `${k} photo${k > 1 ? 's prêtes' : ' prête'} à envoyer.` : 'Aucune photo choisie.';
    };
    document.querySelectorAll('.depot').forEach((depot) => {
      ['dragenter', 'dragover'].forEach((nom) => depot.addEventListener(nom, () => depot.classList.add('survol')));
      ['dragleave', 'drop'].forEach((nom) => depot.addEventListener(nom, () => depot.classList.remove('survol')));
    });

    const ajoutMembre = document.querySelector('form[data-ajout-membre]');
    if (ajoutMembre) {
      const nomPhoto = ajoutMembre.querySelector('[data-membre-photo-nom]');
      ajoutMembre.querySelector('[data-membre-photo]')?.addEventListener('change', (e) => { nomPhoto.textContent = e.target.files[0] ? e.target.files[0].name : 'Aucune photo choisie'; });
      ajoutMembre.addEventListener('submit', (e) => {
        e.preventDefault();
        const zone = ajoutMembre.closest('[data-gestion]');
        const champ = ajoutMembre.elements;
        const personne = { prenom: champ.prenom.value.trim(), nom: champ.nom.value.trim(), mail: champ.mail.value.trim(), role: champ.role.value, groupe: champ.groupe.value };
        const nom = `${personne.prenom} ${personne.nom}`;
        const ligne = window.Essai.creerMembre(zone.querySelector('[data-lignes]'), personne);
        window.Essai.garderMembre(ligne, personne, champ.photo?.files?.[0]);
        ajoutMembre.reset();
        nomPhoto.textContent = 'Aucune photo choisie';
        ajoutMembre.closest('details').open = false;
        appliquer(zone);
        annoncer(zone, `${nom} : ajouté(e) à la liste, inscription à valider.`);
        ligne.querySelector('[data-valider]').focus();
      });
    }

    const mailNageurs = document.querySelector('form[data-mail-nageurs]');
    if (mailNageurs) {
      const zone = mailNageurs.closest('[data-gestion]');
      const f = mailNageurs.elements;
      const destinataires = () => [...zone.querySelectorAll('[data-lignes] > [data-ligne]:not([hidden])')]
        .filter((l) => f.a.value === 'tous' || (l.dataset.role === 'nageur' && (f.a.value === 'nageurs' || f.a.value === `groupe:${l.querySelector('select[name="groupe[]"]').value}`)))
        .map((l) => ({ nom: l.dataset.nom, mail: l.querySelector('.membre-nom > span:last-child').textContent.trim() }));
      const majMail = () => {
        const d = destinataires();
        mailNageurs.querySelector('[data-mail-compte]').textContent = d.length ? `${d.length} personne${d.length > 1 ? 's' : ''} : ${d.map((p) => p.nom).join(', ')}.` : 'Personne dans ce groupe pour l\'instant.';
        mailNageurs.querySelector('[data-mail-lien]').href = `mailto:?bcc=${d.map((p) => encodeURIComponent(p.mail)).join(',')}&subject=${encodeURIComponent(f.objet.value)}&body=${encodeURIComponent(f.message.value)}`;
      };
      ['input', 'change'].forEach((nom) => mailNageurs.addEventListener(nom, majMail));
      ['change', 'click'].forEach((nom) => zone.addEventListener(nom, () => setTimeout(majMail)));
      mailNageurs.addEventListener('submit', (e) => {
        e.preventDefault();
        const erreur = mailNageurs.querySelector('#e-mail-nageurs');
        const succes = mailNageurs.querySelector('.succes');
        const d = destinataires();
        const [texte, champ] = !d.length ? ['Personne ne recevrait ce message : choisissez d\'autres destinataires.', f.a]
          : !f.objet.value.trim() ? ['Écrivez l\'objet du message.', f.objet] : !f.message.value.trim() ? ['Écrivez le message.', f.message] : ['', null];
        [f.objet, f.message].forEach((c) => c.setAttribute('aria-invalid', String(c === champ)));
        erreur.textContent = texte;
        erreur.hidden = !texte;
        succes.hidden = Boolean(texte);
        if (champ) { champ.focus(); return; }
        succes.querySelector('p').textContent = `Maquette : rien n'est envoyé. Ce message partirait à ${d.length} personne${d.length > 1 ? 's' : ''}, en copie cachée : ${d.map((p) => p.nom).join(', ')}.`;
        f.objet.value = '';
        f.message.value = '';
        majMail();
        succes.focus();
      });
      majMail();
    }

    const editeurs = new Map();
    let nbEditeurs = 0;
    const initEditeur = (texte) => {
      if (!texte.id) texte.id = `ed-${++nbEditeurs}`;
      const etiquette = document.querySelector(`label[for="${texte.id}"]`) || texte.closest('.admin-champ')?.querySelector('[data-etiquette-editeur]');
      if (etiquette && !etiquette.id) etiquette.id = `l-${texte.id}`;
      if (etiquette && etiquette.tagName === 'LABEL' && !etiquette.htmlFor) etiquette.htmlFor = texte.id;
      const barre = document.createElement('div');
      barre.className = 'editeur-barre';
      barre.setAttribute('role', 'toolbar');
      barre.setAttribute('aria-label', 'Mise en forme du texte');
      [['Titre', 'formatBlock', 'h3'], ['Gras', 'bold'], ['Italique', 'italic'], ['Liste', 'insertUnorderedList']].forEach(([nom, commande, valeur]) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = nom;
        b.dataset.commande = commande;
        if (valeur) b.dataset.valeur = valeur;
        barre.append(b);
      });
      const zone = document.createElement('div');
      zone.className = 'editeur-zone prose';
      zone.contentEditable = 'true';
      zone.setAttribute('role', 'textbox');
      zone.setAttribute('aria-multiline', 'true');
      if (etiquette) zone.setAttribute('aria-labelledby', etiquette.id);
      if (texte.getAttribute('aria-describedby')) zone.setAttribute('aria-describedby', texte.getAttribute('aria-describedby'));
      zone.dataset.vide = texte.placeholder;
      zone.innerHTML = texte.value;
      texte.hidden = true;
      texte.after(barre, zone);
      etiquette?.addEventListener('click', (e) => { e.preventDefault(); zone.focus(); });
      barre.addEventListener('mousedown', (e) => e.preventDefault());
      barre.addEventListener('click', (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        zone.focus();
        document.execCommand(b.dataset.commande, false, b.dataset.valeur || null);
      });
      zone.addEventListener('input', () => { texte.value = zone.innerHTML; });
      editeurs.set(texte, zone);
    };
    document.querySelectorAll('textarea[data-editeur]').forEach(initEditeur);
    const texte = document.querySelector('form[data-article] textarea[data-editeur]');
    const zoneTexte = texte ? editeurs.get(texte) : null;
    const donnees = document.getElementById('donnees-articles');
    const formArticle = document.querySelector('form[data-article]');
    if (donnees && formArticle) {
      const a = window.Essai.articleEdite(JSON.parse(donnees.textContent));
      if (a) {
        const champ = formArticle.elements;
        champ.titre.value = a.titre;
        formArticle.querySelectorAll('[name=categorie]').forEach((c) => { c.checked = a.categories.includes(c.value); });
        champ.date.value = a.date;
        champ.evenement.value = a.evenement;
        texte.value = a.contenu;
        if (zoneTexte) zoneTexte.innerHTML = a.contenu;
        document.querySelector('[data-statut]').textContent = 'Modifier l\'article';
        if (a.image) {
          const figure = formArticle.querySelector('[data-apercu]');
          figure.querySelector('img').src = a.image;
          figure.querySelector('img').hidden = false;
          figure.querySelector('figcaption').textContent = 'Image actuelle';
        }
      }
    }

    admin.addEventListener('submit', (e) => {
      const form = e.target;
      if (!form.matches('[data-admin]')) return;
      e.preventDefault();
      const brouillon = e.submitter?.hasAttribute('formnovalidate');
      if (form.matches('[data-photos]') && !photosChoisies.length) {
        const erreur = form.querySelector('#e-photos');
        erreur.textContent = 'Choisissez au moins une photo.';
        erreur.hidden = false;
        form.querySelector('[data-photos-input]').focus();
        return;
      }
      if (form.matches('[data-article]') && !brouillon && !(zoneTexte ? zoneTexte.textContent : texte.value).trim()) {
        const erreur = form.querySelector('#e-art-contenu');
        erreur.textContent = 'Écrivez le texte de l\'article avant de le publier.';
        erreur.hidden = false;
        (zoneTexte || texte).focus();
        return;
      }
      const succes = form.closest('section').querySelector('.succes');
      if (form.matches('[data-emails], [data-droits], [data-evenements], [data-lien]')) {
        const r = form.matches('[data-emails]') ? window.Essai.enregistrerEmails(form) : form.matches('[data-droits]') ? window.Essai.enregistrerDroits(form) : form.matches('[data-evenements]') ? window.Essai.enregistrerEvenements(form) : window.Essai.enregistrerLien(form);
        succes.querySelector('p').textContent = r.message;
        succes.setAttribute('role', r.ok ? 'status' : 'alert');
        succes.hidden = false;
        succes.focus();
        window.Essai.bandeau();
        return;
      }
      if (form.matches('[data-menu-ordre]')) {
        const r = window.Essai.enregistrerMenu(form);
        succes.querySelector('p').textContent = r.message;
        succes.hidden = false;
        succes.focus();
        window.Essai.bandeau();
        return;
      }
      if (form.matches('[data-page]')) {
        window.Essai.enregistrerPage(form, Boolean(brouillon)).then((r) => {
          const p = succes.querySelector('p');
          p.textContent = `${r.message} `;
          if (r.ok && r.lien) { const a = document.createElement('a'); a.href = r.lien; a.textContent = 'Voir la page'; p.append(a); }
          succes.setAttribute('role', r.ok ? 'status' : 'alert');
          succes.hidden = false;
          succes.focus();
          window.Essai.bandeau();
        });
        return;
      }
      if (form.matches('[data-article]')) {
        window.Essai.enregistrerArticle(form, Boolean(brouillon), zoneTexte).then((r) => {
          const p = succes.querySelector('p');
          p.textContent = `${r.message} `;
          if (r.ok && !r.brouillon) { const lien = document.createElement('a'); lien.href = r.lien; lien.textContent = 'Voir l\'article'; p.append(lien); }
          succes.setAttribute('role', r.ok ? 'status' : 'alert');
          succes.hidden = false;
          succes.focus();
          window.Essai.bandeau();
        });
        return;
      }
      if (e.submitter?.dataset.message) succes.querySelector('p').textContent = e.submitter.dataset.message;
      succes.hidden = false;
      succes.focus();
    });
  }

  const visionneuse = document.querySelector('.visionneuse');
  if (visionneuse && typeof visionneuse.showModal === 'function') {
    const image = visionneuse.querySelector('img');
    const legende = visionneuse.querySelector('figcaption');
    let liens = [];
    let courant = 0;
    const montrer = (n) => {
      courant = (n + liens.length) % liens.length;
      image.src = liens[courant].href;
      legende.textContent = `Photo ${courant + 1} sur ${liens.length}`;
      new Image().src = liens[(courant + 1) % liens.length].href;
    };
    document.querySelectorAll('.galerie a').forEach((a) => a.addEventListener('click', (e) => {
      e.preventDefault();
      liens = [...a.closest('.galerie').querySelectorAll('a')];
      montrer(liens.indexOf(a));
      visionneuse.showModal();
    }));
    visionneuse.querySelector('.v-prec').addEventListener('click', () => montrer(courant - 1));
    visionneuse.querySelector('.v-suiv').addEventListener('click', () => montrer(courant + 1));
    visionneuse.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') montrer(courant - 1);
      if (e.key === 'ArrowRight') montrer(courant + 1);
    });
    visionneuse.addEventListener('click', (e) => { if (e.target === visionneuse) visionneuse.close(); });
  }
  const CLE_THEME = 'club-theme';
  const lireTheme = () => { try { return JSON.parse(localStorage.getItem(CLE_THEME)); } catch (erreur) { return null; } };
  const effacerTheme = () => {
    try { localStorage.removeItem(CLE_THEME); } catch (erreur) {}
    document.getElementById('theme-perso')?.remove();
    window.Essai.bandeau();
  };
  let retourAuStyleDuClub = () => {};
  const montrerRappel = () => window.Essai.bandeau();

  const formTheme = document.querySelector('form[data-apparence]');
  if (formTheme) {
    const donnees = JSON.parse(document.getElementById('donnees-theme').textContent);
    const D = donnees.defaut;
    const apercu = document.querySelector('[data-apercu-theme]');
    const sombre = () => window.matchMedia('(prefers-color-scheme: dark)').matches;
    const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const rgbHex = (c) => `#${c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`;
    const lumiere = (h) => { const [r, g, b] = hexRgb(h).map((v) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const contraste = (a, b) => { const [x, y] = [lumiere(a), lumiere(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
    const melange = (a, b, p) => rgbHex(hexRgb(a).map((v, i) => v + (hexRgb(b)[i] - v) * p));
    const corriger = (couleur, fond, mini, vers) => { let c = couleur; for (let p = 0; p <= 1 && contraste(c, fond) < mini; p += 0.02) c = melange(couleur, vers, p); return c; };
    const virgule = (n) => n.toFixed(1).replace('.', ',');

    const etat = { ...D, ...(lireTheme()?.etat || {}) };
    const refus = {
      principale: (c) => (contraste(c, '#ffffff') < 4.5 ? `Cette couleur est trop claire pour du texte blanc dessus (contraste ${virgule(contraste(c, '#ffffff'))} sur 4,5 : les boutons seraient illisibles). Choisissez-en une plus foncée.` : ''),
      fonce: (c) => (contraste(c, '#a3b4ca') < 4.5 ? `Cette couleur n'est pas assez foncée : le texte clair posé dessus (contraste ${virgule(contraste(c, '#a3b4ca'))} sur 4,5) ne serait pas lisible. Choisissez-en une plus foncée.` : ''),
    };

    const construire = (e) => {
      const pt = donnees.polices_titre[e.police_titre];
      const c = donnees.coins[e.coins];
      const o = donnees.ombres[e.ombres];
      return {
        commun: `--rouge:${e.principale};--rouge-survol:${melange(e.principale, '#000000', 0.12)};--marine:${e.fonce};--f-titre:${pt.pile};--f-texte:${donnees.polices_texte[e.police_texte].pile};`
          + `--echelle-titre:${pt.echelle};--casse:${e.casse === 'normale' ? 'none' : 'uppercase'};--r1:${c.r1}px;--r2:${c.r2}px;--r-bouton:${donnees.boutons[e.boutons].rayon};`,
        clair: `--rouge-texte:${corriger(e.principale, '#f1f4f8', 4.5, '#000000')};--pied:${e.fonce};--encre:${e.fonce};--focus:${e.fonce};--ombre:${o.clair};`,
        sombre: `--rouge-texte:${corriger(e.principale, '#0e1c2e', 4.5, '#ffffff')};--pied:${melange(e.fonce, '#000000', 0.5)};--ombre:${o.sombre};`,
        pourcent: donnees.tailles[e.taille].pourcent,
      };
    };
    const css = (e) => { const v = construire(e); return `:root{${v.commun}}@media (prefers-color-scheme: light){:root{${v.clair}}}@media (prefers-color-scheme: dark){:root{${v.sombre}}}html{font-size:${v.pourcent}%}`; };
    const montrer = () => {
      const v = construire(etat);
      apercu.style.cssText = v.commun + (sombre() ? v.sombre : v.clair);
      apercu.style.zoom = String(v.pourcent / 100);
    };

    const blocs = [...formTheme.querySelectorAll('[data-choix-couleur]')];
    const cleDe = (bloc) => (bloc.dataset.choixCouleur === 'couleur-principale' ? 'principale' : 'fonce');
    const poserCouleur = (bloc, couleur) => {
      const cle = cleDe(bloc);
      const champ = bloc.querySelector('input[type=color]');
      const alerte = bloc.querySelector('[data-alerte]');
      const message = refus[cle](couleur);
      champ.value = couleur;
      alerte.textContent = message;
      alerte.hidden = !message;
      if (message) champ.setAttribute('aria-invalid', 'true'); else champ.removeAttribute('aria-invalid');
      if (message) return;
      etat[cle] = couleur;
      bloc.querySelectorAll('.pastille-bouton').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.couleur === couleur)));
      montrer();
    };
    blocs.forEach((bloc) => {
      bloc.addEventListener('click', (e) => { const b = e.target.closest('.pastille-bouton'); if (b) poserCouleur(bloc, b.dataset.couleur); });
      bloc.querySelector('input[type=color]').addEventListener('input', (e) => poserCouleur(bloc, e.target.value));
    });
    const CHAMPS = { 'police-titre': 'police_titre', 'police-texte': 'police_texte', taille: 'taille', casse: 'casse', coins: 'coins', boutons: 'boutons', ombres: 'ombres' };
    formTheme.addEventListener('change', (e) => { const cle = CHAMPS[e.target.name]; if (cle) { etat[cle] = e.target.value; montrer(); } });
    const remplirControles = () => {
      Object.entries(CHAMPS).forEach(([nom, cle]) => { const r = formTheme.querySelector(`input[name="${nom}"][value="${etat[cle]}"]`); if (r) r.checked = true; });
      blocs.forEach((bloc) => poserCouleur(bloc, etat[cleDe(bloc)]));
      montrer();
    };
    remplirControles();

    const succes = formTheme.closest('section').querySelector('.succes');
    const dire = (texte) => { succes.querySelector('p').firstChild.textContent = texte; succes.hidden = false; succes.focus(); formTheme.querySelector('[data-etat-theme]').textContent = texte; };
    formTheme.addEventListener('submit', (e) => {
      e.preventDefault();
      if (Object.keys(D).every((k) => etat[k] === D[k])) { effacerTheme(); dire('C\'est le style du club : le site garde son style. '); return; }
      try { localStorage.setItem(CLE_THEME, JSON.stringify({ etat: { ...etat }, css: css(etat) })); } catch (erreur) { dire('Ce navigateur ne permet pas de garder le style d\'essai. '); return; }
      document.getElementById('theme-perso')?.remove();
      const style = document.createElement('style');
      style.id = 'theme-perso';
      style.textContent = css(etat);
      document.head.append(style);
      montrerRappel();
      dire('Style appliqué sur tout le site, dans ce navigateur. Maquette : rien n\'est enregistré sur le serveur. ');
    });
    retourAuStyleDuClub = () => { Object.assign(etat, D); remplirControles(); dire('Le site a retrouvé le style du club. '); };
    formTheme.querySelector('[data-theme-reinit]').addEventListener('click', () => { effacerTheme(); retourAuStyleDuClub(); });
  }

})();
