# Brief du porteur de projet — refonte du game design (reçu le 10/12/2026)

> Statut : **à démarrer après la publication** de la version Evo. Ordre convenu : phase 1 jusqu'aux Drafts, puis demander l'accord avant de continuer ; commit avant toute partie amis/compétition.

POKECHILL — REFONTE COMPLÈTE DU GAME DESIGN ET VISION À LONG TERME
1. OBJECTIF GÉNÉRAL
Je souhaite faire évoluer Pokechill en profondeur en développant de nouveaux systèmes de progression, de personnalisation, de recrutement, de collection, de stratégie et, à terme, de compétition multijoueur.
L'objectif est de donner au jeu une véritable profondeur et de nombreuses raisons de continuer à jouer sur le long terme.
Mais il y a une règle fondamentale à respecter :
Pokechill doit rester un jeu de combat Pokémon. Ce ne doit jamais devenir un jeu de collection dans lequel on passe plus de temps à ouvrir des packs, gérer des cartes et recruter qu'à jouer.
La boucle de gameplay principale doit rester :
COMBATS → RÉCOMPENSES → DÉVELOPPEMENT DES POKÉMON → CONSTRUCTION D'ÉQUIPE → NOUVELLES STRATÉGIES → NOUVEAUX COMBATS.
Les cartes, le recrutement, les Drafts et les événements doivent enrichir cette boucle, jamais la remplacer.
Je veux conserver l'identité de Pokechill, son moteur de combat, son contenu existant et son ambiance. Les nouvelles fonctionnalités doivent s'intégrer proprement au jeu.
Pour l'instant, nous travaillons principalement sur le GAME DESIGN. Une refonte graphique complète pourra être réalisée ultérieurement.
2. SYSTÈME DE CARTES POKÉMON
Je souhaite introduire un véritable système de cartes représentant les Pokémon possédés par le joueur.
Je t'ai montré un exemple de carte provenant de FC Mobile. Je ne veux surtout pas une copie de son interface. Je veux que tu imagines un système graphique original, identifiable comme appartenant à Pokechill.
La carte doit être esthétique, moderne, lisible et avoir une vraie identité.
Elle doit notamment permettre de visualiser rapidement :

* Le Pokémon.
* Sa note globale.
* Son rang de progression.
* Son niveau d'entraînement.
* Ses Playstyles.
* Ses caractéristiques.
* Son édition ou sa variante.
* Éventuellement son type et son rôle.

2.1. Les quatre systèmes à distinguer
Il est indispensable de ne pas confondre ces éléments.
A. La note globale
C'est un indicateur synthétique de la puissance et du développement de la carte.
Elle ne doit pas déterminer à elle seule la valeur stratégique d'un Pokémon.
Un Pokémon avec une note plus faible doit pouvoir être excellent grâce à ses caractéristiques, ses Playstyles et sa spécialisation.
B. Le rang de progression
Il est représenté par une gemme, un emblème ou un élément graphique situé sur la carte.
Il indique la progression permanente du Pokémon.
Les rangs pourraient avoir différentes apparences et couleurs, par exemple argent, or, violet et des niveaux supérieurs à définir.
Le système doit avoir une véritable progression visuelle.
C. L'entraînement
Chaque Pokémon possède un niveau d'entraînement indépendant, allant de 1 à 30.
Il doit permettre de développer progressivement ses capacités.
Il faut analyser le système d'entraînement déjà présent dans le jeu et l'adapter plutôt que créer deux systèmes concurrents.
D. Les Playstyles et caractéristiques
Ils définissent la manière dont le Pokémon se comporte en combat et ses spécialités.
Ils doivent avoir un impact réel sur le gameplay.
2.2. Identité graphique des cartes
Je veux une carte qui donne immédiatement envie de la regarder.
Quelques éléments possibles :

* Illustration du Pokémon mise en valeur.
* Cadre propre à chaque édition.
* Effets de lumière.
* Particules.
* Reflets animés.
* Gemme de progression.
* Icônes de Playstyles.
* Indicateur d'entraînement.
* Animations propres aux cartes prestigieuses.
* Différences visuelles entre les rangs.

