// Affiche les projets listés dans projets.json (positions pour une image de 1920 x 1080).
// La liste est relue chaque minute : un projet ajouté, déplacé ou coupé change sans toucher aux autres.
(() => {
  const ecran = document.getElementById('ecran'), cadres = new Map();
  let version = null, projetsActifs = [], duel = false;

  function ajuster() { ecran.style.transform = `scale(${Math.min(innerWidth / 1920, innerHeight / 1080)})`; }
  addEventListener('resize', ajuster);
  ajuster();

  function afficher(projets) {
    const actifs = projetsActifs = projets.filter((p) => p.actif);
    for (const [nom, cadre] of cadres) {
      if (!actifs.some((p) => p.nom === nom)) { cadre.remove(); cadres.delete(nom); if (nom === 'duel') duel = false; }
    }
    for (const p of actifs) {
      let cadre = cadres.get(p.nom);
      if (!cadre) {
        cadre = document.createElement('iframe');
        cadre.title = p.nom;
        cadre.allow = 'autoplay';
        cadres.set(p.nom, cadre);
        ecran.append(cadre);
      }
      Object.assign(cadre.style, { left: `${p.x}px`, top: `${p.y}px`, width: `${p.largeur}px`, height: `${p.hauteur}px` });
      if (cadre.src !== p.url) cadre.src = p.url;
    }
    placer();
  }

  // Pendant un duel (bande en bas de l'écran), les projets qui ont « remonte » montent d'autant de pixels.
  function placer() {
    for (const p of projetsActifs) {
      const cadre = cadres.get(p.nom);
      cadre.style.transition = 'transform .5s';
      cadre.style.transform = duel && p.remonte ? `translateY(-${p.remonte}px)` : '';
    }
  }
  addEventListener('message', (e) => {
    if (e.source !== cadres.get('duel')?.contentWindow || typeof e.data?.duel !== 'boolean') return;
    duel = e.data.duel;
    placer();
  });

  async function relire() {
    try {
      const rep = await fetch(`projets.json?t=${Date.now()}`, { cache: 'no-store' });
      if (!rep.ok) return;
      const liste = await rep.json();
      if (version !== null && liste.version !== version) {
        // Changer « version » recharge toute la page (après une modification de ecran.js ou index.html).
        await Promise.all(['index.html', './', 'ecran.js'].map((f) => fetch(f, { cache: 'reload' })));
        location.reload();
        return;
      }
      version = liste.version;
      afficher(liste.projets);
    } catch { /* réseau coupé ou liste illisible : on garde l'affichage actuel */ }
  }
  relire();
  setInterval(relire, 60000);

  if (new URLSearchParams(location.search).has('essai')) {
    document.body.classList.add('essai');
    const b = document.createElement('button');
    b.id = 'lancer';
    b.textContent = 'Lancer la roue';
    b.onclick = () => cadres.get('roue')?.contentWindow.roue.lancer('');
    document.body.append(b);
  }
  window.ecran = { relire };
})();
