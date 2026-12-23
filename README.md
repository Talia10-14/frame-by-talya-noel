# Le sapin des souvenirs · Frame by Talya

[Découvrir le site](https://frame-by-talya-noel.vercel.app/)

Faites défiler la page ou glissez vers le haut sur mobile pour former le sapin. Inversez le geste pour revenir au début. Le bouton en bas à droite permet de couper ou de réactiver la musique.

## Lancer le site en local

À la racine du dépôt, lancez `python3 -m http.server 8000`, puis ouvrez [localhost:8000](http://localhost:8000/). Le serveur HTTP permet au navigateur de charger les modèles 3D. Aucune compilation n’est nécessaire.

## Structure du projet

- `index.html` contient la scène, les styles et les indications de défilement.
- `film.js` pilote la caméra et le ruban de photos et de vidéos.
- `globes.js` et `velours.js` dessinent les boules et le bonnet.
- `voeux.js` anime l’écriture de « Joyeux Noël ».
- `music.js` gère la lecture de la musique.
- `atelier/` contient les modèles et les textures. Les photos et vidéos se trouvent dans `noel/`.