Il ne faut pas encore passer du temps à développer toute la direction artistique définitive.
En revanche, le game design doit préciser les informations affichées, leur hiérarchie et les différents états visuels.
Les animations doivent être prévues dès la conception.
2.3. Les éditions de cartes
Je souhaite pouvoir proposer différentes versions d'un même Pokémon.
Exemples :

* Édition classique.
* Édition spéciale.
* Édition événementielle.
* Édition saisonnière.
* Édition prestigieuse.
* Éventuellement des éditions thématiques.

Ces éditions peuvent posséder des illustrations, des cadres, des animations, des Playstyles ou des caractéristiques différents.
Attention : une édition plus rare ne doit pas automatiquement être plus forte.
Il faut préserver l'équilibrage et permettre à différentes versions d'un Pokémon d'avoir des intérêts stratégiques distincts.
Les éditions doivent enrichir la personnalisation et les possibilités de jeu, sans rendre les Pokémon classiques inutiles.
3. PROGRESSION DES CARTES ET POINTS DE SPÉCIALISATION
Je souhaite un système inspiré des points de progression de FC Mobile.
À chaque nouveau rang, le joueur reçoit des points qu'il peut distribuer dans différentes branches.
Le but est de permettre à deux joueurs possédant le même Pokémon de développer des versions différentes.
3.1. Branches envisagées
Première proposition :

1. Attaque : amélioration des capacités physiques.
2. Défense : amélioration de la résistance physique.
3. Attaque spéciale : développement de la puissance spéciale.
4. Défense spéciale : résistance aux attaques spéciales.
5. Vitesse : développement de la rapidité.

Une branche Technique ou Soutien pourrait également être envisagée si le moteur le permet.
Je souhaite que les choix aient des conséquences réelles sur le gameplay.
3.2. Règles de progression

* Chaque rang débloque des points.
* Le joueur choisit où les investir.
* Les points disponibles sont limités.
* Les statistiques internes restent numériques.
* L'interface peut afficher les rangs sous forme de gemmes, d'étoiles ou de niveaux.
* Une réinitialisation des points pourrait être possible contre des ressources.

Il faut définir précisément les coûts, les limites, les bonus et l'équilibrage.
Ne donne pas automatiquement les mêmes améliorations à tous les Pokémon.
Les statistiques doivent rester compatibles avec le moteur de combat existant.
4. PLAYSTYLES
Les Playstyles doivent donner une véritable identité tactique aux Pokémon.
Ce ne sont pas de simples bonus de statistiques.
Ils doivent modifier le comportement du Pokémon ou certaines interactions du combat.
Je souhaite commencer avec les 14 concepts suivants.
Playstyles offensifs
Éclair
Favorise la vitesse et l'exploitation des occasions d'attaquer en premier.
Prédateur
Devient plus dangereux face à un adversaire déjà affaibli.
Percuteur
Favorise les attaques directes et la pression offensive.
Finisseur
Excelle à terminer un adversaire proche de la défaite.
Playstyles défensifs
Rempart
Spécialisation dans la résistance et la protection de l'équipe.
Protecteur
Favorise les mécaniques de couverture et la protection des coéquipiers.
Endurant
Devient plus efficace dans les combats prolongés.
Playstyles tactiques
Stratège
Exploite les changements de Pokémon, les effets et les synergies.
Opportuniste
Profite des erreurs et des ouvertures adverses.
Contrôleur
Se spécialise dans les altérations d'état et la limitation des possibilités adverses.
Adaptable
S'ajuste à la composition ou au comportement de l'équipe adverse.
Playstyles techniques et soutien
Vengeur
Réagit particulièrement bien lorsqu'un allié est mis hors combat.
Amplificateur
Renforce certaines capacités ou synergies de l'équipe.
Technicien
Valorise les capacités précises, les combinaisons et les effets secondaires.
Cette liste est une base de conception et non une liste définitive.
Tu dois :

