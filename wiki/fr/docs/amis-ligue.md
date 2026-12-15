# <img class="px" src="/pokechill-evo/img/items/heartScale.png" alt="" style="height:1.4em;vertical-align:middle"> Amis et Ligue

!!! warning "En pause depuis la 7.9"
    Les onglets Amis et Ligue sont retirés du jeu pour l'instant : un combat contre l'équipe d'un ami n'est pas un vrai jeu ensemble, et la Ligue demande de vrais joueurs. Les codes et les résultats déjà enregistrés sont gardés dans la sauvegarde.

!!! success "Confirmé — `scripts/evo/social.js`, combats testés dans le vrai moteur"

## Amis

![Écran Amis](img/friends.jpg){ .shot }

<ol class="evo-steps">
<li>Ouvrez <b>Amis</b> et copiez <b>votre code ami</b>, par exemple <code>PK-PV953-HDK6K-KWYET-TZH9A-9AHWS-K9FR</code>.</li>
<li>Envoyez-le à un ami (Discord, message…).</li>
<li>Il le colle dans <b>Ajouter un ami</b>, avec votre pseudo s'il le souhaite.</li>
<li>Il peut alors lancer un <b>combat amical</b> contre votre équipe.</li>
</ol>

- Le code contient **votre équipe actuelle et son niveau** : de 11 caractères (1 Pokémon) à 29 (6 Pokémon). Renvoyez-le quand votre équipe change : recoller un code met l'équipe à jour et garde le pseudo.
- 50 amis au maximum. Un code abîmé ou inconnu est refusé avec un message clair.

### Combat amical

- Votre ami affronte votre équipe **comme un dresseur du jeu** : mêmes espèces, un niveau unique pour l'équipe (le plus haut), attaques choisies par le jeu.
- **Aucune récompense, aucun classement** ; victoires et défaites sont comptées par ami.
- **Un changement volontaire de Pokémon toutes les 15 secondes.** Remplacer un Pokémon K.O. reste toujours possible.

!!! info "Sans serveur"
    Pokechill Evo est une page web sans serveur : les **demandes d'ami**, le **statut en ligne** et un **classement entre joueurs** ne sont pas encore possibles.

## <img class="px" src="/pokechill-evo/img/items/dimensionalCrown.png" alt="" style="height:1.3em;vertical-align:middle"> Ligue IA

![Écran Ligue](img/league.jpg){ .shot }

Tous les adversaires sont des **dresseurs IA**, toujours marqués <span class="tag ai">IA</span>. C'est un classement solo.

| Division | Paliers | Niveau adverse | Pokémon adverses |
|---|---|---|---|
| Débutant | III · II · I | 15 / 20 / 25 | 3 |
| Combattant | III · II · I | 30 / 35 / 40 | 4 |
| Expert | III · II · I | 48 / 54 / 60 | 5 |
| Maître | III · II · I | 66 / 72 / 78 | 6 |
| Champion | III · II · I | 84 / 90 / 96 | 6 |
| Légende | — | 115 | 6 |

- **Victoire : +25 points. Défaite ou abandon : −15.** 100 points par palier.
- On ne redescend **jamais sous une division atteinte** pendant la saison.
- **Une saison par mois** : à chaque nouvelle saison, on repart au début de la division du dessous.
- Perdre puis recommencer fait affronter **le même dresseur** ; une victoire fait passer au suivant.
- Récompense actuelle : un **titre** par nouvelle division atteinte.
- Même règle de changement que les combats amicaux : un changement volontaire toutes les 15 s.

!!! warning "Valeurs à valider"
    Points, niveaux et récompenses de la Ligue sont des valeurs de départ.
