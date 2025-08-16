let roleActif = "";

function afficherChampMdp() {
  const role = document.getElementById("roleSelect").value;
  document.getElementById("mdpZone").style.display =
    (role === "chef" || role === "admin") ? "block" : "none";
}

function validerConnexion() {
  const role = document.getElementById("roleSelect").value;
  const mdp = document.getElementById("roleMdp")?.value || "";
  const erreur = document.getElementById("erreurConnexion");

  const motsDePasse = {
    chef: "caserne123",
    admin: "logistique456"
  };

  if (!role) return erreur.textContent = "⛔ Sélectionne un rôle.";
  if ((role === "chef" || role === "admin") && mdp !== motsDePasse[role])
    return erreur.textContent = "⛔ Mot de passe incorrect.";

  // Connexion réussie
  roleActif = role;
  document.getElementById("connexionBloc").style.display = "none";
  erreur.textContent = "";

  afficherEffectifs?.();
  afficherVehicules?.();
  lignesGarde.forEach(l => ajouterLigneGarde?.(l.vehicule, l.cat, l.postes));

  document.getElementById("ligneBtn")?.style.setProperty("display", roleActif === "chef" ? "block" : "none");
  document.getElementById("pdfBtn")?.style.setProperty("display", roleActif !== "observateur" ? "inline-block" : "none");
  document.getElementById("deconnexionBtn")?.style.setProperty("display", "inline-block");
}
// 🔁 Chargement des données sauvegardées ou valeur par défaut
let effectifs = JSON.parse(localStorage.getItem("effMaelle") || "[]");
let lignesGarde = JSON.parse(localStorage.getItem("gardeMaelle") || "[]");
let vehiculesParCaserne = JSON.parse(localStorage.getItem("vehMaelle") || JSON.stringify({
  "Louvain": [], "Saint Antoine": [], "Pointe Rouge": []
}));

// 🎨 Couleurs des statuts
const couleursStatuts = {
  "disponible":"#2E8B57",
  "En alerte": "#d00000",
  "En route": "#00008B",
  "Sur les lieux": "#25FDE9",
  "Indisponible": "#000000",
  "Indisponible maintenance": "#000000",
  "Indisponible formation": "#FF69B4",
  "Réservé opérationnelle": "#00000",
  "Transport hospital": "#8A2BE2",
  "Arrivé hospital": "#8A2BE2",
  "En retour disponible": "#FDFD96",
  "En retour indisponible": "#FDFD96",
  "En panne": "#000000"
};

const statutsVehicules = Object.keys(couleursStatuts);

// 📂 Catégories de véhicules
const categories = [
  "GRIMP", "Commandement", "Aqua", "Secours routier", "Divers",
  "Véhicule léger", "Secours à personne", "Incendie",
  "Feu de forêt", "Chimique", "SSA"
];

// 🪖 Postes d’armement
const armements = ["CA", "CD", "EQ", "CE BAT", "EQ BAT", "CE BAL", "EQ BAL"];

// 💾 Fonction globale de sauvegarde dans le localStorage
function enregistrer() {
  localStorage.setItem("effMaelle", JSON.stringify(effectifs));
  localStorage.setItem("vehMaelle", JSON.stringify(vehiculesParCaserne));
  localStorage.setItem("gardeMaelle", JSON.stringify(lignesGarde));
}
function ajouterEffectif() {
  if (roleActif !== "chef") return;
  const nom = document.getElementById("eff-nom").value.trim();
  const grade = document.getElementById("eff-grade").value;
  if (!nom) return;
  effectifs.push({ nom, grade });
  document.getElementById("eff-nom").value = "";
  enregistrer();
  afficherEffectifs();
}