* Vérifier les doublons.
* Identifier les Playstyles trop proches.
* Proposer des améliorations.
* Définir les conditions d'activation.
* Définir les effets réels.
* Déterminer les compatibilités.
* Tester leur équilibre avec les capacités existantes.

4.1. Niveaux des Playstyles
Je propose trois niveaux :

* Argent.
* Or.
* Élite.

Chaque niveau peut améliorer l'effet ou modifier certaines conditions d'activation.
Certaines cartes pourront posséder deux Playstyles.
Attention : deux Playstyles ne doivent pas systématiquement rendre une carte supérieure à toutes les autres.
Il faut éviter les combinaisons abusives.
5. CARACTÉRISTIQUES
Je souhaite également introduire des caractéristiques individuelles inspirées des traits de FC Mobile, comme Coup franc puissant, Tir en finesse ou Meneur de jeu.
Ces caractéristiques sont différentes des Playstyles.
Un Playstyle définit le comportement général du Pokémon.
Une caractéristique définit une aptitude particulière ou une spécialité technique.
Première liste de concepts :

1. Précision chirurgicale : spécialisation dans les capacités précises.
2. Puissance élémentaire : valorisation de certaines attaques du type principal.
3. Brise-garde : meilleure capacité à franchir les défenses adverses.
4. Expert des critiques : spécialisation dans les coups critiques.
5. Attaque fulgurante : valorisation de certaines capacités prioritaires.
6. Contre-attaque : spécialisation dans les ripostes.
7. Maître des altérations : meilleure exploitation des altérations d'état.
8. Instinct protecteur : spécialisation dans les mécaniques de protection.
9. Récupération : amélioration de certaines mécaniques de récupération.
10. Enchaînement : valorisation de séquences d'actions efficaces.
11. Percée élémentaire : meilleure exploitation des faiblesses élémentaires.
12. Maîtrise tactique : interactions améliorées avec les effets de terrain et les changements.
13. Dernier souffle : avantage conditionnel lorsque le Pokémon est en difficulté.
14. Chasseur de faiblesses : spécialisation dans les attaques super efficaces.
15. Meneur de jeu : amélioration des synergies et effets de soutien.
16. Volonté inébranlable : résistance à certaines perturbations.

Cette liste doit être analysée et améliorée.
Chaque caractéristique doit avoir un effet concret et vérifiable dans le moteur.
Certaines peuvent être propres à certaines espèces ou éditions.
Il ne faut pas donner toutes les caractéristiques à tous les Pokémon.
6. LES DEUX PREMIERS DRAFTS
Je souhaite introduire deux Drafts permanents dès les premières étapes de progression.
Un Draft doit être une véritable activité de gameplay, pas simplement un tirage au sort.
Le joueur doit choisir des Pokémon, construire une équipe temporaire et participer à des combats.
Les Pokémon utilisés dans un Draft ne sont pas automatiquement ajoutés à la collection permanente.
Les Drafts doivent permettre de découvrir des Pokémon, de tester des stratégies et de jouer avec des équipes inhabituelles.
6.1. Draft 1 — Premières rencontres
Premier Draft accessible relativement tôt.
Concept :

* Sélections de Pokémon variés.
* Plusieurs types et rôles.
* Choix progressif des Pokémon.
* Construction d'une équipe temporaire.
* Série de combats.
* Difficulté progressive.
* Récompenses adaptées au début de progression.

Objectif : apprendre à construire une équipe équilibrée et comprendre les synergies.
Le Draft doit être accessible sans nécessiter une collection importante.
6.2. Draft 2 — Épreuve des affinités
Deuxième Draft débloqué après une première progression.
Concept :

* Sélections plus spécialisées.
* Contraintes de types ou de rôles.
* Synergies entre certains Pokémon.
* Règles spéciales variables.
* Adversaires plus spécialisés.
* Récompenses supérieures.

