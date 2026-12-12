# Petit Paris

Jeu 3D pour navigateur, clavier, souris et écran tactile. [Jouer en ligne](https://petit-paris-beta.vercel.app/).

- Le Paris miniature réunit neuf monuments et les deux rives de la Seine. Un [jardin face aux 48 gardiens](https://petit-paris-beta.vercel.app/#gardiens) permet de voir comment ils forment la muraille en se tenant par les bras.
- Le quartier de Passy se visite à l’échelle 1:1. Les entrées directes donnent sur la [rue de l’Assomption](https://petit-paris-beta.vercel.app/#assomption), la [rue de Passy](https://petit-paris-beta.vercel.app/#passy) et l’[avenue Mozart](https://petit-paris-beta.vercel.app/#mozart).
- La carte du quartier permet de cliquer sur un lieu, de chercher une adresse ou un commerce et d’ouvrir Google Street View près du personnage, dans la direction du regard.

## Commandes

| Commande | Action |
| --- | --- |
| ZQSD, WASD ou flèches | Marcher |
| Maj | Courir |
| Espace | Sauter, appuyer deux fois pour un double saut, maintenir pour planer |
| Faire glisser, molette ou pincement | Regarder autour de soi, zoomer |
| L, C, B | Capturer le curseur, recentrer la caméra, passer en vue piéton |
| M | Voyager et consulter le plan |
| P, R / F, Y, Entrée | Activer le mode photo, monter ou descendre, afficher Léa, enregistrer |
| T, V, H, G | Changer l’heure, régler le son, ouvrir les réglages, masquer les commandes |

Sur téléphone, le pouce gauche dirige le personnage. Le pouce droit fait tourner la vue ou actionne le saut. La musique démarre à la première interaction.

## Lancer et tester

Avec Node 22, dans ce répertoire, exécuter `npm ci` et `npm run dev`. Le jeu utilise WebGL 2. `npm run build` produit le site statique dans `dist/` et une version autonome `Petit-Paris.html` à ouvrir localement. Les liens externes nécessitent Internet.

```sh
npm test
npx playwright install chromium
npm run check:browser
```

Le test navigateur accepte aussi une URL après `--`. La variable `SOFTWARE=1` utilise le rendu logiciel de Chromium. Les tests de parcours simulent la marche dans les deux sens sur toutes les sections des trois axes et la chaussée de la Muette.

Le modèle de Léa est dans `art/Lea.blend`. La commande `blender -b --factory-startup --python art/lea.py` régénère les maillages, l’armature et les fichiers optimisés pour le jeu avec Blender 4.5.

## Données de Passy

Le fichier [passy.bin](public/data/passy.bin) contient du JSON compressé avec zlib. La base dérivée est mise à disposition sous [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). [Sources, licences et dates des extraits](public/data/sources.json).

- [Ville de Paris](https://opendata.paris.fr/) pour les [axes](https://opendata.paris.fr/explore/dataset/voie/information/), chaussées, trottoirs, traversées, trottoirs surélevés, stationnement, nivellement, arbres, éclairage, [adresses](https://opendata.paris.fr/explore/assets/adresse_paris/), plaques et volumes bâtis.
- [IGN, BD TOPO®](https://www.data.gouv.fr/datasets/bd-topo-r) pour les hauteurs et matériaux quand une correspondance est disponible.
- [© contributeurs OpenStreetMap](https://www.openstreetmap.org/copyright), extrait régional [Geofabrik](https://download.geofabrik.de/europe/france/ile-de-france/), pour les commerces, chemins, sens de circulation, mobilier et autres détails.

Le repère RGF93 / CC49 (EPSG 3949) utilise une origine à 1 646 800 m est et 8 184 000 m nord. Les coordonnées horizontales sont codées au centimètre, x vers l’est et z vers le sud. Une unité du jeu correspond à un mètre dans ce quartier. La grille de relief est interpolée tous les six mètres. L’emprise jouable couvre environ 1,92 × 1,39 km.

Les mesures de précision comparent les axes encodés aux axes municipaux. Les données sources ont leurs propres incertitudes. Le jeu simplifie les polygones de voirie, estime certaines hauteurs et interprète les façades, boutiques, véhicules, clôtures et toits. Les positions des boutiques sont rapprochées des façades. Un numéro peut désigner une cour intérieure. Le jeu choisit un emplacement libre à proximité pour l’arrivée. Le bouton Street View est un [lien externe](https://developers.google.com/maps/documentation/urls/get-started) vers un panorama disponible à proximité. Le jeu ne contient aucune image Google.

Pour actualiser la zone, choisir un répertoire de travail vide. Le téléchargement inclut l’extrait OSM de toute l’Île-de-France. Les fichiers existants dans le répertoire de travail sont réutilisés.

```sh
python3 -m venv /tmp/pp-env
. /tmp/pp-env/bin/activate
python -m pip install -r scripts/geo/requirements.txt
python scripts/geo/fetch.py /tmp/pp-data
python scripts/geo/osm.py /tmp/pp-data
python scripts/geo/compile.py /tmp/pp-data
python scripts/geo/verify.py /tmp/pp-data
```

## Crédits audio

« Sunshine Boulevard » de Purrple Cat, album [Happy Place](https://freelofi.com/albums/happy-place/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), extrait raccourci et compressé. Les bruitages de mouvement ont été générés avec [ElevenLabs](https://elevenlabs.io/) et montés en une piste d’échantillons. Ils sont réservés à un usage non commercial dans cette version.