function afficherEffectifs() {
  const zone = document.getElementById("effectifsZone");
  if (!zone) return;
  zone.innerHTML = "";

  effectifs.forEach((e, i) => {
    const div = document.createElement("div");
    div.className = "effectif-card";
    div.textContent = `${e.nom} (${e.grade})`;

    if (roleActif !== "observateur") {
      div.draggable = true;
      div.ondragstart = ev =>
        ev.dataTransfer.setData("text/plain", div.textContent);
    }

    if (roleActif === "chef") {
      const btn = document.createElement("button");
      btn.textContent = "🗑";
      btn.onclick = () => {
        effectifs.splice(i, 1);
        enregistrer();
        afficherEffectifs();
      };
      btn.style.marginLeft = "6px";
      div.appendChild(btn);
    }

    zone.appendChild(div);
  });
}
function ajouterLigneGarde(vehJSON = "", cat = "", postes = []) {
  if (roleActif !== "chef") return;

  const tr = document.createElement("tr");

  // Sélecteur véhicule
  const selectV = document.createElement("select");
  const tousVeh = Object.values(vehiculesParCaserne).flat();
  if (tousVeh.length === 0) {
    const opt = document.createElement("option");
    opt.text = "⚠ Aucun véhicule";
    selectV.appendChild(opt);
    selectV.disabled = true;
  } else {
    tousVeh.forEach(obj => {
      const opt = document.createElement("option");
      opt.text = obj.nom;
      opt.value = JSON.stringify(obj);
      if (JSON.stringify(obj) === vehJSON) opt.selected = true;
      selectV.appendChild(opt);
    });
  }

  // Sélecteur de catégorie
  const selectC = document.createElement("select");
  categories.forEach(c => {
    const opt = document.createElement("option");
    opt.text = c;
    if (c === cat) opt.selected = true;
    selectC.appendChild(opt);
  });

  // Conteneur des postes
  const armContainer = document.createElement("div");

  function ajouterPoste(type = "", nom = "") {
    if (roleActif !== "chef") return;
    if (armContainer.childElementCount >= 6) return;

    const row = document.createElement("div");
    row.className = "poste-block";

    const sel = document.createElement("select");
    armements.forEach(a => {
      const opt = document.createElement("option");
      opt.text = a;
      if (a === type) opt.selected = true;
      sel.appendChild(opt);
    });

    const dropZone = document.createElement("div");
    dropZone.className = "drop-nom";
    dropZone.textContent = nom || "🧍 Glisser un effectif ici";

    // Drag & drop uniquement pour le chef
    if (roleActif === "chef") {
      dropZone.ondragover = ev => ev.preventDefault();
      dropZone.ondrop = ev => {
        ev.preventDefault();
        const data = ev.dataTransfer.getData("text/plain");
        dropZone.textContent = data;
        enregistrerGarde();
      };
    }

    const btn = document.createElement("button");
    btn.textContent = "✖";
    btn.onclick = () => {
      armContainer.removeChild(row);
      enregistrerGarde();
    };

    row.appendChild(sel);
    row.appendChild(dropZone);
    if (roleActif === "chef") row.appendChild(btn);

    armContainer.appendChild(row);
  }

  // Restaurer les postes précédemment enregistrés (si appel depuis restaurer)
  postes.forEach(p => ajouterPoste(p.poste, p.nom));

  // Bouton ajout poste
  const btnAdd = document.createElement("button");
  btnAdd.textContent = "➕ Poste";
  btnAdd.onclick = () => {
    ajouterPoste();
    enregistrerGarde();
  };

  // Bouton suppression ligne
  const btnSuppr = document.createElement("button");
  btnSuppr.textContent = "🗑";
  btnSuppr.onclick = () => {
    tr.remove();
    enregistrerGarde();
  };

  tr.innerHTML = "<td></td><td></td><td></td><td></td>";
  tr.cells[0].appendChild(selectV);
  tr.cells[1].appendChild(selectC);
  tr.cells[2].appendChild(armContainer);
  if (roleActif === "chef") {
    tr.cells[2].appendChild(btnAdd);
    tr.cells[3].appendChild(btnSuppr);
  }

  document.querySelector("#gardeTable tbody").appendChild(tr);
  enregistrerGarde();
}

function enregistrerGarde() {
  lignesGarde = [...document.querySelectorAll("#gardeTable tbody tr")].map(tr => {
    const vehicule = tr.cells[0].querySelector("select")?.value;
    const cat = tr.cells[1].querySelector("select")?.value;
    const postes = [...tr.cells[2].querySelectorAll(".poste-block")].map(p => ({
      poste: p.querySelector("select")?.value || "",
      nom: p.querySelector(".drop-nom")?.textContent?.trim() || ""
    }));
    return { vehicule, cat, postes };
  });
  enregistrer();
}
function ajouterVehicule() {
  if (roleActif !== "chef") return;
  const caserne = document.getElementById("caserneSelect")?.value;
  const nom = document.getElementById("vehiculeInput")?.value.trim();
  const cat = document.getElementById("vehiculeCat")?.value;
  if (!nom) return;
  vehiculesParCaserne[caserne].push({ nom, cat, statut: "En alerte" });
  document.getElementById("vehiculeInput").value = "";
  enregistrer();
  afficherVehicules();
}