Objectif : tester la capacité du joueur à improviser et à construire une stratégie cohérente.
6.3. Déroulement des Drafts
Je propose un fonctionnement de base :

1. Le joueur reçoit une sélection de Pokémon.
2. Il en choisit un.
3. Une nouvelle sélection apparaît.
4. Il répète jusqu'à constituer son équipe.
5. Il dispute plusieurs combats.
6. Ses performances déterminent ses récompenses.

Il faut définir :

* La taille des équipes.
* Le nombre de choix.
* La durée d'une session.
* La difficulté.
* Les règles de combat.
* Les récompenses.
* Les possibilités de recommencer.

Les Drafts doivent être renouvelables et intéressants même après plusieurs dizaines de sessions.
À terme, des Drafts thématiques et événementiels pourront être ajoutés.
7. SYSTÈME DE RÉSERVES ET RECRUTEMENT
C'est l'un des systèmes les plus importants.
Je souhaite organiser les Pokémon disponibles selon plusieurs niveaux de sélection.
Le principe est inspiré de la notion de joueurs vedettes de FC Mobile, mais adapté à Pokechill.
Le système doit permettre de recruter des Pokémon intéressants sans transformer le jeu en machine à collectionner.
7.1. Réserve A
La Réserve A est la sélection la plus prestigieuse du moment.
Elle présente trois Pokémon vedettes.
Ces trois cartes sont les plus convoitées de la sélection.
Elles doivent avoir :

* Une note de référence élevée pour la période.
* Des Playstyles intéressants.
* Des caractéristiques distinctives.
* Une édition et une présentation particulières.

La note de référence doit commencer relativement bas.
Je ne souhaite pas commencer avec des cartes à 90.
La puissance générale des nouvelles sélections pourra progresser au fil des mises à jour.
Exemple purement illustratif :

* Premier jour : meilleure carte de référence à 70.
* Deuxième jour : nouvelle sélection à 71.
* Troisième jour : nouvelle sélection à 72.

Les anciennes cartes ne perdent jamais leur note lorsqu'une nouvelle sélection apparaît.
Ce sont les nouvelles sélections qui peuvent progressivement proposer des cartes plus développées.
Il faudra déterminer si les trois cartes vedettes sont renouvelées quotidiennement, périodiquement ou lors de nouvelles sélections.
Ne fixe pas arbitrairement une rotation quotidienne avant d'avoir étudié les conséquences sur le rythme de progression.
7.2. Réserve B
La Réserve B propose des Pokémon de niveau intermédiaire.
Ils sont intéressants, peuvent avoir des Playstyles spécialisés et doivent rester utiles.
Ils sont moins prestigieux que les trois cartes vedettes de la Réserve A, mais ne doivent pas être de simples cartes inutiles.
7.3. Rencontres classiques
Il faut conserver les Pokémon classiques accessibles par les zones et les mécaniques habituelles du jeu.
Ils constituent la base de la progression.
Le joueur doit toujours avoir des raisons d'explorer les zones, de capturer des Pokémon et de développer son équipe.
Les Pokémon classiques doivent pouvoir rivaliser avec des cartes plus prestigieuses grâce à leur stratégie, leur entraînement et leur spécialisation.
7.4. Recrutement
Le recrutement doit être un système clair et agréable.
Il doit permettre d'obtenir de nouveaux Pokémon ou des variantes de cartes.
Il faut définir :

* Les coûts.
* Les ressources utilisées.
* Les probabilités si un système aléatoire est retenu.
* Les garanties éventuelles.
* Les rotations.
* Les conditions de déblocage.
* Les limites et protections contre les doublons.

Le recrutement ne doit jamais devenir le seul moyen d'obtenir de bons Pokémon.
8. FRAGMENTS, DOUBLONS ET GESTION DE COLLECTION
Je souhaite introduire une économie de fragments.
Les fragments peuvent servir à :

* Recruter.
* Débloquer certaines cartes.
* Améliorer certaines cartes.
* Obtenir des ressources de progression.

