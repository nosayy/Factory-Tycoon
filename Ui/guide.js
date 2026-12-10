const GUIDE_SECTIONS = [
  {
    id: "start", tab: "Začíname", title: "Vitaj na AETHEL-4, inžinier.",
    lead: "Tvojou úlohou je vybudovať fungujúcu kolóniu. Začni pomaly: preskúmaj okolie, zbieraj suroviny a riaď sa aktuálnym cieľom v hornej časti obrazovky.",
    items: [
      ["CIEĽ / TUTORIÁL", "Panel vľavo hore zobrazuje aktuálnu úlohu a krátke vysvetlenie ďalšieho kroku. Príbehové kapitoly ťa postupne prevedú základmi výroby a expanziou."],
      ["HERNÝ SVET", "Pohybuj sa po izometrickej mape. Priblíženie a oddialenie kamery nájdeš v ovládacích prvkoch. Ložiská a stavby si prezri priamo v teréne."],
      ["KREDITY A PLANÉTA", "Horná lišta ukazuje planétu, kredity, zásoby v HUB-e a energetickú bilanciu. Pred stavbou vždy skontroluj cenu a dostupné zdroje."]
    ]
  },
  {
    id: "controls", tab: "Ovládanie", title: "Ako ovládať inžiniera",
    lead: "Ovládanie sa prispôsobuje zariadeniu. Na počítači používaj klávesnicu, na dotykovej obrazovke joystick a akčné tlačidlo.",
    items: [
      ["PC / POHYB", "W, A, S, D alebo šípky – pohyb postavy. E alebo medzerník – podrž pre ručnú akciu alebo interakciu s objektom v dosahu."],
      ["PC / STAVANIE", "Vyber kategóriu a budovu, umiestni náhľad na mape a potvrď klávesom Enter alebo tlačidlom POLOŽIŤ. R otočí smer stavby."],
      ["MOBIL / TABLET", "Virtuálnym joystickom alebo ťuknutím na voľné miesto mapy zadáš pohyb. Tlačidlo AKCIA vykonáva ručnú činnosť; pri ťažbe ho môžeš podržať. Batoh, minimapu, pomoc a menu otvoríš v pravom hornom ovládacom paneli."],
      ["KAMERA A KATEGÓRIE", "Tlačidlá + a − menia priblíženie. Kategórie dole prepínajú POHYB, BUDOVY, LOGISTIKA a ZBÚRAŤ. Na PC fungujú aj klávesy 1 až 4; R otočí stavbu, Enter ju potvrdí a Escape zatvorí otvorený panel."]
    ]
  },
  {
    id: "backpack", tab: "Batoh", title: "Batoh je tvoj osobný inventár.",
    lead: "Tlačidlo 🎒 BATOH v herných ovládacích prvkoch otvorí inventár. Počet pri tlačidle ukazuje, koľko predmetov práve nesieš.",
    items: [
      ["ZBIERANIE", "Priblíž sa k ložisku alebo predmetu a použi AKCIU (E) alebo medzerník. Pri ťažbe môžeš tlačidlo podržať. Suroviny sa ukladajú do batoha, kým nedosiahneš jeho kapacitu."],
      ["PREHĽAD PREDMETOV", "V inventári vidíš množstvo jednotlivých surovín a ich predajnú hodnotu. Vybraný predmet a dostupné recepty sa zobrazujú priamo v paneli."],
      ["KAPACITA", "Kapacitu batoha možno rozširovať cez dostupné vylepšenia. Keď je plný, najprv odovzdaj alebo použi časť surovín."],
      ["HUB A PRENOS", "Pri HUB-e a ďalších podporovaných zariadeniach otvoríš prenosový panel. Tam presúvaš materiály medzi osobným inventárom, HUB-om a zariadením."]
    ]
  },
  {
    id: "trade", tab: "Obchod", title: "Predávaj suroviny vo Výkupni.",
    lead: "Výkupňa surovín je samostatná budova vedľa expedičného centra. Jej označenie je VÝKUPŇA SUROVÍN a na mape ju spoznáš podľa obchodnej markízy a symbolu CR.",
    items: [
      ["PREDAJ Z BATOHA", "Ťukni na budovu Výkupne surovín a otvorí sa jej obchodný panel. Vyber materiál z osobného batoha a potvrď PREDAŤ. Za každý kus dostaneš cenu uvedenú pri položke v CR; nemusíš ho najprv ručne preniesť do HUB-u."],
      ["VÝBER MATERIÁLU", "V menu Výkupne môžeš predať ľubovoľnú surovinu či komponent z batoha. Predaj sa vykoná až po potvrdení pri konkrétnej položke."],
      ["EXPEDÍCIE SÚ INDE", "Expedičné centrum je samostatná budova s radarovou anténou. Slúži výhradne na výber, vyslanie a prevzatie výprav; predaj surovín sa tam už nevykonáva."]
    ]
  },
  {
    id: "build", tab: "Stavanie", title: "Postav základy svojej továrne.",
    lead: "Všetky stavby umiestňuješ na mape. Pred potvrdením si skontroluj náhľad, polohu, cenu a dostupnosť potrebného výskumu.",
    items: [
      ["BUDOVY", "Dole vyber BUDOVY a následne konkrétnu stavbu, napríklad Generátor, Vrták, Tavnu pec alebo Lis. Zoznam sa rozširuje podľa odomknutých technológií."],
      ["LOGISTIKA", "V kategórii LOGISTIKA nájdeš dopravné pásy, rozdeľovače, zlučovače a sklady. Pásy prepájajú stroje a pomáhajú presúvať materiál."],
      ["UMIESTNENIE", "Vyber stavbu a ťukni alebo klikni na miesto mapy, aby sa zobrazil náhľad. Potvrď POLOŽIŤ alebo Enter. Smer výstupu meníš tlačidlom OTOČIŤ alebo klávesom R."],
      ["PRESUN A DEMONTÁŽ", "Režim ZBÚRAŤ slúži na odstránenie vybranej stavby. Ak chceš meniť jej polohu alebo smer, vyber ju a použi dostupné akcie pri stavbe."]
    ]
  },
  {
    id: "factory", tab: "Výroba", title: "Premeň suroviny na výrobky.",
    lead: "Výrobná linka potrebuje suroviny, správne prepojenie a energiu. Stroje spracúvajú iba recepty, ktoré podporujú.",
    items: [
      ["ŤAŽBA", "Vrták musí stáť priamo na ložisku. Ťaží surovinu do svojho výstupného zásobníka."],
      ["SPRACOVANIE", "Tavná pec mení rudu na ingoty. Lis vyrába komponenty podľa zvolenej receptúry. Rafinéria spracúva ropu na palivo."],
      ["TOK MATERIÁLU", "Prepoj výstup jedného stroja so vstupom ďalšieho pásmi alebo prenášaj materiál ručne cez zásobníky a HUB."],
      ["STAV STROJOV", "Ťukni priamo na umiestnenú budovu a otvorí sa jej detail bez hľadania v MANAŽMENTE. Sleduj vstupy, výstupy, energiu, opotrebenie a pridelených pracovníkov. Receptúry a pokročilé nastavenia výroby nájdeš v MANAŽMENTE → VÝROBA. Poškodené stroje treba opraviť, inak strácajú výkon alebo sa zastavia."]
    ]
  },
  {
    id: "management", tab: "Manažment", title: "Riadiace centrum kolónie.",
    lead: "Tlačidlo MANAŽMENT otvorí centrálny panel. Na počítači ho otvoríš aj klávesom M. Každá sekcia odpovedá za inú časť prevádzky.",
    items: [
      ["PREHĽAD", "Súhrn kreditov, hodnoty kolónie, infraštruktúry, energie a stavu sektorov."],
      ["VÝROBA A ENERGIA", "Prehľad strojov, ich výkonu, spotreby, výroby energie a opotrebenia."],
      ["LOGISTIKA A SKLADY", "Kontrola dopravných tokov, skladových zásob a kapacít."],
      ["OBJEDNÁVKY", "Pozri požadované množstvá, odovzdaj hotový tovar a získaj odmenu v kreditoch. Stavbu alebo svetový objekt môžeš otvoriť priamo ťuknutím naň v hernom svete."],
      ["VYLEPŠENIA A VÝSKUM", "Kupuj dostupné vylepšenia a odomykaj technológie, ktoré sprístupnia nové budovy a možnosti."]
    ]
  },
  {
    id: "biomes", tab: "Biómy", title: "Každý sektor AETHEL-4 má vlastné podmienky.",
    lead: "Pred expanziou si pozri, čo v sektore získaš a čo ťa môže spomaliť. Vzácne ložiská, počasie a terén menia hodnotu každej výpravy.",
    items: [
      ["RUSTLANDS · ŽELEZITÁ PLANINA", "Centrálna plošina a južný priemyselný sektor. Železo je tu výdatnejšie (+10 %), nikel získava výrazný bonus (+25 %). Dážď môže mierne spomaliť pohyb na rozrušených miestach. Ruina: Archív prvej kolónie."],
      ["COPPER DUNES · MEDENÉ DUNY", "Východný sektor ponúka meď (+15 %) a vzácny malachit (+25 %). Vietor znižuje rýchlosť pohybu v piesku, no zároveň zvyšuje ťažbu medi. Ruina: Medený komunikačný uzol."],
      ["SILICON HIGHLANDS · KREMÍKOVÉ VÝŠINY", "Severný hrebeň obsahuje kremík (+15 %) a prizmatické úlomky (+25 %). Búrky zhoršujú podmienky pri ťažbe kremíka a pohyb na exponovaných miestach. Ruina: Kryštálové laboratórium."],
      ["CARBON BASIN · UHOĽNÁ PANVA", "Západná panva poskytuje ropu (+20 %) a sírne kryštály (+25 %). Dážď a búrky sťažujú pohyb v mokrom teréne, ale dážď môže zlepšiť ťažbu ropy. Ruina: Opustená čerpacia stanica."],
      ["VOLCANIC RIFT · VULKANICKÁ ROKLINA", "Najnebezpečnejší sektor ukrýva titán, kryštály a urán (+15 %) aj geotermálne jadrá (+25 %). Bez výskumu Tepelného obleku je pohyb výrazne pomalší; búrky zhoršujú podmienky. Ruina: Vulkanický dátový trezor."],
      ["PORADIE EXPANZIE", "Odomknutie sektorov stojí kredity: Medené duny 220 CR, Kremíkové výšiny 360 CR, Uhoľná panva 450 CR, južný priemyselný sektor 520 CR a Vulkanická roklina 900 CR. Juh je ďalšia oblasť Rustlands, nie šiesty bióm. Pred drahým sektorom si priprav rezervu na vrtáky, energiu a dopravu."],
      ["PRIESKUM A TRVALÉ ODMENY", "Každú ruinu môžeš obnoviť alebo vedecky zmapovať. Sken všetkých piatich biómov je povinnou súčasťou kampane a každý sken pridá +5 % výťažnosti charakteristickej vzácnej suroviny daného biómu. Expedície prinášajú ďalšie materiály a kredity."]
    ]
  },
  {
    id: "map", tab: "Mapa a hmla", title: "Objavuj AETHEL-4 postupne.",
    lead: "Svet nie je od začiatku celý odkrytý. Preskúmavaj okolie a plánuj expanziu podľa toho, čo už tvoja kolónia pozná.",
    items: [
      ["MINIMAPA", "Tlačidlo ⌖ MAPA v pravom hornom paneli otvorí minimapu. Zobrazuje tvoju polohu, HUB, hlavné stavby, známe ložiská, objavené ruiny a spoluhráča v Co-op."],
      ["FOG OF WAR", "Neobjavené oblasti zostávajú skryté. Okolie sa odhaľuje, keď sa hráč pohybuje po mape; minimapa neukazuje ložiská ani ruiny, ktoré ešte neboli objavené."],
      ["ORIENTAČNÝ CIEĽ", "Ťuknutím na už odkrytú časť minimapy nastavíš orientačný cieľ. Je to značka na mape, nie automatický presun — postavu stále ovládaš joystickom alebo ťuknutím na hernú plochu."],
      ["ZAMKNUTÉ SEKTORY", "Odomykacie majáky ukazujú, kam môžeš rozšíriť územie. Obsah zamknutého sektora zostáva skrytý až do jeho odomknutia a následného prieskumu."]
    ]
  },
  {
    id: "energy", tab: "Energia", title: "Bez energie sa továreň zastaví.",
    lead: "Energetický panel v hornej lište ukazuje dostupnú a spotrebovanú energiu. Sleduj bilanciu pri každom rozšírení výroby.",
    items: [
      ["GENERÁTOR", "Generátor vyrába elektrinu bez dopĺňania paliva. Jeho výkon sa znižuje pri poškodení; oprav ho v manažmente, keď sa opotrebuje."],
      ["SPOTREBA", "Ťažobné a výrobné stroje odoberajú energiu. Ak spotreba prevýši výrobu, zariadenia môžu pracovať pomalšie."],
      ["ROZŠIROVANIE", "Pred pridaním ďalších strojov skontroluj energetickú rezervu v manažmente. Neskôr môžeš odomknúť pokročilejšie zdroje energie."]
    ]
  },
  {
    id: "goals", tab: "Ciele", title: "Postupuj podľa úloh a výskumu.",
    lead: "Príbehové ciele ti ukazujú, čo máš urobiť ďalej. Objednávky a výskum otvárajú ďalšie možnosti rozvoja.",
    items: [
      ["KAPITOLY", "Sleduj panel CIEĽ. Kampaň vedie od opravy pece a prvej zákazky cez štartovací modul, expanziu a optimalizáciu až po obchodnú sieť, prieskum všetkých sektorov a aktiváciu jadrového reaktora. Štartovací modul nie je koniec misie."],
      ["JADROVÝ REAKTOR", "Pri reaktore stlač AKCIA (E) a otvor zásobovanie. Vlož kryštálový kondenzátor a uránové články; kondenzátor zostáva opakovane použiteľný, reaktor spotrebúva jeden článok každých 30 sekúnd. Rovnaké materiály môžeš privádzať aj dopravníkmi."],
      ["OBJEDNÁVKY", "V HUB-e prijmi dostupnú zákazku, priprav požadované suroviny alebo komponenty a odovzdaj ich. Za splnenie dostaneš kredity."],
      ["VÝSKUM", "V manažmente otvor Výskum. Každá technológia vyžaduje konkrétne materiály; kredity sa za niektoré výskumy naopak získavajú ako odmena. Výskum odomyká nové možnosti."],
      ["ULOŽENIE", "Hra automaticky ukladá postup do aktívneho slotu. Cez MENU môžeš pokračovať v uloženej hre alebo založiť novú kolóniu v inom slote."]
    ]
  }
];

