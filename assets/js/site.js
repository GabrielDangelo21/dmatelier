/* DM Atelier — configurateur du kit et liens WhatsApp (questions, envoi du logo après paiement). */

// Numéro WhatsApp Business de la boutique, format international sans + ni espaces.
// VIDE tant que le numéro n'existe pas : WhatsApp demande alors à qui envoyer.
const WHATSAPP = "32493733912"; // provisório: número do Gabriel até o WhatsApp Business da loja existir

// Prix (flyer DM Atelier, 25/11) : kit normal gravé Dayse Marques, puis les options.
const PRIX = { kit: 119, perso: 20, couleurs: 10 };

// Messages WhatsApp, dans la langue de la page (<html lang>). WhatsApp sert aux questions et à
// l'envoi du logo APRÈS le paiement : la commande se passe toujours par le panier.
const TEXTES = {
  fr: {
    question: "Bonjour DM Atelier, j'ai une question : ",
    logo: "Bonjour DM Atelier ! J'ai payé ma commande et je vous envoie mon logo à graver sur le support.\nNom utilisé pour la commande : ",
    kit: "Kit",
    perso: "Personnalisation (nom ou logo)",
    ongles: "Ongles en couleur",
  },
  nl: { question: "Hallo DM Atelier, ik heb een vraag: " },
  de: { question: "Hallo DM Atelier, ich habe eine Frage: " },
  en: { question: "Hello DM Atelier, I have a question: " },
};
const T = TEXTES[document.documentElement.lang] || TEXTES.fr;

const waLien = (texte) =>
  (WHATSAPP ? `https://wa.me/${WHATSAPP}` : "https://wa.me/") + "?text=" + encodeURIComponent(texte);

// Le nom tapé suit la visiteuse quand elle change de langue.
function garderGravureDansLangues(valeur) {
  document.querySelectorAll(".langues a[hreflang]").forEach((a) => {
    const url = new URL(a.getAttribute("href"), location.href);
    if (valeur) url.searchParams.set("gravure", valeur); else url.searchParams.delete("gravure");
    a.href = url.pathname + url.search;
  });
}

document.querySelectorAll("[data-wa-question]").forEach((a) => {
  a.href = waLien(T.question);
});
document.querySelectorAll("[data-wa-logo]").forEach((a) => { a.href = waLien(T.logo || T.question); });

// Vidéo : lecture automatique sans son, sauf si la visiteuse a réduit les animations.
// Le bouton met en pause et relance.
const calme = matchMedia("(prefers-reduced-motion: reduce)");
document.querySelectorAll("video[data-auto]").forEach((video) => {
  const bouton = video.parentElement.querySelector(".pause");
  const etat = () => {
    const enPause = video.paused;
    bouton.classList.toggle("lire", enPause);
    bouton.setAttribute("aria-label", enPause ? bouton.dataset.lire : bouton.dataset.pause);
  };
  bouton.hidden = false;
  bouton.addEventListener("click", () => { video.paused ? video.play() : video.pause(); });
  video.addEventListener("play", etat);
  video.addEventListener("pause", etat);
  if (!calme.matches) video.play().catch(() => {});
  etat();
});