Les doublons doivent avoir une utilité.
Cependant, il ne faut pas obliger les joueurs à sacrifier leurs Pokémon utiles.
Il faudra notamment prévoir :

* Verrouillage des Pokémon.
* Transfert de doublons en lot.
* Confirmation avant toute opération irréversible.
* Protection des cartes rares ou favorites.
* Conversion des doublons en fragments.
* Gestion claire des ressources.
* Historique des opérations importantes.

Il faut également déterminer si les fragments sont universels ou spécifiques à certaines catégories.
L'économie doit être équilibrée avec les récompenses obtenues en combat, dans les zones, les Drafts et les événements.
Le joueur doit pouvoir progresser sans être obligé de recruter constamment.
9. ANIMATIONS ET EXPÉRIENCE DE RECRUTEMENT
Je souhaite que l'obtention d'une carte soit un moment particulièrement satisfaisant.
Le nom de l'animation ou du système pourrait être :

* Révélation.
* Éveil.
* Appel.
* Sélection.

Mon premier choix est « Révélation ».
Animations envisagées :
Révélation d'une carte

* Apparition progressive.
* Mise en lumière du Pokémon.
* Effets visuels.
* Présentation de ses caractéristiques.

Progression de rang

* Transformation visuelle de la gemme.
* Évolution du cadre.
* Effets lumineux.
* Animation de validation.

Édition spéciale

* Effets particuliers.
* Fond animé.
* Particules.
* Présentation différente.

Il faut prévoir des animations rapides et fluides, avec la possibilité de les passer.
La qualité graphique devra être travaillée ultérieurement, mais les événements et les étapes de ces animations doivent être définis dans le game design.
10. ÉVÉNEMENTS HEBDOMADAIRES
Je souhaite donner régulièrement de nouvelles raisons de jouer.
Il faut prévoir un système d'événements configurable.
Exemples :

* Événement hivernal.
* Événement consacré à un type.
* Événement régional.
* Défi de combat.
* Événement de collection.
* Événement de recrutement.
* Draft thématique.
* Défi avec équipe imposée.

Chaque événement peut proposer :

* Des objectifs.
* Des combats spécifiques.
* Des récompenses.
* Des fragments.
* Des ressources.
* Des cosmétiques.
* Des cartes ou éditions particulières.

L'architecture doit permettre de préparer et configurer de nouveaux événements sans devoir modifier le moteur du jeu à chaque fois.
Les événements doivent encourager les combats et la découverte de stratégies.
11. PROGRESSION À TOUS LES STADES DU JEU
Il est très important que les nouvelles fonctionnalités ne soient pas toutes réservées au endgame.
Je souhaite une progression progressive.
Début de jeu

* Découverte des cartes.
* Premiers entraînements.
* Premiers rangs.
* Premières spécialisations.
* Premier Draft.
* Premières récompenses.
* Premiers objectifs.

Milieu de jeu

* Développement approfondi des cartes.
* Playstyles.
* Caractéristiques.
* Deuxième Draft.
* Réserve A et B.
* Recrutement.
* Événements.
* Synergies plus complexes.

Fin de jeu

* Optimisation des équipes.
* Combinaisons avancées.
* Cartes prestigieuses.
* Défis complexes.
* Drafts spécialisés.
* Événements difficiles.
* Contenu de fin de jeu.

Chaque étape doit apporter de nouvelles possibilités sans rendre les précédentes inutiles.
12. SYSTÈME SOCIAL ET AMITIÉ — FUTURE VERSION
Une fois les systèmes fondamentaux terminés, je souhaite introduire une dimension communautaire.
Chaque joueur pourrait disposer d'un profil.
Informations possibles :

* Pseudo.
* Avatar.
* Niveau général.
* Équipe principale.
* Pokémon favoris.
* Rang compétitif.
* Historique des combats.
* Statistiques.
* Titres et distinctions.

Fonctionnalités :

* Ajouter un joueur.
* Envoyer et recevoir des demandes d'amitié.
* Accepter ou refuser les demandes.
* Supprimer un ami.
* Consulter les profils.
* Comparer les équipes.
* Voir le statut en ligne.
* Défier un ami.