export function setupColonyGuide(state) {
  const root = document.getElementById("colony-guide");
  const content = document.getElementById("guide-content");
  const tabs = document.getElementById("guide-tabs");
  const title = document.getElementById("guide-title");
  const intro = document.getElementById("guide-intro");
  const progress = document.getElementById("guide-progress");
  const prev = document.getElementById("btn-guide-prev");
  const next = document.getElementById("btn-guide-next");
  const closeButton = document.getElementById("btn-guide-close");
  const helpButton = document.getElementById("btn-guide");
  if (!root || !content || !tabs) return { open() {}, close() {}, isOpen: () => false, openIfFirstRun() {} };

  let current = 0;
  let previousFocus = null;
  const seenKey = "aethel4_colony_guide_seen_v1";

  function render() {
    const section = GUIDE_SECTIONS[current];
    title.textContent = section.title;
    intro.textContent = section.lead;
    content.innerHTML = section.items.map(([heading, body]) =>
      `<article class="guide-topic"><h3>${heading}</h3><p>${body}</p></article>`
    ).join("");
    tabs.querySelectorAll("button").forEach((button, index) => {
      button.classList.toggle("active", index === current);
      button.setAttribute("aria-current", index === current ? "step" : "false");
    });
    progress.textContent = `${String(current + 1).padStart(2, "0")} / ${String(GUIDE_SECTIONS.length).padStart(2, "0")}`;
    prev.disabled = current === 0;
    next.textContent = current === GUIDE_SECTIONS.length - 1 ? "DOKONČIŤ ✓" : "ĎALEJ →";
    content.scrollTop = 0;
  }

  GUIDE_SECTIONS.forEach((section, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = section.tab;
    button.addEventListener("click", () => { current = index; render(); });
    tabs.appendChild(button);
  });

  function open(sectionId = null) {
    previousFocus = document.activeElement;
    if (sectionId) {
      const index = GUIDE_SECTIONS.findIndex((section) => section.id === sectionId);
      if (index >= 0) current = index;
    }
    root.classList.remove("hidden");
    root.setAttribute("aria-hidden", "false");
    render();
    closeButton.focus();
  }

  function close() {
    root.classList.add("hidden");
    root.setAttribute("aria-hidden", "true");
    try { localStorage.setItem(seenKey, "1"); } catch (_) {}
    if (previousFocus?.focus) previousFocus.focus();
  }

  function openIfFirstRun(slot) {
    let seen = false;
    try { seen = localStorage.getItem(seenKey) === "1"; } catch (_) {}
    if (!seen) {
      current = 0;
      open();
    }
  }

  prev.addEventListener("click", () => { current = Math.max(0, current - 1); render(); });
  next.addEventListener("click", () => {
    if (current === GUIDE_SECTIONS.length - 1) close();
    else { current += 1; render(); }
  });
  closeButton.addEventListener("click", close);
  helpButton?.addEventListener("click", () => open());
  root.addEventListener("click", (event) => { if (event.target === root) close(); });
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !root.classList.contains("hidden")) {
      event.preventDefault();
      close();
    }
  });

  root.classList.add("hidden");
  root.setAttribute("aria-hidden", "true");
  return { open, close, isOpen: () => !root.classList.contains("hidden"), openIfFirstRun };
}