function afficherVehicules() {
  const list = document.getElementById("vehiculesList");
  if (!list) return;
  list.innerHTML = "";

  for (let caserne of Object.keys(vehiculesParCaserne)) {
    if (vehiculesParCaserne[caserne].length === 0) continue;

    const bloc = document.createElement("div");
    bloc.className = "caserne-section";

    const titre = document.createElement("h3");
    titre.textContent = `🏢 ${caserne}`;
    bloc.appendChild(titre);

    vehiculesParCaserne[caserne].forEach((v, i) => {
      const div = document.createElement("div");
      div.className = "vehicule-item";

      const label = document.createElement("span");
      label.textContent = `${v.nom} (${v.cat})`;

      const badge = document.createElement("span");
      badge.className = "statut-indic";
      badge.textContent = v.statut;
      badge.style.background = couleursStatuts[v.statut] || "#999";

      const select = document.createElement("select");
      statutsVehicules.forEach(s => {
        const opt = document.createElement("option");
        opt.text = s;
        if (s === v.statut) opt.selected = true;
        select.appendChild(opt);
      });

      if (roleActif === "chef" || roleActif === "admin") {
        select.onchange = () => {
          v.statut = select.value;
          badge.textContent = select.value;
          badge.style.background = couleursStatuts[select.value] || "#999";
          enregistrer();
        };
      } else {
        select.disabled = true;
      }

      const btn = document.createElement("button");
      btn.textContent = "🗑";
      btn.onclick = () => {
        vehiculesParCaserne[caserne].splice(i, 1);
        enregistrer();
        afficherVehicules();
      };

      div.appendChild(label);
      div.appendChild(badge);
      div.appendChild(select);
      if (roleActif === "chef") div.appendChild(btn);

      bloc.appendChild(div);
    });

    list.appendChild(bloc);
  }
}
function imprimerFeuille() {
  const feuille = document.getElementById("pdfZone").innerHTML;
  const w = window.open("", "_blank");
  w.document.write(`
    <html>
    <head>
      <title>Feuille de Garde</title>
      <style>
        body { font-family: sans-serif; padding: 20px; }
        table { width: 100%; border-collapse: collapse; margin-top: 10px; }
        th, td { border: 1px solid #999; padding: 6px; text-align: center; }
      </style>
    </head>
    <body>
      <h2>📋 Feuille de Garde</h2>
      ${feuille}
    </body>
    </html>
  `);
  w.document.close();
  w.print();
}

function restaurer() {
  if (!roleActif) return; // attend la connexion
  afficherEffectifs?.();
  afficherVehicules?.();
  lignesGarde.forEach(l =>
    ajouterLigneGarde?.(l.vehicule, l.cat, l.postes)
  );
}
function deconnecter() {
  roleActif = "";

  // Réaffiche le bloc de connexion
  document.getElementById("connexionBloc").style.display = "block";
  document.getElementById("roleSelect").value = "";
  document.getElementById("roleMdp").value = "";
  document.getElementById("mdpZone").style.display = "none";
  document.getElementById("erreurConnexion").textContent = "";

  // Masque les boutons de l'interface
  document.getElementById("ligneBtn")?.style.setProperty("display", "none");
  document.getElementById("pdfBtn")?.style.setProperty("display", "none");
  document.getElementById("deconnexionBtn")?.style.setProperty("display", "none");

  // Vide les zones d'affichage
  document.getElementById("effectifsZone").innerHTML = "";
  document.getElementById("vehiculesList").innerHTML = "";
  document.querySelector("#gardeTable tbody").innerHTML = "";
}
document.getElementById("meteoSelect").addEventListener("change", function () {
  const meteo = this.value;
  if (meteo) {
    const zone = document.getElementById("zoneConsignes");
    zone.value += `\n🌦️ Météo : ${meteo}`;
    this.selectedIndex = 0;
  }
});
document.querySelector("button[onclick='ajouterEvenement()']").addEventListener("click", function () {
  const date = document.getElementById("eventDate").value;
  const texte = document.getElementById("eventText").value.trim();
  if (date && texte) {
    const zone = document.getElementById("zoneConsignes");
    zone.value += `\n📅 ${date} : ${texte}`;
    document.getElementById("eventText").value = "";
  }
});
const urlConsignes = "https://sheetdb.io/api/v1/sd71bu8se3bs2";

function ajouterConsigne() {
  const texte = document.getElementById("message").value.trim();
  const zone = document.getElementById("consignesZone");

  if (!texte) {
    zone.textContent = "⛔ Champ vide.";
    return;
  }

  const id = "consigne-" + Date.now();
  const utilisateur = "Maelle";
  const horodatage = new Date().toLocaleString();

  fetch(urlConsignes, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      data: { id, utilisateur, message: texte, timestamp: horodatage }
    })
  })
  .then(() => {
    zone.textContent = "✅ Enregistrée.";
    document.getElementById("message").value = "";
    chargerConsignes();
  });
}

function chargerConsignes() {
  fetch(urlConsignes)
    .then(res => res.json())
    .then(data => {
      const zone = document.getElementById("consignesZone");
      zone.innerHTML = "";
      data.slice().reverse().forEach(item => {
        const bloc = document.createElement("div");
        bloc.innerHTML = `📝 ${item.timestamp} – ${item.utilisateur} ➜ ${item.message}
          <button onclick="supprimerConsigne('${item.id}')">🗑️</button>`;
        zone.appendChild(bloc);
      });
    });
}

function supprimerConsigne(id) {
  fetch(`${urlConsignes}/id/${id}`, { method: "DELETE" })
    .then(() => chargerConsignes());
}
window.onload = chargerConsignes;
