# Systèmes Evo

!!! success "Confirmé — code dans `scripts/evo/`, tests dans `tests/evo.test.js`"

La boucle : **combattre → récompenses → développer → expérimenter → défis → combattre**. Rien ne remplace le combat existant : tout s'y branche.

## Ressources
- **Pièces Chill** : seule nouvelle monnaie. Gagnées en battant des Pokémon sauvages (1 + niveau/25), au Draft et dans les événements.
- **Fragments** : propres à chaque espèce. Chaque capture d'un Pokémon déjà possédé en donne un ; transférer un exemplaire en donne aussi.
- **Super Bonbons** : objet existant, sert à l'entraînement des cartes.

## Cartes et éditions
Chaque Pokémon possédé a une **carte de base** gratuite. D'autres exemplaires s'obtiennent (Alpha, recrutement, Draft, événements). Chaque Pokémon combat avec la carte **équipée**.

| Édition | Spécialité |
|---|---|
| Classique | profil équilibré, Playstyle Argent |
| Régionale | Playstyle Or orienté attaque (Percuteur, Prédateur, Endurant) |
| Alpha | obtenue sur les Alphas, Playstyle Or offensif ou défensif |
| Hivernale | événement d'hiver, orientée Déf. Spé. et endurance |
| Événement | liée à l'événement en cours |
| Prestige | deux Playstyles Or |
| Limitée | Playstyle Élite (récompense du Draft parfait) |

Une édition n'est pas « plus forte » : elle penche vers un rôle. Un exemplaire penche aussi légèrement vers une statistique (et un peu moins une autre).

## Rangs
Six rangs, gemmes **gris → vert → bleu → violet → or → multicolore**. Chaque rang coûte des Pièces Chill et des fragments (500/10, 1 500/25, 4 000/50, 10 000/100, 25 000/200) et **spécialise une statistique au choix** (+4 %, 3 fois maximum par stat). Au rang 6, les Playstyles gagnent un niveau de qualité.

## Entraînement (1 à 30)
Distinct du niveau et du mode Entraînement existant. Chaque niveau coûte 1 à 5 Super Bonbons et exige que le Pokémon ait au moins le niveau `(palier + 1) × 3`. +0,5 % de dégâts infligés et −0,5 % de dégâts subis par niveau.

## Playstyles
Visibles sur chaque carte, qualité **Argent / Or / Élite / Multicolore** (×1 / ×1,5 / ×2 / ×2,5).

| Playstyle | Effet (Argent) |
|---|---|
| Éclair | attaque 5 % plus vite au-dessus de 50 % PV |
| Prédateur | +8 % de dégâts sur une cible sous 50 % PV |
| Rempart | −6 % de dégâts subis ; renforce le Gardien |
| Opportuniste | +8 % de dégâts sur une cible sous statut |
| Percuteur | +7 % aux capacités physiques |
| Stratège | renforce les conseils du Tacticien (+6 %) |
| Endurant | −8 % de fatigue d'équipe |

Garde-fou testé : une carte au maximum de tout reste sous ×2 de dégâts par rapport à une carte neuve.

## Rôles d'équipe
Dans le menu Équipe : un **Gardien** (réduit les dégâts subis par l'équipe selon ses étoiles Déf + Déf. Spé., 30 % max) et un **Tacticien** (+20 % aux capacités de son type). Un rôle ne s'applique pas quand son porteur est au combat.

## Draft
Six choix parmi trois offres, surtout des Pokémon que vous n'avez pas, chacun avec un Playstyle. Puis cinq dresseurs d'affilée, tous au niveau 50 ; une défaite termine la partie. Gratuit une fois par jour, ensuite 500 Pièces. Récompenses : 300 × victoires, bonus à 3 victoires, carte Limitée (et le Pokémon) à 5. Variantes : classique, type de l'événement, outsiders. Vos Pokémon possédés retrouvent leurs vraies données après chaque combat.

## Événements hebdomadaires
Définis dans `data/events.json` (dates, types, édition, règle, objectifs, récompenses). Sans événement programmé, une **semaine de type** automatique. Le défi hebdomadaire (Bronze, Argent, Or) applique une règle de composition d'équipe.

## Recrutement
Pièces Chill uniquement, 10 par jour, probabilités affichées. Classique : 85 % Classique, 10 % Régionale, 4 % Prestige, 1 % Limitée. Événement : 75 % Événement, 20 % Prestige, 5 % Limitée. Aucun achat réel.

## Exemplaires
Panneau Cartes → *Gérer les exemplaires* : sélection multiple, verrouillage, comparaison, transfert. Les cartes équipées, verrouillées et de base ne sont jamais proposées au transfert, et le transfert demande confirmation.

## Rencontres
**Alphas** (1 sur 40) : PV ×4, objet rare garanti, ils rejoignent l'équipe, 1 chance sur 4 de carte Alpha. **Épidémies** : une espèce peu commune domine une zone pendant 12 h.