// Logo de la cliente : lu sur son appareil, jamais envoyé.
// Transformé en marque d'une couleur (comme une gravure) et posé sur la face du support.
let logoCharge = false;
function gravureDuLogo(img) {
  const w0 = img.naturalWidth || 600, h0 = img.naturalHeight || 300;
  const k = Math.min(1, 900 / w0, 400 / h0);
  const w = Math.max(1, Math.round(w0 * k)), h = Math.max(1, Math.round(h0 * k));
  const tmp = document.createElement("canvas");
  tmp.width = w; tmp.height = h;
  const ctx = tmp.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, w, h);
  const d = ctx.getImageData(0, 0, w, h), px = d.data;
  // Fond transparent ? On garde la forme. Sinon on sépare l'encre du fond par la luminosité.
  let transparents = 0;
  for (let i = 3; i < px.length; i += 4) if (px[i] < 200) transparents++;
  const parAlpha = transparents > (w * h) * 0.02;
  const lum = (i) => 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
  let fond = 0;
  if (!parAlpha) {
    const coins = [0, (w - 1) * 4, (h - 1) * w * 4, ((h - 1) * w + w - 1) * 4];
    fond = coins.reduce((a, i) => a + lum(i), 0) / 4;
  }
  let x0 = w, y0 = h, x1 = -1, y1 = -1, somme = 0, n = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    const encre = parAlpha ? px[i + 3] > 128 : Math.abs(lum(i) - fond) > 48;
    px[i] = 24; px[i + 1] = 25; px[i + 2] = 28; px[i + 3] = encre ? 205 : 0;
    if (encre) { somme += x; n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  if (x1 < 0) return null;
  ctx.putImageData(d, 0, 0);
  const out = document.querySelector("#logo-canvas");
  out.width = x1 - x0 + 1; out.height = y1 - y0 + 1;
  out.getContext("2d").drawImage(tmp, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
  // Centrage optique : un logo plus lourd d'un côté (pastille + texte fin) paraît décentré
  // si on centre sa boîte. On le décale vers le côté léger, sans dépasser 12 % de sa largeur.
  const ecart = (somme / n - (x0 + x1) / 2) / out.width;
  out.style.translate = `${Math.max(-12, Math.min(12, -ecart * 60)).toFixed(1)}% 0`;
  return out;
}

// Page du kit
const couleursOngles = {};
const form = document.querySelector("#config");
if (form) {
  const champ = form.querySelector("#gravure");
  const depuisUrl = new URLSearchParams(location.search).get("gravure");
  if (depuisUrl) champ.value = depuisUrl.slice(0, Number(champ.maxLength) || 16);

  const choisi = (nom) => form.querySelector(`input[name="${nom}"]:checked`);

  // Embouts : la cliente en choisit exactement 6 parmi 9.
  const EMBOUTS_KIT = 6;
  const cases = [...form.querySelectorAll('input[name="embout"]')];
  const compteur = form.querySelector("#emb-compteur");
  const aviso = form.querySelector("#emb-aviso");
  const embouts = () => cases.filter((c) => c.checked).map((c) => Number(c.value)).sort((a, b) => a - b);
  const majEmbouts = () => {
    const n = embouts().length;
    if (compteur) compteur.textContent = compteur.dataset.modele.replace("{n}", n).replace("{total}", EMBOUTS_KIT);
  };
  const avisar = (texte) => { aviso.textContent = texte; aviso.hidden = false; };
  cases.forEach((c) => c.addEventListener("change", () => {
    if (c.checked && embouts().length > EMBOUTS_KIT) {
      c.checked = false;
      avisar(aviso.dataset.cheio);
    } else aviso.hidden = true;
    majEmbouts();
  }));
  majEmbouts();
  // Pas de commande sans les 6 embouts. Dit combien il en manque.
  const emboutsComplets = () => {
    const manque = EMBOUTS_KIT - embouts().length;
    if (!cases.length || manque === 0) return true;
    avisar(manque === 1 ? aviso.dataset.falta1 : aviso.dataset.falta.replace("{x}", manque));
    form.querySelector("#embouts").scrollIntoView({ behavior: calme.matches ? "auto" : "smooth", block: "start" });
    aviso.focus({ preventScroll: true });
    return false;
  };

  // Autre couleur d'anneaux : la cliente doit écrire laquelle.
  const anneauAutre = form.querySelector("#anneau-autre");
  const anneauCouleur = form.querySelector("#anneau-couleur");
  const anneauAviso = form.querySelector("#anneau-aviso");
  const autreAnneau = () => choisi("anneaux").value === "Autre";
  anneauCouleur.addEventListener("input", () => { anneauAviso.hidden = true; });
  const anneauComplet = () => {
    if (!autreAnneau() || anneauCouleur.value.trim()) return true;
    anneauAviso.hidden = false;
    anneauCouleur.focus();
    return false;
  };

  const maj = () => {
    const nom = champ.value.trim();
    anneauAutre.hidden = !autreAnneau();
    const perso = !!(nom || logoCharge), coul = Object.values(couleursOngles).some(Boolean);
    const total = PRIX.kit + (perso ? PRIX.perso : 0) + (coul ? PRIX.couleurs : 0);
    const eur = (n) => `${n} €`; // espace insécable : « 20 € » ne se coupe pas
    const prix = form.querySelector("#prix"), detail = form.querySelector("#prix-detail");
    if (prix) {
      prix.textContent = eur(total);
      const bas = form.querySelector("#total-bas"); if (bas) bas.textContent = eur(total);
      const parts = [`${T.kit || "Kit"} ${eur(PRIX.kit)}`];
      if (perso) parts.push(`${(T.perso || "").toLowerCase()} +${eur(PRIX.perso)}`);
      if (coul) parts.push(`${(T.ongles || "").toLowerCase()} +${eur(PRIX.couleurs)}`);
      detail.textContent = parts.join(", ");
      detail.hidden = parts.length === 1;
    }
    garderGravureDansLangues(nom);
  };
  form.addEventListener("input", maj);
  form.addEventListener("change", maj);

  // « Ajouter au panier » : le kit part avec ses choix (nom, anneaux, couleur de chaque ongle).
  const ajouterKit = form.querySelector("#payer");
  if (ajouterKit) {
    // panier.js est chargé après ce fichier : on cherche Panier au moment du clic.
    ajouterKit.addEventListener("click", () => {
      if (typeof Panier === "undefined") return;
      if (!emboutsComplets() || !anneauComplet()) return;
      const choix = embouts();
      const ongles = Object.fromEntries(Object.entries(couleursOngles).filter(([, c]) => c));
      Panier.ajouter({ type: "kit", qte: 1, opts: {
        nom: champ.value.trim(),
        anneaux: autreAnneau() ? "Autre" : "Rouge",
        ...(autreAnneau() ? { anneauxCouleur: anneauCouleur.value.trim() } : {}),
        ...(logoCharge ? { logo: true } : {}), // le fichier arrive par WhatsApp après le paiement
        embouts: choix, ongles,
      } });
      const ok = form.querySelector("#kit-ajoute");
      ok.hidden = false;
      ok.focus();
    });
  }

  // Forme + couleur : on choisit un ongle, puis sa couleur. Chaque ongle garde la sienne.
  form.querySelectorAll('input[name="ongle-actif"]').forEach((i) => { couleursOngles[i.value] = ""; });
  const etape = form.querySelector("#ongle-etape");
  const actif = () => form.querySelector('input[name="ongle-actif"]:checked');
  form.querySelectorAll('input[name="ongle-actif"]').forEach((i) => i.addEventListener("change", () => {
    etape.textContent = etape.dataset.modele.replace("{nom}", i.dataset.nom);
    const c = couleursOngles[i.value];
    const radio = [...form.querySelectorAll('input[name="couleur-ongle"]')].find((r) => r.value === c);
    if (radio) radio.checked = true;
  }));
  form.querySelectorAll('input[name="couleur-ongle"]').forEach((r) => r.addEventListener("change", () => {
    const f = actif().value;
    couleursOngles[f] = r.value;
    const ongle = form.querySelector("#ongle-" + f);
    if (r.dataset.hex) ongle.style.setProperty("--c", r.dataset.hex); else ongle.style.removeProperty("--c");
    form.querySelector("#teinte-" + f).textContent = r.value || form.querySelector('label[for="c-standard"]').title;
  }));

  // Aperçu du support : le logo, ou à défaut le nom du salon.
  const fichier = form.querySelector("#logo-fichier");
  if (fichier) {
    const canvas = form.querySelector("#logo-canvas");
    const nomGrave = form.querySelector("#logo-nom");
    const etat = form.querySelector("#logo-etat");
    const retirer = form.querySelector("#logo-retirer");
    const taille = form.querySelector("#logo-taille");
    const blocTaille = form.querySelector(".logo-taille");
    const face = form.querySelector(".support-apercu .face");
    const defaut = "Dayse Marques";
    const afficher = () => {
      canvas.hidden = !logoCharge; nomGrave.hidden = logoCharge;
      retirer.hidden = !logoCharge; blocTaille.hidden = !logoCharge;
      nomGrave.textContent = champ.value.trim() || defaut;
    };
    champ.addEventListener("input", afficher);
    taille.addEventListener("input", () => face.style.setProperty("--taille", taille.value / 100));
    fichier.addEventListener("change", () => {
      const f = fichier.files[0];
      if (!f) return;
      const url = URL.createObjectURL(f);
      const img = new Image();
      img.onload = () => {
        logoCharge = !!gravureDuLogo(img);
        etat.textContent = logoCharge ? etat.dataset.ok : etat.dataset.erro;
        URL.revokeObjectURL(url); afficher(); maj();
      };
      img.onerror = () => { logoCharge = false; etat.textContent = etat.dataset.erro; URL.revokeObjectURL(url); afficher(); maj(); };
      img.src = url;
    });
    retirer.addEventListener("click", () => {
      logoCharge = false; fichier.value = ""; etat.textContent = etat.dataset.vazio; afficher(); maj(); form.querySelector("#logo-ajouter").focus();
    });
    form.querySelector("#logo-ajouter").addEventListener("click", () => fichier.click());
    afficher();
  }
  maj();
}
