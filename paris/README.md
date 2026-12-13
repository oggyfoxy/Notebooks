# Petit Paris

Jeu 3D pour navigateur, clavier, souris et écran tactile. [Jouer en ligne](https://petit-paris-beta.vercel.app/).

- Le Paris miniature réunit neuf monuments et les deux rives de la Seine. Un [jardin face aux 48 gardiens](https://petit-paris-beta.vercel.app/#gardiens) permet de voir comment ils forment la muraille en se tenant par les bras.
- Le quartier de Passy se visite à l’échelle 1:1. Les entrées directes donnent sur la [rue de l’Assomption](https://petit-paris-beta.vercel.app/#assomption), la [rue de Passy](https://petit-paris-beta.vercel.app/#passy) et l’[avenue Mozart](https://petit-paris-beta.vercel.app/#mozart).
- [Partir en cabriolet](https://petit-paris-beta.vercel.app/#voiture) depuis la rue de l’Assomption, [la rue de Passy](https://petit-paris-beta.vercel.app/#voiture-passy) ou [l’avenue Mozart](https://petit-paris-beta.vercel.app/#voiture-mozart). Le cabriolet est disponible dans les deux mondes.
- [Ligne 6 depuis Passy](https://petit-paris-beta.vercel.app/#ligne6) vers Bir-Hakeim, avec vue sur la tour Eiffel. Cinq stations de Trocadéro à La Motte-Picquet – Grenelle. Sur la [ligne 9](https://petit-paris-beta.vercel.app/#ligne9), sept stations de Michel-Ange – Auteuil à Iéna. La correspondance se fait à Trocadéro.
- La carte du quartier permet de cliquer sur un lieu, de chercher une adresse ou un commerce et d’ouvrir Google Street View près du personnage, dans la direction du regard.

## Commandes

| Commande | Action |
| --- | --- |
| ZQSD, WASD ou flèches | Marcher |
| Maj | Courir |
| Espace | Sauter, appuyer deux fois pour un double saut, maintenir pour planer |
| Faire glisser, molette ou pincement | Regarder autour de soi, zoomer |
| L, C, B | Capturer le curseur, recentrer la caméra, passer en vue piéton |
| E | Appeler la voiture sur la chaussée ou en sortir. Si elle est encore à proximité, remonter dedans |
| ZQSD, WASD ou flèches en voiture | Accélérer, tourner et freiner. Maintenir le frein pour reculer |
| Espace, Maj, B, K, R en voiture | Frein à main, accélération rapide, vue au volant, klaxon, regarder derrière |
| M | Voyager, ouvrir le plan, choisir une ligne ou une station |
| Entrée près d’une bouche de métro | Choisir le sens de départ |
| 1, 2, 3 ou B dans le métro | Vue depuis la fenêtre, à l’avant, à l’extérieur ou changement de vue |
| Entrée dans le métro | Avancer à la station suivante, puis descendre |
| F | Plein écran sur PC |
| P, R / F, Y, Entrée | Activer le mode photo, monter ou descendre, afficher Léa, enregistrer |
| T, V, H, G | Changer l’heure, régler le son, ouvrir les réglages, masquer les commandes |

La version principale est conçue pour le clavier et la souris. Sur une chaussée peu courbée, une aide au volant suit la rue quand on relâche les touches de direction. Les virages aux carrefours restent manuels. La musique démarre à la première interaction. Appuyer sur P en voiture ou dans le métro pour enregistrer une photo.

## Lancer et tester

Avec Node 22, dans ce répertoire, exécuter `npm ci` et `npm run dev`. Le jeu utilise WebGL 2. `npm run build` produit le site statique dans `dist/` et une version autonome `Petit-Paris.html` à ouvrir localement. Les liens externes nécessitent Internet.

```sh
npm test
npx playwright install chromium
npm run check:browser
```

Le test navigateur accepte aussi une URL après `--`. La variable `SOFTWARE=1` utilise le rendu logiciel de Chromium. Les tests de parcours simulent la marche dans les deux sens sur toutes les sections des trois axes et la chaussée de la Muette. Un essai en voiture parcourt aussi les 1,31 km reliant le départ de l’Assomption à l’autre bout de la rue de Passy. Les essais PC couvrent la conduite, la marche arrière, les changements de vue, les stations, la correspondance et le retour au Paris miniature.

Le modèle de Léa est dans `art/Lea.blend`. La commande `blender -b --factory-startup --python art/lea.py` régénère les maillages, l’armature et les fichiers optimisés pour le jeu avec Blender 4.5.

## Données de Passy

Le fichier [passy.bin](public/data/passy.bin) contient du JSON compressé avec zlib. La base dérivée est mise à disposition sous [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). [Sources, licences et dates des extraits](public/data/sources.json).

- [Ville de Paris](https://opendata.paris.fr/) pour les [axes](https://opendata.paris.fr/explore/dataset/voie/information/), chaussées, trottoirs, traversées, trottoirs surélevés, stationnement, nivellement, arbres, éclairage, [adresses](https://opendata.paris.fr/explore/assets/adresse_paris/), plaques et volumes bâtis.
- [IGN, BD TOPO®](https://www.data.gouv.fr/datasets/bd-topo-r) pour les hauteurs et matériaux quand une correspondance est disponible.
- [© contributeurs OpenStreetMap](https://www.openstreetmap.org/copyright), extrait régional [Geofabrik](https://download.geofabrik.de/europe/france/ile-de-france/), pour les voies de métro, les stations, les commerces, chemins, sens de circulation, bassins et mobilier.

Le repère RGF93 / CC49 (EPSG 3949) utilise une origine à 1 646 800 m est et 8 184 000 m nord. Les coordonnées horizontales sont codées au centimètre, x vers l’est et z vers le sud. Une unité du jeu correspond à un mètre dans ce quartier. La grille de relief est interpolée tous les six mètres. L’emprise jouable couvre environ 2,79 × 1,96 km. L’extrait actuel compte 17 942 volumes bâtis, 8 803 hauteurs appariées avec la BD TOPO, 109 201 observations de nivellement retenues, 15 147 arbres et 8 279 adresses officielles.

La carte contient des portions des lignes de métro [6](https://www.ratp.fr/plans-lignes/metro/6) et [9](https://www.ratp.fr/plans-lignes/metro/9). Les axes ferroviaires horizontaux sont dérivés des voies OSM. Les profondeurs, les quais, les rames, les temps de parcours raccourcis et les animations sont des interprétations pour le jeu. Le [métro aérien](https://www.ratp.fr/decouvrir/patrimoine/le-metro-aerien) a servi de référence au viaduc.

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

« Sunshine Boulevard » de Purrple Cat, album [Happy Place](https://freelofi.com/albums/happy-place/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), extrait raccourci et compressé. Les bruitages de mouvement ont été générés avec [ElevenLabs](https://elevenlabs.io/) et montés en une piste d’échantillons. Ils sont réservés à un usage non commercial dans cette version. Les sons du métro et du cabriolet sont synthétisés dans le navigateur avec Web Audio.
