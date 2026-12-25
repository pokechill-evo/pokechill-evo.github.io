// ---- Pokechill Evo: "What's new" popup (decision 15/12) ----
// Shown once after each big update (Evo 1.0, 1.1...), skippable. The menu line "Evo x · What's new" reopens it.
// Add a new entry at the TOP of EVO_NEWS for each big update; the technical number stays in CHANGELOG.md.
const EVO_NEWS = [
  { v: "1.26", items: [
    { ico: "ancientDna", fr: ["L'ADN Ancien", "Fais évoluer sept Pokémon en leur forme de Hisui. À la Boutique, ou plus rare dans le Souterrain de Sinnoh."],
      en: ["Ancient DNA", "Evolve seven Pokémon into their Hisui form. In the Poké-Mart, or rarer in the Sinnoh Underground."] },
    { ico: "lifeOrb", fr: ["L'Entrepôt Sylphe", "Un nouveau donjon où trouver les objets de combat de la Boutique, sans les payer."],
      en: ["Silph Warehouse", "A new dungeon where you can find the battle items of the Poké-Mart, without paying for them."] },
    { ico: "dimensionalStatue", fr: ["Des failles plus relevées", "Quatre nouvelles Mégas arrivent en 1★. Les boss 1★ et 2★ résistent mieux et frappent plus fort."],
      en: ["Tougher rifts", "Four new Megas join the 1★ rift. The 1★ and 2★ bosses last longer and hit harder."] },
  ] },
  { v: "1.25", items: [
    { ico: "festivalTicket", fr: ["L'événement devient un lieu", "Le boss t'attend au centre, les activités autour. Un seul bouton te mène à la prochaine chose à faire."],
      en: ["The event becomes a place", "The boss waits in the middle, with the activities around it. One button takes you to the next thing to do."] },
    { ico: "dimensionalStatue", fr: ["Méga-Dimension grandiose", "Le boss surgit d'un trou noir en plein écran. Glisse le doigt pour changer de faille. De nouveaux Pokémon t'attendent, sans doublon d'un jour à l'autre."],
      en: ["A grand Mega Dimension", "The boss bursts out of a black hole, full screen. Swipe to change rift. New Pokémon await, with no repeats from one day to the next."] },
  ] },
  { v: "1.24", items: [
    { ico: "festivalTicket", fr: ["L'onglet Événement est plus clair", "Un accueil avec de grandes tuiles, puis un seul sujet par écran. « À faire » montre ce qui t'attend maintenant."],
      en: ["A clearer Event tab", "A home with big tiles, then one subject per screen. \"To do\" shows what is waiting for you right now."] },
  ] },
  { v: "1.23", items: [
    { ico: "oldMap", fr: ["L'Expédition sauvage devient un monde", "Marche dans trois terres à explorer, nouvelles à chaque partie. Recrute des Pokémon, trouve des reliques et bats le boss de chaque zone."],
      en: ["The Wild Expedition becomes a world", "Walk through three lands to explore, new every run. Recruit Pokémon, find relics and beat the boss of each zone."] },
    { ico: "ancientKeystone", fr: ["Attention à la nuit", "Chaque pas fait passer le temps, et à chaque nuit tes adversaires deviennent plus forts. Les PV perdus le restent d'un combat à l'autre."],
      en: ["Beware of the night", "Every step makes time pass, and each night makes your opponents stronger. Lost HP stays lost from one fight to the next."] },
  ] },
  { v: "1.22", items: [
    { ico: "protein", fr: ["La Maîtrise des attaques", "À force d'être utilisée en combat, une attaque peut évoluer. Suis sa progression dans l'Entraînement, puis choisis entre deux voies. L'autre se ferme pour toujours."],
      en: ["Move Mastery", "Used often enough in combat, a move can evolve. Follow its progress in Training, then choose between two paths. The other one closes for good."] },
    { ico: "choiceBand", fr: ["Bats ton propre reflet", "Pour faire évoluer l'attaque, ton Pokémon affronte seul son reflet. S'il perd, l'attaque perd la moitié de sa progression."],
      en: ["Beat your own reflection", "To evolve the move, your Pokémon fights its reflection alone. If it loses, the move loses half its progress."] },
  ] },
  { v: "1.21", items: [
    { ico: "dnaSplicer", fr: ["Les Souches", "Dans la Génétique, croise un type de ton Pokémon avec un type du donneur. La bonne paire crée un pouvoir qui n'existe nulle part ailleurs. Il y en a 24, et les recettes sont secrètes."],
      en: ["Strains", "In Genetics, cross a type of your Pokémon with a type of the donor. The right pair creates a power found nowhere else. There are 24, and the recipes are secret."] },
    { ico: "stableSerum", fr: ["S'arrêter ou renforcer ?", "Une Souche monte jusqu'au niveau 3, mais chaque renforcement peut la faire s'effondrer : elle est perdue et ton Pokémon ne peut pas combattre pendant 24 h."],
      en: ["Stop or reinforce?", "A Strain goes up to level 3, but each reinforcement can make it collapse: it is lost and your Pokémon cannot fight for 24 h."] },
  ] },
  { v: "1.20", items: [
    { ico: "vs", fr: ["La Zone de Combat est refaite", "Sept étages par semaine, les mêmes pour tous : équipe prêtée, climat, handicap au choix, trois dresseurs à la suite, puis un Meneur. Un Pokémon emmené est épuisé jusqu'à la semaine suivante : toute ta collection compte."],
      en: ["The Battle Frontier is rebuilt", "Seven floors a week, the same for everyone: lent team, wild weather, a handicap you choose, three trainers in a row, then a Leader. A Pokémon you take is exhausted until next week: your whole collection counts."] },
    { ico: "stableSerum", fr: ["Encaisser ou continuer ?", "Chaque victoire remplit la cagnotte. Continue pour 25 % de plus, mais une défaite en prend la moitié. Au sommet : un symbole et le Sérum stable, qui supprime le Rejet en Génétique."],
      en: ["Cash in or climb on?", "Each win fills the pot. Climb on for 25% more, but a defeat takes half of it. At the summit: a symbol and the Stable Serum, which removes Rejection in Genetics."] },
    { ico: "whiteApricorn", fr: ["Méga-Dimension plus dure", "Les boss à 4 et 5 barres ont plus de PV, et 30 boss comme Necrozma ou Rayquaza frappent plus fort : leur boost va enfin avec leurs attaques."],
      en: ["A tougher Mega Dimension", "Bosses with 4 and 5 bars have more HP, and 30 bosses such as Necrozma or Rayquaza hit harder: their boost finally matches their attacks."] },
  ] },
  { v: "1.19", items: [
    { ico: "destinyKnot", fr: ["La Génétique change", "Touche les gènes à transmettre : IV, attaques, talent, chromatique. Plus tu en prends, plus c'est risqué. Les chances sont affichées avant de lancer : Réussite, Mutation (un seul gène passe, une stat monte, une autre baisse) ou Rejet (rien ne passe, le donneur se repose 24 h)."],
      en: ["Genetics has changed", "Tap the genes to pass on: IVs, moves, ability, shiny. The more you take, the riskier it gets. The odds are shown before you start: Success, Mutation (one gene passes, one stat goes up, another goes down) or Rejection (nothing passes, the donor rests for 24 h)."] },
    { ico: "everstone", fr: ["Objet au départ, attaques gardées", "L'objet de génétique se choisit maintenant avant de lancer, pour calmer l'opération. Et ton Pokémon revient toujours au niveau 1, mais il garde toutes ses attaques."],
      en: ["Item first, moves kept", "The genetics item is now chosen before the start, to calm the operation. Your Pokémon still goes back to level 1, but it keeps all its moves."] },
    { ico: "abilityPatch", fr: ["Chercher un donneur", "Dans la machine, écris une attaque, un talent ou les deux : le jeu montre qui les a, avec les chances de réussite, et qui attraper sinon. Une touche place le donneur."],
      en: ["Find a donor", "In the machine, type a move, an ability or both: the game shows who has them, with the odds of success, and who to catch otherwise. One tap places the donor."] },
  ] },
  { v: "1.18", items: [
    { ico: "pokeball", fr: ["Quel est ce Pokémon ?", "Nouveau dans l'onglet Compte à rebours : une silhouette par jour parmi les Pokémon du Draft. Deux essais pour la trouver et gagner des Étincelles et des cristaux."],
      en: ["Who's that Pokémon?", "New in the Countdown tab: one silhouette a day among the Draft Pokémon. Two guesses to find it and earn Sparks and cristaux."] },
    { ico: "ticket", fr: ["Bingo du Nouvel An", "Une grille de 9 cases qui se remplit en jouant (Pokémon Feu et Fée, Draft, Alpha, expéditions, boss…). Chaque ligne donne des Étincelles, le carton plein une carte Nouvel An."],
      en: ["New Year bingo", "A 9-square card that fills up as you play (Fire and Fairy Pokémon, Draft, Alphas, Expeditions, boss…). Each line gives Sparks, the full card a New Year card."] },
    { ico: "fireGem", fr: ["Bouquet final", "Le 31 décembre et le jour de l'An seulement : regarde le feu d'artifice et relance-le dans le même ordre. Ta meilleure série débloque des récompenses, dont l'accessoire Comète."],
      en: ["Grand finale", "On New Year's Eve and New Year's Day only: watch the fireworks and light them again in the same order. Your best run unlocks rewards, including the Comet accessory."] },
    { ico: "ticket", fr: ["Draft : semaine 3", "Le jour de l'An, une dernière semaine de Draft avec Heatran, Tokotoro et Tokopisco, et Pierroteknik en Réserve B."],
      en: ["Draft: week 3", "On New Year's Day, a last Draft week with Heatran, Tapu Bulu and Tapu Fini, and Blacephalon in Reserve B."] },
    { ico: "dimensionalStatue", fr: ["Méga-Dimension plus juste", "Les boss à 4 et 5 barres ont beaucoup moins de PV, et la GEN conseillée est maintenant réaliste. Les cartes des failles sont aussi lisibles sur téléphone."],
      en: ["A fairer Mega Dimension", "Bosses with 4 and 5 health bars have far less HP, and the recommended GEN is now realistic. Rift cards are readable on phones too."] },
  ] },
  { v: "1.17", items: [
    { ico: "heartScale", fr: ["Amis en ligne et classement du boss", "Avec un compte, l'onglet Amis revient : ajoute tes amis avec leur code en ligne, vois leur pseudo, leur équipe, leur GEN et leur temps au boss, et lance un combat amical contre leur équipe du moment. Le boss de la semaine a son classement : les 50 meilleurs temps, ton rang, et un filtre Amis."],
      en: ["Online friends and boss ranking", "With an account, the Friends tab is back: add friends by their online code, see their pseudo, team, GEN and boss time, and start a friendly battle against their current team. The weekly boss has its ranking: the top 50 times, your rank, and a Friends filter."] },
  ] },
  { v: "1.16", items: [
    { ico: "dimensionalStatue", fr: ["Méga-Dimension renforcée", "En ★, Méga-Golemastoc et Méga-Crabominable arrivent, et chaque Méga donne sa Méga-Gemme dès la 1re victoire. En ★★★★, chaque Pokémon porte et donne son objet signature (Épée Rouillée, Pointeau ADN, Rênes de l'Unité…). Éthernatos Infinimax en ★★★★★. Bouton Recombattre, boss qui se boostent, météo des capacités réparée."],
      en: ["Stronger Mega Dimension", "In ★, Mega Golurk and Mega Crabominable arrive, and every Mega gives its Mega Stone from the first win. In ★★★★, each Pokémon holds and drops its signature item (Rusted Sword, DNA Splicers, Reins of Unity…). Eternamax Eternatus in ★★★★★. Fight-again button, bosses that set up, move weather fixed."] },
  ] },
  { v: "1.15", items: [
    { ico: "fireGem", fr: ["Les 12 coups de minuit", "Nouvel onglet Compte à rebours dans l'événement : un combat s'ouvre chaque jour jusqu'au jour de l'An, chacun plus dur avec sa règle de terrain. Le 12e donne une carte Nouvel An."],
      en: ["The 12 strikes of midnight", "New Countdown tab in the event: one fight opens each day until New Year's Day, each harder with its own field rule. The 12th gives a New Year card."] },
    { ico: "rareCandy", fr: ["Bonne résolution", "Chaque semaine, choisis une résolution parmi trois. Tiens-la avant la fin de la semaine pour gagner des Étincelles et plus."],
      en: ["New Year's resolution", "Each week, pledge one resolution out of three. Keep it before the week ends to earn Sparks and more."] },
  ] },
  { v: "1.14", items: [
    { ico: "dimensionalStatue", fr: ["Failles renforcées", "★ : les Méga de Légendes Z-A, toutes rang S, avec Méga-Brutapode et Méga-Baggaïd. ★★★★ : toutes rang SS, avec Shifours Gigamax (deux formes)."],
      en: ["Stronger rifts", "★: Legends Z-A Megas, all rank S, with Mega Scolipede and Mega Scrafty. ★★★★: all rank SS, with Gigantamax Urshifu (both forms)."] },
  ] },
  { v: "1.13", items: [
    { ico: "dimensionalStatue", fr: ["Failles plus coriaces", "Les boss de la Méga-Dimension ont plus de barres de vie : 4 pour les failles ★★ et ★★★, 5 pour ★★★★ et ★★★★★. Chaque victoire du jour donne aussi un Noigrume Blanc."],
      en: ["Tougher rifts", "Mega Dimension bosses have more health bars: 4 for ★★ and ★★★ rifts, 5 for ★★★★ and ★★★★★. Each day's win also gives a White Apricorn."] },
    { ico: "ticket", fr: ["Drafts plus variées", "Les cartes de la Draft ont des styles de jeu bien plus variés."], en: ["More varied Drafts", "Draft cards come with far more varied Playstyles."] },
    { ico: "timeCandy", fr: ["Retrouver sa partie sur un nouvel appareil", "Connecte-toi dès le premier écran, sans commencer une nouvelle partie. Si deux versions existent, la plus avancée est proposée en premier."],
      en: ["Your game on a new device", "Sign in from the very first screen, without starting a new game. If two versions exist, the one further on is offered first."] },
  ] },
  { v: "1.12", items: [
    { ico: "timeCandy", fr: ["Compte en ligne", "Paramètres > Mes parties et compte : crée un compte gratuit et retrouve tes trois parties sur tous tes appareils. C'est facultatif. Tes parties actuelles restent sur ton appareil, et si deux versions existent, c'est toi qui choisis."],
      en: ["Online account", "Settings > My games and account: create a free account and find your three games on all your devices. It is optional. Your current games stay on your device, and if two versions exist, you choose."] },
  ] },
  { v: "1.11", items: [
    { ico: "bag", fr: ["Trois parties", "Paramètres > Mes parties : garde jusqu'à trois parties séparées sur le même appareil et passe de l'une à l'autre quand tu veux. Ta partie actuelle devient la partie 1."],
      en: ["Three games", "Settings > My games: keep up to three separate games on the same device and switch whenever you like. Your current game becomes game 1."] },
  ] },
  { v: "1.10", items: [
    { ico: "goldenBottleCap", fr: ["Draft semaine 1 rouvert", "Le premier Draft du Festival Givré est de retour jusqu'au dimanche 20 décembre à 12 h (heure de Paris)."],
      en: ["Week 1 Draft reopened", "The first Frozen Festival Draft is back until Sunday 20 December, 12:00 Paris time."] },
    { ico: "dimensionalStatue", fr: ["Failles plus coriaces", "Les Pokémon des failles ont de vraies attaques, qui couvrent beaucoup de types. Les Mégas passent en ★ et les légendaires en ★★. Chaque victoire contre une Méga renforcée donne sa Méga-Gemme, jusqu'à 20."],
      en: ["Tougher rifts", "Rift Pokémon now have real move sets that cover many types. Megas move to ★ and legendaries to ★★. Each win over a stronger Mega gives its Mega Stone, up to 20."] },
    { ico: "rareCandy", fr: ["Cartes et IV", "Une carte d'hiver, d'événement ou de Draft profite maintenant des IV que tu as entraînés : elle n'est plus moins bonne que la carte classique."],
      en: ["Cards and IVs", "A winter, event or Draft card now benefits from the IVs you trained: it is no longer worse than the classic card."] },
    { ico: "fireGem", fr: ["Nuit des Feux dès le 21 décembre", "Le Festival Givré se termine le 20 au soir : utilise tes flocons avant, le reste devient des Capsules. La Nuit des Feux prend la suite pour Noël et le Nouvel An, jusqu'au 3 janvier, avec Reshiram, Zacian et Ho-Oh en réserve A."],
      en: ["Fireworks Night from 21 December", "The Frozen Festival ends on the evening of the 20th: spend your snowflakes before then, the rest turns into Bottle Caps. Fireworks Night takes over for Christmas and New Year, until 3 January, with Reshiram, Zacian and Ho-Oh in Reserve A."] },
    { ico: "bottleCap", fr: ["Objets au maximum = Capsules", "Un objet déjà au maximum (20 pour un objet tenu, 10 pour un objet d'évolution) se transforme en Capsule, quelle que soit la récompense. Le bouton Méga-Dimension dit maintenant quel dresseur battre pour l'ouvrir."],
      en: ["Maxed items = Bottle Caps", "An item already at its maximum (20 for a held item, 10 for an evolution item) turns into a Bottle Cap, whatever the reward. The Mega Dimension button now tells which trainer to beat to open it."] },
    { ico: "bag", fr: ["Expéditions : ton escouade compte", "Une jauge de force (niveau, IV, type de la zone) multiplie les objets trouvés de ×0,5 à ×1,2 : une escouade forte rapporte plus du double d'une faible. Le choix audacieux en chemin affiche sa chance de réussite, et l'écran de retour montre clairement qui revient, avec quels niveaux et quels objets."],
      en: ["Expeditions: your squad matters", "A strength gauge (level, IVs, the zone's type) scales the items found from ×0.5 to ×1.2: a strong squad brings back more than twice what a weak one does. The bold choice on the way shows its chance of success, and the return screen clearly shows who came back, with which levels and items."] },
    { ico: "rareCandy", fr: ["Zones débloquées", "Un Pokémon revenu d'Expédition peut combattre avant qu'on récupère son butin : plus de message « En expédition » qui bloque toutes les zones."],
      en: ["Zones unblocked", "A Pokémon back from an Expedition can fight before its loot is claimed: no more \"On an expedition\" message blocking every zone."] },
  ] },
  { v: "1.9", items: [
    { ico: "maxSoup", fr: ["Maxi Soupe et objets ★★★★", "3 Champis Max = une Maxi Soupe : utilise-la depuis ton sac pour rendre un Pokémon Gigamax. Les Pokémon de la faille ★★★★ tiennent maintenant un objet, et le battre te le donne."],
      en: ["Max Soup and ★★★★ items", "3 Max Mushrooms = a Max Soup: use it from your bag to make a Pokémon Gigantamax. The ★★★★ rift Pokémon now hold an item, and beating them gives it to you."] },
    { ico: "magazineSubscription", fr: ["Tout en français", "Plus de 270 descriptions restaient en anglais : objets, talents, effets de terrain, conditions d'entrée. Le Journal et l'Expédition sauvage ont de nouvelles icônes."],
      en: ["Clearer menu", "The Journal and the Wild Expedition get their own icons, so they no longer look like the Dictionary or Travel."] },
    { ico: "oddRock", fr: ["Pokémon qui manquaient", "Une soixantaine de Pokémon introuvables rejoignent le Parc Animalier. Ursaking et Pondralugon évoluent avec une Roche Bizarre. La fiche d'un Pokémon dit où gagner ses formes Méga, Gigamax ou Primo."],
      en: ["Missing Pokémon", "About sixty Pokémon that could not be caught join the Wildlife Park. Ursaluna and Archaludon evolve with an Odd Rock. A Pokémon's sheet tells where to win its Mega, Gigantamax or Primal forms."] },
    { ico: "dimensionalStatue", fr: ["Méga-Dimension", "Nouveaux raids : Primo-Groudon, Primo-Kyogre, Méga-Mewtwo X et Y, Terapagos Stellaire, formes Originelles, Méga-Latios/Latias/Heatran. Chaque raid 5★ a sa condition. 15 Mégas introuvables ont maintenant leur Méga-Showdown."],
      en: ["Mega-Dimension", "New raids: Primal Groudon and Kyogre, Mega Mewtwo X and Y, Stellar Terapagos, Origin forms, Mega Latios/Latias/Heatran. Each 5-star raid has its condition. 15 Megas that could not be found now have a Mega-Showdown."] },
    { ico: "megaShard", fr: ["Faire évoluer une carte", "Une carte suit son Pokémon vers une évolution ou une Méga que tu possèdes (Cizayox → Méga-Cizayox) : même carte, 100 capsules. Et la recherche trouve les noms français."],
      en: ["Evolve a card", "A card follows its Pokemon to an evolution or Mega you own (Scizor → Mega Scizor): same card, 100 Bottle Caps. Searches now find French names too."] },
    { ico: "autoRefightTicket", fr: ["Épreuve de la semaine", "3 combats contre le dresseur de l'Épreuve (niv. 60, 80, 100), avec la règle de la semaine obligatoire. La 3e victoire : ticket de Draft, 2 tickets Auto-Refight et une médaille."],
      en: ["Weekly Trial", "3 fights against the Trial trainer (lv. 60, 80, 100), with the week's rule required. The 3rd win: a Draft ticket, 2 Auto-Refight tickets and a medal."] },
    { ico: "festivalTicket", fr: ["Noël dès le 20/12", "Noël givré et le calendrier des cadeaux commencent un jour plus tôt. Le puzzle de la Galerie offre maintenant des Pokémon bien plus forts."],
      en: ["Christmas from 20/12", "Frosty Christmas and the gift calendar start one day earlier. The Gallery puzzle now gives much stronger Pokemon."] },
    { ico: "oldMap", fr: ["Nouvelle adresse", "Le jeu est maintenant sur pokechill-evo.github.io. L'ancienne adresse y mène et emporte ta sauvegarde la première fois. En cas de souci : Exporter sur l'ancienne, Importer sur la nouvelle."],
      en: ["New address", "The game now lives at pokechill-evo.github.io. The old address leads there and brings your save along the first time. If anything goes wrong: Export on the old one, Import on the new one."] },
    { ico: "bottleCap", fr: ["Zones d'origine, invités qui tournent", "Les zones gardent les Pokémon du jeu d'origine. Les starters et formes régionales ajoutés passent à tour de rôle : 4 toutes les 12 h."],
      en: ["Original zones, rotating guests", "The zones keep the original game's Pokémon. The added starters and regional forms take turns: 4 every 12 h."] },
  ] },
  { v: "1.8", items: [
    { ico: "bottleCap", fr: ["Cartes plus fortes", "Chaque niveau de carte donne +0,5 % à toutes les stats, chaque point de stats +3 % à son groupe. Tes cartes déjà montées en profitent."],
      en: ["Stronger cards", "Each card level gives +0.5% to every stat, each stat point +3% to its group. Cards you already trained get it too."] },
  ] },
  { v: "1.7", items: [
    { ico: "bottleCap", fr: ["Transfert d'entraînement", "Sur la fiche d'une carte, reprends l'entraînement d'une autre carte : 80 % des niveaux, puis tu répartis les points de stats."],
      en: ["Training transfer", "On a card's sheet, take over another card's training: 80% of the levels, then assign the stat points again."] },
  ] },
  { v: "1.6", items: [
    { ico: "bottleCap", fr: ["Fragments en combat", "Le Pokémon qui combat gagne parfois un fragment de sa famille, 5 au maximum par jour."],
      en: ["Fragments in battle", "The Pokémon fighting sometimes earns a fragment of its family, 5 a day at most."] },
  ] },
  { v: "1.5.2", items: [
    { ico: "festivalTicket", fr: ["Accessoires en combat", "Choisir un accessoire suffit pour qu'il soit porté en combat. La fiche du Pokémon le montre, dans un panneau Progression, Playstyles et Accessoire refait."],
      en: ["Accessories in battle", "Picking an accessory is enough to wear it in battle. The Pokémon sheet shows it, in a redesigned Progression, Playstyles and Accessory panel."] },
  ] },
  { v: "1.5", items: [
    { ico: "rareCandy", fr: ["Les Expéditions font monter", "Les Pokémon envoyés reviennent avec des niveaux : +1 pour 1 h, +3 pour 4 h, +6 pour 9 h."],
      en: ["Expeditions level up", "Pokémon sent away come back with levels: +1 for 1 h, +3 for 4 h, +6 for 9 h."] },
    { ico: "oldMap", fr: ["Maîtrise des zones", "Chaque voyage terminé dans une zone lui ajoute une étoile (5 au plus) et +1 objet aux voyages suivants. La première zone maîtrisée donne un accessoire."],
      en: ["Zone mastery", "Each finished trip to a zone adds a star (5 at most) and +1 item to later trips there. The first mastered zone gives an accessory."] },
    { ico: "festivalTicket", fr: ["Voyage d'événement", "Pendant un événement, un 4e voyage de 6 h vers sa zone rapporte sa monnaie."],
      en: ["Event trip", "During an event, a 4th 6 h trip to its zone brings back its currency."] },
  ] },
  { v: "1.4", items: [
    { ico: "rareCandy", fr: ["La GEN compte le niveau", "La GEN d'un Pokémon monte avec son niveau : la moitié de son MAX au niveau 1, le MAX au niveau 100. Les cartes du Draft et du marché affichent leur MAX."],
      en: ["GEN counts the level", "A Pokémon's GEN rises with its level: half its MAX at level 1, the MAX at level 100. Draft and market cards show their MAX."] },
    { ico: "vs", fr: ["GEN conseillée", "Boss et failles indiquent la GEN à viser, comparée à la GEN de ton équipe : vert prêt, orange presque, rouge trop tôt."],
      en: ["Recommended GEN", "Bosses and rifts show the GEN to aim for, next to your team's GEN: green ready, orange close, red too early."] },
    { ico: "festivalTicket", fr: ["Des sons", "Petits sons pour les tirages, les nouvelles cartes et les cadeaux. Désactivables dans les Paramètres."],
      en: ["Sounds", "Short sounds for draws, new cards and gifts. They can be turned off in Settings."] },
  ] },
  { v: "1.3", items: [
    { ico: "mysteryEgg", fr: ["Garde-robe d'accessoires", "Chapeaux, lunettes, ballons... se voient enfin sur les cartes, et tous tes Pokémon peuvent porter tous tes accessoires (fiche du Pokémon)."],
      en: ["Accessory wardrobe", "Hats, glasses, balloons... now show on the cards, and all your Pokémon can wear all your accessories (Pokémon sheet)."] },
    { ico: "festivalTicket", fr: ["Calendrier des cadeaux", "Du 20 décembre au 1er janvier : un cadeau par jour, 1 au choix parmi 3, dans la fenêtre des quêtes du jour."],
      en: ["Gift calendar", "From 20 December to 1 January: one present a day, pick 1 of 3, in the daily quests window."] },
    { ico: "fireGem", fr: ["Nuit des Feux le 28 décembre", "La suite du Festival : Feu et Fée, un œuf qui éclot en battant le boss, et un échange de fin d'événement."],
      en: ["Fireworks Night on 28 December", "The Festival goes on: Fire and Fairy, an egg that hatches as you beat the boss, and a last-days exchange."] },
  ] },
  { v: "1.2", items: [
    { ico: "iceGem", fr: ["Plus de cristaux, mieux expliqués", "Touche ton solde de cristaux (bouton ?) pour voir tout ce qui en donne. Les zones sauvages en donnent 2,5 fois plus vite."],
      en: ["More cristaux, clearly explained", "Tap your cristaux balance (? button) to see everything that gives some. Wild zones give them 2.5 times faster."] },
    { ico: "mysteryEgg", fr: ["Flocons dans la zone d'événement", "La zone d'événement est ouverte à tous et ses combats peuvent donner des Flocons pour la Galerie."],
      en: ["Snowflakes in the event zone", "The event zone is open to everyone and its fights can drop Snowflakes for the Gallery."] },
    { ico: "ticket", fr: ["Quêtes du jour en fenêtre", "Elles s'ouvrent une fois par jour, et à tout moment depuis l'onglet Événement. Les paliers montrent comment gagner des points."],
      en: ["Daily quests in a window", "They open once a day, and anytime from the Event tab. Milestones now show how to earn points."] },
    { ico: "oldMap", fr: ["Expédition sauvage en pause", "Le mode reste grisé jusqu'à la victoire sur le Professeur Chen : il sera revu plus tard."],
      en: ["Wild Expedition on hold", "The mode stays greyed out until you beat Professor Oak: it will be reworked later."] },
  ] },
  { v: "1.1", items: [
    { ico: "oldMap", fr: ["Expédition sauvage", "Nouveau mode (menu) : pars avec 1 Pokémon, enchaîne jusqu'à 30 vagues et choisis un bonus après chaque victoire. Vague 10 : le Pokémon est à toi."],
      en: ["Wild Expedition", "New mode (menu): start with 1 Pokémon, clear up to 30 waves and pick a bonus after each win. Wave 10: the Pokémon is yours."] },
    { ico: "clefablite", fr: ["Pierres Méga Z-A", "Les 25 Mégas de Légendes Z-A ont leur pierre. La faille ★★ la donne avec le Pokémon."],
      en: ["Z-A Mega Stones", "The 25 Legends Z-A Megas have their stone. The ★★ rift gives it with the Pokémon."] },
    { ico: "festivalTicket", fr: ["Série de connexion", "Un cadeau chaque jour où tu joues, un ticket de Draft le 7e jour. Un jour manqué ne remet pas la série à zéro."],
      en: ["Login streak", "A gift each day you play, a Draft ticket on day 7. A missed day never resets the streak."] },
    { ico: "ticket", fr: ["Échange et chapitres", "Dans le Draft : 5 cartes de Réserve B en trop contre 1 carte A. L'événement se raconte en chapitres."],
      en: ["Exchange and chapters", "In the Draft: 5 spare Reserve B cards for 1 A card. Events now tell a story in chapters."] },
  ] },
  { v: "1.0", items: [
    { ico: "ticket", fr: ["Cartes et Draft", "Chaque Pokémon a sa carte : GEN, rôle, style de jeu. Tire de nouvelles cartes avec les cristaux, dans le menu Draft."],
      en: ["Cards and Draft", "Every Pokémon has its card: GEN, role, Playstyle. Draw new cards with cristaux in the Draft menu."] },
    { ico: "festivalTicket", fr: ["Événements", "Objectifs, paliers à points, boss, puzzle et le fabuleux de l'événement, ouverts à tous, dans le menu Événement."],
      en: ["Events", "Goals, point milestones, bosses, a puzzle and the event's mythical, open to everyone, in the Event menu."] },
    { ico: "dimensionalStatue", fr: ["Failles", "Dans la Méga-Dimension : chaque jour, un Pokémon puissant à battre pour le garder."],
      en: ["Rifts", "In the Mega Dimension: each day, a strong Pokémon to beat and keep."] },
    { ico: "megaShard", fr: ["Boîte et Marché", "Trie tes Pokémon par GEN ou par rôle. Au Marché, achète la carte précise que tu veux ou vends celles qui ne te servent pas."],
      en: ["Box and Market", "Sort your Pokémon by GEN or role. At the Market, buy the exact card you want or sell the ones you don't use."] },
  ] },
]
const EVO_NEWS_V = EVO_NEWS[0].v
// 17/12: a player who skipped updates gets ONE window with every news item not seen yet (newest first). Seen
// items are remembered one by one (an entry can get new items with a later x.y.z update). Saves from before keep
// "newsSeen" (a version): everything from that version on counts as not seen, once. A new player only gets the latest.
const evoNewsKey = (it) => it.en[0]
const evoVerCmp = (a, b) => { const x = String(a).split(".").map(Number), y = String(b).split(".").map(Number); for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); return 0 }
function evoNewsUnseen(s = evoState()) {
  if (s.newsSeenItems) { const seen = new Set(s.newsSeenItems); return EVO_NEWS.filter((n) => n.items.some((it) => !seen.has(evoNewsKey(it)))).map((n) => ({ v: n.v, items: n.items.filter((it) => !seen.has(evoNewsKey(it))) })) }
  if (!s.newsSeen) return [EVO_NEWS[0]]
  return EVO_NEWS.filter((n) => evoVerCmp(n.v, s.newsSeen) >= 0) // the seen version too: items may have been added to it since
}
function evoNewsShow(force) {
  if (!force && (document.getElementById("evo-tuto") || saved.firstTimePlaying)) return false // nor over the first screen (its account button) // never on top of a tutorial
  const list = force ? [EVO_NEWS[0]] : evoNewsUnseen()
  if (!list.length) return false
  const lang = evoLang() === "fr" ? "fr" : "en"
  document.getElementById("evo-news")?.remove()
  const el = document.createElement("div")
  el.id = "evo-news"
  const title = list.length > 1 ? t("news.since", { v: list[0].v, from: list[list.length - 1].v }) : t("news.title", { v: list[0].v })
  el.innerHTML = `<div class="evo-tuto-card evo-news-card" onclick="event.stopPropagation()">
    <h3>${title}</h3>
    ${list.map((n) => `${list.length > 1 ? `<div class="evo-news-v">Evo ${n.v}</div>` : ""}${n.items.map((it) => `<div class="evo-news-item"><img src="img/items/${it.ico}.png" alt=""><div><b>${it[lang][0]}</b><p>${it[lang][1]}</p></div></div>`).join("")}`).join("")}
    <div class="evo-tuto-foot"><a class="evo-tuto-skip" href="https://github.com/pokechill-evo/pokechill-evo.github.io/blob/main/CHANGELOG.md" target="_blank" rel="noopener">${t("news.more")}</a><b class="evo-btn" onclick="evoNewsClose()">${t("news.ok")}</b></div>
  </div>`
  el.onclick = evoNewsClose
  document.body.appendChild(el)
  return true
}
function evoNewsClose() { const s = evoState(); s.newsSeen = EVO_NEWS_V; s.newsSeenItems = EVO_NEWS.flatMap((n) => n.items.map(evoNewsKey)); document.getElementById("evo-news")?.remove(); saveGame() }
// Feedback 16/12: no permanent "What's new" link by the menu; the window still opens once after each update.
setTimeout(() => { try { evoNewsShow() } catch (e) {} }, 4000)

// The corner label shows the real game version from version.json (updated with every release), not the save format "v6".
// Feedback 16/12: only the Evo version (bumped with every update), not the original game number.
function evoVersionLabel(v) { return v.evo ? `Evo ${v.evo}` : `v${String(v.version || "").replace(/-evo$/, "")}` }
async function evoShowVersion() {
  try {
    const v = await (await fetch(`version.json?t=${Date.now()}`, { cache: "no-store" })).json()
    const el = document.getElementById("game-version")
    if (el && v.version) { el.textContent = evoVersionLabel(v); el.title = v.build ? `build ${v.build}` : "" }
  } catch (e) {}
}
window.addEventListener("load", () => setTimeout(evoShowVersion, 1500))
{ const base = updateGameVersion; updateGameVersion = function () { const r = base.apply(this, arguments); evoShowVersion(); return r } } // the game rewrites the label: show the real version after it