Il faudra prévoir un système de protection contre le spam et les abus.
12.1. Défis amicaux
Les joueurs doivent pouvoir s'affronter sans conséquence sur leur classement.
Possibilités :

* Combats directs.
* Règles personnalisées.
* Équipes expérimentales.
* Historique des affrontements.

Ces combats doivent permettre de tester les stratégies et les Playstyles.
13. COMBATS EN LIGNE
Je souhaite ensuite développer un véritable mode multijoueur.
Deux modes principaux :
Combats amicaux

* Affronter un ami.
* Aucun impact sur le classement.
* Tester des équipes.

Combats classés

* Matchmaking.
* Victoires et défaites.
* Points de classement.
* Divisions.
* Récompenses.

Le mode en ligne doit utiliser le moteur de combat de Pokechill.
Il faut étudier si les combats peuvent être synchrones ou si une autre approche est plus adaptée à l'architecture existante.
Il faudra prévoir :

* Authentification.
* Identifiants uniques.
* Synchronisation.
* Gestion des déconnexions.
* Validation serveur des résultats.
* Protection contre la triche.
* Historique des combats.
* Sauvegarde des données compétitives côté serveur.

Ne construis pas un système de combat indépendant du moteur existant.
14. CLASSEMENT COMPÉTITIF
Je souhaite un classement avec plusieurs divisions.
Première proposition :

1. Débutant.
2. Combattant.
3. Expert.
4. Maître.
5. Champion.
6. Légende.

Chaque division peut comporter plusieurs paliers.
Exemple :

* Combattant III.
* Combattant II.
* Combattant I.
* Expert III.
* Expert II.
* Expert I.

Les victoires font gagner des points et les défaites peuvent en faire perdre.
Il faut concevoir un système juste, qui évite les progressions trop faciles et les blocages interminables.
14.1. Récompenses
À chaque nouveau palier, le joueur reçoit des récompenses.
Exemples :

* Fragments.
* Ressources d'entraînement.
* Matériaux de progression.
* Titres.
* Badges.
* Éléments cosmétiques.
* Récompenses saisonnières.

Les récompenses ne doivent pas donner un avantage compétitif démesuré.
14.2. Classement mondial
À terme :

* Classement général.
* Meilleurs joueurs.
* Division.
* Points.
* Nombre de victoires.
* Taux de victoire.
* Statistiques de saison.

Il faudra prévenir les abus et les matchs arrangés.
15. BOTS ET ADVERSAIRES IA
C'est une fonctionnalité indispensable à anticiper.
La communauté risque d'être peu nombreuse au lancement du multijoueur.
Il faut donc pouvoir proposer des adversaires IA pour éviter des temps d'attente trop longs.
15.1. Matchmaking hybride

1. Rechercher d'abord un joueur humain.
2. Chercher un adversaire de niveau comparable.
3. Élargir progressivement la recherche.
4. Si aucun joueur convenable n'est disponible après un délai raisonnable, proposer un bot.

Il faut rester transparent sur le fait qu'il s'agit d'une IA.
Ne jamais présenter un bot comme un véritable joueur humain.
15.2. Niveaux de difficulté

* Débutant : décisions simples.
* Amateur : compréhension des avantages élémentaires.
* Confirmé : changements et capacités utilisés correctement.
* Expert : stratégie cohérente.
* Champion : exploitation des synergies et situations tactiques complexes.

Les bots doivent respecter les mêmes règles et informations que les joueurs.
Ils ne doivent pas tricher ou connaître les informations cachées.
15.3. Progression contre les bots
Je souhaite que les bots permettent de continuer à jouer et de s'entraîner.
Cependant, les victoires contre des bots ne doivent pas être équivalentes aux victoires contre des joueurs humains.
Il faut distinguer :

* Combats humains.
* Combats IA.
* Récompenses.
* Progression.
* Classement compétitif.

