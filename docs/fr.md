# E-Redes (Portugal)

Consommation quart-horaire des compteurs électriques portugais E-Redes.

## Prérequis

Il faut un compteur intelligent (contador inteligente) au Portugal, un compte sur le [Balcão Digital E-Redes](https://balcaodigital.e-redes.pt) et le CPE de votre compteur (PT0002…, indiqué sur votre facture).

## Configuration

Ouvrez l'onglet **Configuration** et saisissez votre e-mail, mot de passe, CPE et l'intervalle de rafraîchissement (15 minutes minimum, une heure par défaut). Cliquez sur **Tester la connexion E-Redes** pour vérifier le compte. Ajoutez ensuite le compteur depuis l'onglet **Découverte**.

## Utilisation

Le compteur expose trois valeurs : consommation du dernier quart d'heure (kWh), puissance moyenne (kW) et consommation du jour (kWh, la journée change à minuit heure du Portugal). Chaque quart d'heure est enregistré dans l'historique à sa propre date, même si E-Redes le publie en retard.

## Scènes et tableaux de bord

- **Déclencheur « Nouvelles données de consommation »** : émis après chaque rafraîchissement qui apporte de nouveaux quarts d'heure ; variables : kWh, puissance, consommation du jour, nombre de quarts d'heure.
- **Action « Rafraîchir la consommation »** : récupère les données tout de suite ; sorties : nouveaux quarts d'heure, dernier kWh, puissance.
- **Widget « Consommation électrique »** : puissance, consommation du jour, fraîcheur des données et bouton de rafraîchissement.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-e-redes-portugal/issues). Votre mot de passe n'est envoyé qu'à E-Redes et stocké par Gladys.