Le classement principal doit conserver une vraie valeur compétitive.
16. SAISONS ET TOURNOIS
À plus long terme, je souhaite introduire des saisons compétitives.
Une saison peut durer plusieurs semaines.
Elle pourrait proposer :

* Un classement renouvelé.
* Des récompenses spécifiques.
* Des titres exclusifs.
* Des badges.
* Des objectifs.
* Des événements spéciaux.
* Des règles compétitives thématiques.

Exemples :

* Saison consacrée à certains types.
* Saison avec restrictions d'équipe.
* Saison mettant en avant certains Playstyles.
* Saison avec des règles particulières.

Les changements doivent renouveler les stratégies sans obliger les joueurs à reconstruire leur équipe en permanence.
Plus tard, on pourra ajouter :

* Tournois entre amis.
* Tournois communautaires.
* Classements hebdomadaires.
* Défis spéciaux.
* Événements multijoueurs.
* Récompenses de tournoi.

17. LANGUES : FRANÇAIS ET ANGLAIS
Je souhaite que Pokechill soit disponible intégralement en français et en anglais dès le lancement de la nouvelle version.
Il faut :

* Un écran de sélection initiale avec les drapeaux français et britannique.
* La mémorisation de la langue choisie.
* La possibilité de changer la langue dans les paramètres.
* Des traductions centralisées.
* Une traduction complète de l'interface.
* Une traduction des descriptions.
* Les événements.
* Les tutoriels.
* Les notifications.
* Les messages d'erreur.
* Les nouvelles fonctionnalités.
* Le wiki.

Il ne faut pas traduire arbitrairement les noms officiels des Pokémon, attaques ou talents.
Il faut utiliser les traductions officielles lorsqu'elles existent.
Toutes les nouvelles fonctionnalités doivent être conçues pour supporter les deux langues.
18. DIRECTION ARTISTIQUE ET INTERFACE
La refonte graphique complète sera une étape ultérieure.
Pour le moment, je souhaite définir les principes de conception :

* Conserver l'identité pixel art de Pokechill.
* Moderniser progressivement l'interface.
* Créer des cartes visuellement marquantes.
* Prévoir des animations.
* Concevoir de beaux menus.
* Donner une identité visuelle aux réserves.
* Distinguer les éditions.
* Donner de la valeur aux progressions de rang.
* Soigner les animations de révélation.
* Garder une interface claire et rapide.

Je veux que les éléments importants donnent une sensation de qualité et de récompense.
Mais l'interface ne doit jamais devenir encombrée ou compliquée.
Le joueur doit pouvoir accéder rapidement aux combats et à son équipe.
19. ARCHITECTURE TECHNIQUE ET COMPATIBILITÉ
Il faut préparer le projet pour ces évolutions sans tout développer immédiatement.
Points à anticiper :

* Identifiants uniques des joueurs.
* Identifiants uniques des Pokémon possédés.
* Séparation entre espèces, éditions et exemplaires possédés.
* Séparation entre collection et combat.
* Structure de progression stable.
* Gestion des statistiques numériques.
* Système de sauvegarde versionné.
* Compatibilité des anciennes sauvegardes.
* Traductions centralisées.
* Données d'événements configurables.
* Systèmes de recrutement configurables.
* Architecture future pour les comptes et les données serveur.
* Validation des résultats compétitifs côté serveur.
* Centralisation des règles de combat.

Il faut éviter de multiplier les systèmes qui font la même chose.
Avant de créer une nouvelle fonctionnalité, vérifie toujours si un système existant peut être adapté.
20. ORDRE DE DÉVELOPPEMENT ET PRIORITÉS
Je veux absolument respecter cet ordre.
PHASE 1 — GAMEPLAY ET PROGRESSION
Priorité absolue.

1. Analyse des systèmes existants.
2. Cartes et éditions.
3. Note globale.
4. Rangs.
5. Points de spécialisation.
6. Entraînement jusqu'au niveau 30.
7. Playstyles.
8. Caractéristiques.
9. Réserves A et B.
10. Recrutement.
11. Fragments.
12. Doublons.
13. Gestion de collection.
14. Deux premiers Drafts.
15. Événements.
16. Équilibrage général.

Cette phase doit être entièrement fonctionnelle avant de passer à la suivante.
PHASE 2 — SOCIAL

1. Profils.
2. Identifiants de joueurs.
3. Liste d'amis.
4. Demandes d'amitié.
5. Défis amicaux.

PHASE 3 — COMPÉTITION

1. Comptes et authentification.
2. Combats en ligne.
3. Matchmaking.
4. Bots.
5. Divisions.
6. Classement.
7. Récompenses.
8. Saisons.

PHASE 4 — COMMUNAUTÉ

1. Tournois.
2. Classements avancés.
3. Événements multijoueurs.
4. Activités communautaires.
5. Récompenses saisonnières.

21. CE QUE J'ATTENDS DE TOI MAINTENANT
Ne commence pas à coder toutes ces fonctionnalités immédiatement.
Je veux d'abord un véritable travail de game design et d'analyse du projet existant.
Tu dois :
1. Auditer l'existant
Étudier le moteur, les statistiques, les systèmes de combat, les captures, les entraînements, les sauvegardes, les zones et les fonctionnalités déjà présentes.
Identifier précisément ce qui existe et ce qui doit être créé.
2. Vérifier la faisabilité
Pour chaque système proposé, expliquer :

* Ce qui peut être réutilisé.
* Ce qui doit être adapté.
* Ce qui doit être développé.
* Les risques techniques.
* Les risques d'équilibrage.

3. Définir les mécaniques
Transformer chaque idée en règles concrètes.
Ne pas rester au niveau des concepts.
Définir les coûts, les effets, les conditions, les limites, les récompenses et les interactions.
4. Tester la cohérence
Vérifier que :

* Les Pokémon classiques restent utiles.
* Les cartes prestigieuses ne dominent pas tout.
* Les Playstyles ne créent pas de combinaisons abusives.
* La note ne détermine pas seule la puissance.
* Les Drafts restent intéressants.
* Le recrutement ne remplace pas les captures.
* Les ressources sont équilibrées.
* La progression reste agréable à chaque stade.

5. Mettre à jour la documentation
Créer ou mettre à jour les documents de conception, notamment :

* La vision générale du jeu.
* Le système de cartes.
* La progression.
* Les Playstyles.
* Les caractéristiques.
* Les Drafts.
* Les Réserves et le recrutement.
* L'économie et les fragments.
* Les événements.
* La vision multijoueur.
* La roadmap.

6. Me présenter une proposition cohérente
Je veux un document complet, organisé et suffisamment précis pour servir de référence au développement.
Ne valide pas automatiquement toutes mes idées.
Si une mécanique est mauvaise, redondante, trop complexe ou déséquilibrée, explique pourquoi et propose mieux.
Je préfère un système bien conçu avec moins de fonctionnalités qu'un jeu rempli de mécaniques superficielles.
LA VISION FINALE
Je veux que Pokechill devienne un jeu dans lequel le joueur a toujours une bonne raison de revenir :

* Capturer de nouveaux Pokémon.
* Développer ses Pokémon favoris.
* Construire des équipes différentes.
* Choisir des spécialisations.
* Découvrir des Playstyles.
* Participer à des Drafts.
* Recruter de nouvelles cartes.
* Explorer de nouvelles zones.
* Participer à des événements.
* Relever des défis.
* Affronter des adversaires IA.
* Jouer avec ses amis.
* Participer à la compétition.
* Monter dans les divisions.
* Obtenir des récompenses.
* Participer à des saisons et tournois.

Mais les combats doivent toujours rester le cœur du jeu.
La collection, les cartes, le recrutement et la progression sont des outils au service du gameplay.
Je veux un Pokechill ambitieux, stratégique, beau, accessible aux nouveaux joueurs et capable de retenir les joueurs expérimentés pendant longtemps.
