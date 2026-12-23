// Données du système solaire.
// el : éléments orbitaux [a (UA), e, i, L0, longitude du périhélie, noeud, degrés de L par siècle], époque J2000 (JPL).
// pole : ascension droite et déclinaison du pôle nord. W : [méridien d'origine, degrés par jour] (UAI).
// R : rayon moyen en km. ax : proportions des trois axes.
export const ASTRES = [
  {
    id: 'soleil', nom: 'Soleil', type: 'Étoile', R: 696000, c: '#ffb454', pole: [286.13, 63.87], W: [84.18, 14.1844], cadre: .9,
    intro: "Une étoile vieille de 4,6 milliards d'années qui rassemble à elle seule 99,8 % de la masse du système solaire.",
    fiche: [['Diamètre', '1 392 000 km'], ['Masse', '333 000 fois la Terre'], ['Gravité', '274 m/s²'], ['Rotation', '25 jours (équateur)'], ['Surface', '5 500 °C'], ['Cœur', '15 millions de °C']],
    savoir: [
      "Chaque seconde, il fusionne environ 600 millions de tonnes d'hydrogène en hélium. Quatre millions de tonnes disparaissent, converties en lumière.",
      "Sa couronne, le halo visible lors des éclipses, dépasse le million de degrés : bien plus que sa surface. On cherche encore à expliquer précisément pourquoi.",
      "Dans environ 5 milliards d'années, il gonflera en géante rouge et engloutira Mercure, Vénus et peut-être la Terre."
    ],
    missions: "Parker Solar Probe l'a frôlé à 6,1 millions de km le 24 décembre 2024, à 690 000 km/h."
  },
  {
    id: 'mercure', nk: 1.7, nom: 'Mercure', type: 'Planète rocheuse', R: 2439.7, c: '#b9ada0', roche: 1, nor: 1,
    el: [.38709927, .20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593, 149472.67411], pole: [281.01, 61.41], W: [329.5988, 6.1385108],
    intro: "La plus petite planète et la plus rapide : un monde criblé de cratères, sans air pour retenir la chaleur.",
    fiche: [['Diamètre', '4 879 km'], ['Masse', '0,055 fois la Terre'], ['Gravité', '3,7 m/s²'], ['Jour solaire', '176 jours'], ['Année', '88 jours'], ['Température', '−180 à 430 °C'], ['Lunes', 'Aucune']],
    savoir: [
      "Un jour y dure deux années : le Soleil met 176 jours terrestres à revenir au même point du ciel.",
      "Malgré la fournaise, de la glace d'eau subsiste au fond de cratères polaires que le Soleil n'éclaire jamais.",
      "Son noyau de fer occupe environ 85 % de son rayon, une proportion unique parmi les planètes."
    ],
    missions: "MESSENGER l'a cartographiée de 2011 à 2015. La mission européenne et japonaise BepiColombo est entrée en orbite autour d'elle le 21 novembre 2026."
  },
  {
    id: 'venus', nom: 'Vénus', type: 'Planète rocheuse', R: 6051.8, c: '#e6c88f', sol: 'venus-sol', solNom: 'Voir le sol au radar',
    atm: { c: [1, .84, .55], s: [1, .5, .2], H: .012, k: 1.0 }, gaz: 1,
    el: [.72333566, .00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255, 58517.81538729], pole: [272.76, 67.16], W: [160.2, -1.4813688],
    intro: "Presque jumelle de la Terre par la taille, mais étouffée sous des nuages d'acide sulfurique et un effet de serre extrême.",
    fiche: [['Diamètre', '12 104 km'], ['Masse', '0,815 fois la Terre'], ['Gravité', '8,9 m/s²'], ['Jour solaire', '117 jours'], ['Année', '225 jours'], ['Température', '465 °C'], ['Pression', '92 fois la Terre'], ['Lunes', 'Aucune']],
    savoir: [
      "C'est la planète la plus chaude, devant Mercure : son atmosphère de CO₂ piège la chaleur jour et nuit.",
      "Elle tourne à l'envers, si lentement qu'une rotation (243 jours) dure plus longtemps que son année.",
      "La pression au sol équivaut à celle qu'on subit à 900 m sous la mer. Les sondes Venera n'y ont survécu que deux heures au plus."
    ],
    missions: "Magellan a percé les nuages au radar entre 1990 et 1994. C'est cette carte que montre la vue du sol."
  },
  {
    id: 'terre', vue: [15, 100], nom: 'Terre', type: 'Planète rocheuse', R: 6371, c: '#7fb4e6', terre: 1, nor: 1,
    atm: { c: [.32, .58, 1], s: [1, .42, .16], H: .011, k: 1.2 },
    el: [1.00000261, .01671123, 0, 100.46457166, 102.93768193, 0, 35999.37244981], pole: [0, 90], W: [190.147, 360.9856235],
    intro: "Le seul endroit connu où l'eau coule en surface et où la vie existe. Les lumières des villes s'allument du côté nuit.",
    fiche: [['Diamètre', '12 742 km'], ['Masse', '5,97 × 10²⁴ kg'], ['Gravité', '9,8 m/s²'], ['Jour', '24 heures'], ['Année', '365,25 jours'], ['Température', '15 °C en moyenne'], ['Lunes', '1']],
    savoir: [
      "Les océans couvrent 71 % de sa surface, mais l'eau ne représente que 0,02 % de sa masse.",
      "Son champ magnétique dévie le vent solaire et protège l'atmosphère. Les aurores en sont la trace visible.",
      "L'orientation et la face éclairée affichées ici correspondent à la date et à l'heure en haut de l'écran."
    ],
    missions: "Photographiée entière pour la première fois en couleurs en 1967, puis par l'équipage d'Apollo 17 en 1972."
  },
  {
    id: 'mars', vue: [-5, -75], nom: 'Mars', type: 'Planète rocheuse', R: 3389.5, c: '#e08a5a', teinte: [1.16, .92, .74], roche: .5, nor: 1,
    atm: { c: [.85, .62, .45], s: [.45, .6, .9], H: .009, k: .5 },
    el: [1.52371034, .0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891, 19140.30268499], pole: [317.68, 52.89], W: [176.63, 350.89198226],
    intro: "Un désert froid couvert d'oxyde de fer, où des rivières et des lacs ont existé il y a plus de 3 milliards d'années.",
    fiche: [['Diamètre', '6 779 km'], ['Masse', '0,107 fois la Terre'], ['Gravité', '3,7 m/s²'], ['Jour', '24 h 39 min'], ['Année', '687 jours'], ['Température', '−63 °C en moyenne'], ['Lunes', '2']],
    savoir: [
      "Olympus Mons, son plus grand volcan, s'élève à environ 22 km : deux fois et demie l'Everest.",
      "Le canyon Valles Marineris court sur 4 000 km, la distance de Paris à Dakar.",
      "Ses couchers de Soleil sont bleus : la poussière fine y diffuse la lumière à l'inverse de notre air."
    ],
    missions: "Les rovers Curiosity (2012) et Perseverance (2021) ont exploré les anciens lacs des cratères Gale et Jezero."
  },
  {
    id: 'ceres', nom: 'Cérès', type: "Planète naine, ceinture d'astéroïdes", R: 469.7, c: '#a9a6a1', roche: 1, nor: 1, ep: 2460200.5,
    el: [2.7672, .0789, 10.587, 213.74, 153.67, 80.25, 7820.6], pole: [291.42, 66.76], W: [170.65, 952.1532],
    intro: "Le plus gros objet de la ceinture d'astéroïdes, entre Mars et Jupiter, dont il concentre près d'un tiers de la masse.",
    fiche: [['Diamètre', '939 km'], ['Masse', '0,00016 fois la Terre'], ['Gravité', '0,28 m/s²'], ['Jour', '9 h 04 min'], ['Année', '4,6 ans'], ['Température', '−105 °C'], ['Lunes', 'Aucune']],
    savoir: [
      "Les points brillants du cratère Occator sont des dépôts de sel laissés par une saumure remontée du sous-sol.",
      "Découverte le 1er janvier 1801, elle fut classée planète pendant un demi-siècle avant de devenir astéroïde, puis planète naine en 2006.",
      "La ceinture est presque vide : les rochers visibles ici sont très grossis et resserrés pour être perceptibles."
    ],
    missions: "Dawn s'est mise en orbite autour d'elle en 2015 et y tourne toujours, éteinte."
  },
  {
    id: 'jupiter', vue: [-15, -54], nom: 'Jupiter', type: 'Géante gazeuse', R: 69911, c: '#e2b88a', gaz: 1, ax: [1, .935, 1], det: 1, teinte: [1.08, .92, .8],
    atm: { c: [.75, .72, .7], s: [.9, .55, .35], H: .006, k: .45 },
    el: [5.202887, .04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909, 3034.74612775], pole: [268.06, 64.5], W: [284.95, 870.536],
    intro: "Plus de deux fois et demie la masse de toutes les autres planètes réunies, dans une boule d'hydrogène et d'hélium.",
    fiche: [['Diamètre', '139 820 km'], ['Masse', '318 fois la Terre'], ['Gravité', '24,8 m/s²'], ['Jour', '9 h 56 min'], ['Année', '11,9 ans'], ['Température', '−110 °C aux nuages'], ['Lunes', 'Plus de 100']],
    savoir: [
      "La Grande Tache rouge est un anticyclone plus large que la Terre, suivi depuis au moins 1831. Elle rétrécit lentement.",
      "Elle tourne si vite que sa force centrifuge l'aplatit : on le voit à l'œil nu sur cette vue.",
      "Guette les petites taches noires sur ses nuages : ce sont les ombres de ses lunes, donc des éclipses totales de Soleil."
    ],
    missions: "Juno s'est mise en orbite autour d'elle en 2016. JUICE et Europa Clipper sont en route pour étudier ses lunes glacées, avec arrivée au début des années 2030."
  },
  {
    id: 'saturne', det: .5, nom: 'Saturne', type: 'Géante gazeuse', R: 58232, c: '#e9d3a0', gaz: 1, ax: [1, .902, 1], cadre: 1.8, teinte: [1, .93, .8],
    ring: { in: 1.2363, out: 2.327, k: 1 }, atm: { c: [.85, .78, .62], s: [.9, .6, .35], H: .006, k: .4 },
    el: [9.53667594, .05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448, 1222.49362201], pole: [40.59, 83.54], W: [38.9, 810.7939024],
    intro: "La planète aux anneaux : 280 000 km de large, mais une épaisseur de quelques dizaines de mètres à peine.",
    fiche: [['Diamètre', '116 460 km'], ['Masse', '95 fois la Terre'], ['Gravité', '10,4 m/s²'], ['Jour', '10 h 33 min'], ['Année', '29,4 ans'], ['Température', '−140 °C aux nuages'], ['Lunes', 'Plus de 290']],
    savoir: [
      "Ses anneaux sont faits de glace d'eau presque pure, du grain de poussière au bloc gros comme une maison.",
      "Elle est moins dense que l'eau : sa densité moyenne n'est que de 0,69.",
      "Un courant-jet dessine un hexagone régulier autour de son pôle nord, plus large que la Terre."
    ],
    missions: "Cassini l'a étudiée treize ans avant de plonger dans son atmosphère le 15 septembre 2017."
  },
  {
    id: 'uranus', det: .08, nom: 'Uranus', type: 'Géante de glaces', R: 25362, c: '#a9d7e0', gaz: 1, ax: [1, .977, 1], cadre: 1.35, teinte: [.58, .92, 1],
    ring: { in: 1.63, out: 2.027, k: 1.6 }, atm: { c: [.6, .85, .95], s: [.6, .7, .8], H: .008, k: .5 },
    el: [19.18916464, .04725744, .77263783, 313.23810451, 170.9542763, 74.01692503, 428.48202785], pole: [257.31, -15.18], W: [203.81, -501.1600928],
    intro: "Une planète couchée sur le côté, qui roule sur son orbite avec un axe incliné de 98 degrés.",
    fiche: [['Diamètre', '50 724 km'], ['Masse', '14,5 fois la Terre'], ['Gravité', '8,9 m/s²'], ['Jour', '17 h 14 min'], ['Année', '84 ans'], ['Température', '−195 °C'], ['Lunes', '29']],
    savoir: [
      "À cause de son inclinaison, chaque pôle connaît 42 ans de jour, puis 42 ans de nuit.",
      "Le méthane de son atmosphère absorbe le rouge et lui donne cette teinte bleu-vert très pâle.",
      "Première planète trouvée au télescope, par William Herschel, le 13 mars 1781."
    ],
    missions: "Une seule visite à ce jour : le survol de Voyager 2, le 24 janvier 1986."
  },
  {
    id: 'neptune', det: .12, nom: 'Neptune', type: 'Géante de glaces', R: 24622, c: '#7db9ee', gaz: 1, ax: [1, .983, 1], teinte: [.6, .85, 1.12],
    ring: { in: 1.652, out: 2.542, k: 2.4 }, atm: { c: [.4, .65, 1], s: [.5, .6, .9], H: .008, k: .7 },
    el: [30.06992276, .00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574, 218.45945325], pole: [299.36, 43.46], W: [249.978, 541.1397757],
    intro: "La dernière des huit planètes, balayée par les vents les plus rapides du système solaire : jusqu'à 2 000 km/h.",
    fiche: [['Diamètre', '49 244 km'], ['Masse', '17,1 fois la Terre'], ['Gravité', '11,2 m/s²'], ['Jour', '16 h 07 min'], ['Année', '165 ans'], ['Température', '−200 °C'], ['Lunes', '16']],
    savoir: [
      "Elle fut découverte par le calcul : Urbain Le Verrier a prédit sa position, confirmée au télescope le 23 septembre 1846.",
      "Depuis sa découverte, elle n'a bouclé qu'un seul tour du Soleil, en 2011.",
      "Son bleu réel est plus pâle que sur les images célèbres de Voyager 2, dont le contraste avait été renforcé."
    ],
    missions: "Voyager 2 l'a survolée le 25 août 1989. Aucune sonde n'y est retournée."
  },
  {
    id: 'pluton', det: 0.45, vue: [20, 178], nom: 'Pluton', type: 'Planète naine, ceinture de Kuiper', R: 1188.3, c: '#d9c3a6', roche: .7, nor: 1,
    atm: { c: [.45, .6, .95], s: [.5, .55, .8], H: .02, k: .35 },
    el: [39.48211675, .2488273, 17.14001206, 238.92903833, 224.06891629, 110.30393684, 145.20780515], pole: [132.99, -6.16], W: [302.695, 56.3625225],
    intro: "Un petit monde de glace d'azote marqué d'un cœur clair de 1 600 km, avec des montagnes d'eau gelée.",
    fiche: [['Diamètre', '2 377 km'], ['Masse', '0,002 fois la Terre'], ['Gravité', '0,62 m/s²'], ['Jour', '6,4 jours'], ['Année', '248 ans'], ['Température', '−229 °C'], ['Lunes', '5']],
    savoir: [
      "Pluton et sa lune Charon se montrent toujours la même face : elles tournent l'une autour de l'autre comme un haltère.",
      "Son orbite est si allongée qu'elle a été plus proche du Soleil que Neptune de 1979 à 1999.",
      "La moitié sud apparaît floue ou unie : elle était dans la nuit polaire lors du seul survol."
    ],
    missions: "New Horizons l'a survolée le 14 juillet 2015, après neuf ans et demi de voyage."
  },
  {
    id: 'haumea', nk: .55, nom: 'Hauméa', type: 'Planète naine, ceinture de Kuiper', R: 780, c: '#d8d6d4', roche: .5, nor: 1, simule: 1, ax: [1.45, .655, 1.09], cadre: 1.35, ep: 2459000.5,
    ring: { in: 2.89, out: 2.98, k: .3, uni: 1 },
    el: [43.1, .195, 28.2, 579.1, 361.1, 122.1, 127.2], pole: [285.1, -10.6], W: [0, 2206.6],
    intro: "Un œuf de glace en rotation si rapide qu'il s'est étiré, entouré d'un fin anneau.",
    fiche: [['Dimensions', '2 320 × 1 700 × 1 030 km'], ['Masse', '0,0007 fois la Terre'], ['Jour', '3 h 55 min'], ['Année', '283 ans'], ['Température', '−240 °C environ'], ['Lunes', '2']],
    savoir: [
      "C'est l'un des grands objets à la rotation la plus rapide du système solaire : un tour en moins de 4 heures.",
      "Son anneau a été découvert en 2017, quand elle est passée devant une étoile lointaine.",
      "Ses deux lunes, Hiʻiaka et Namaka, seraient des éclats d'une ancienne collision."
    ],
    missions: "Aucune sonde ne l'a approchée."
  },
  {
    id: 'makemake', nk: .55, nom: 'Makémaké', type: 'Planète naine, ceinture de Kuiper', R: 715, c: '#d79a76', roche: .5, nor: 1, simule: 1, ep: 2459000.5,
    el: [45.43, .161, 29, 539.9, 374.4, 79.6, 117.6], pole: [250, 55], W: [0, 378.5],
    intro: "Un monde rougeâtre couvert de méthane gelé, deuxième objet le plus brillant de la ceinture de Kuiper après Pluton.",
    fiche: [['Diamètre', '1 430 km environ'], ['Masse', '0,0005 fois la Terre'], ['Jour', '22 h 50 min'], ['Année', '306 ans'], ['Température', '−240 °C environ'], ['Lunes', '1']],
    savoir: [
      "Sa couleur viendrait de composés organiques, les tholins, fabriqués par la lumière du Soleil sur le méthane.",
      "Découverte peu après Pâques 2005, elle porte le nom du dieu créateur de l'île de Pâques.",
      "Sa lune, repérée par Hubble en 2015, est environ 1 300 fois moins lumineuse qu'elle."
    ],
    missions: "Aucune sonde ne l'a approchée."
  },
  {
    id: 'eris', nk: .55, nom: 'Éris', type: 'Planète naine, disque épars', R: 1163, c: '#e8e6e2', roche: .5, nor: 1, simule: 1, ep: 2459000.5,
    el: [67.9, .436, 44, 392.6, 187.55, 35.95, 64.4], pole: [325, 40], W: [0, 22.8],
    intro: "La plus lointaine étape de la frise. Sa découverte en 2005 a coûté à Pluton son titre de planète.",
    fiche: [['Diamètre', '2 326 km'], ['Masse', '0,0028 fois la Terre'], ['Gravité', '0,82 m/s²'], ['Jour', '15,8 jours'], ['Année', '559 ans'], ['Température', '−231 °C environ'], ['Lunes', '1']],
    savoir: [
      "Un peu plus petite que Pluton, elle est pourtant 27 % plus massive.",
      "Elle renvoie 96 % de la lumière reçue : c'est l'une des surfaces les plus blanches connues.",
      "Son orbite très inclinée l'emmène de 38 à 98 fois la distance Terre-Soleil."
    ],
    missions: "Aucune sonde ne l'a approchée. Le Soleil n'y serait qu'une étoile très brillante."
  }
];

// a en km, P en jours, L : [longitude à l'époque ep, degrés par jour]. orb : 'ecl' ou plan de l'équateur de la planète.
export const LUNES = [
  { id: 'lune', vue: [0, 0], p: 'terre', nom: 'Lune', R: 1737.4, a: 384400, P: 27.3217, L: [218.316, 13.176396], ecl: 1, inc: 5.145, nor: 1, c: '#c9c6c0',
    intro: "Notre seul satellite naturel, et le seul autre monde où des humains ont marché.", savoir: ["Elle s'éloigne de nous de 3,8 cm par an.", "Elle est probablement née d'un choc entre la jeune Terre et un corps de la taille de Mars.", "Douze astronautes ont foulé son sol entre 1969 et 1972."] },
  { id: 'iss', p: 'terre', modele: 1, nom: 'ISS', type: 'Station spatiale, en orbite autour de la Terre', R: .0545, a: 6791, dl: 1.2, rl: .058, P: .0645, inc: 51.64, vmax: 60, c: '#d8dde4',
    intro: "Un laboratoire de la taille d'un terrain de football qui file à 28 000 km/h au-dessus de nos têtes.",
    fiche: [['Envergure', '109 m'], ['Masse', '420 tonnes environ'], ['Vitesse', '7,66 km/s'], ['Un tour de la Terre', '93 minutes'], ['Équipage habituel', '7 personnes'], ['Habitée depuis', 'le 2 novembre 2000']],
    savoir: ["Son équipage voit environ 16 levers et 16 couchers de Soleil par jour.", "Elle se voit à l'œil nu : un point très brillant qui traverse le ciel en quelques minutes, sans clignoter.", "Elle est ici très agrandie. À l'échelle de cette Terre, elle serait plus petite qu'un grain de poussière. Sa position est simulée : ce n'est pas un suivi en direct."],
    missions: "Quinze pays l'ont assemblée à partir de 1998. Les Français Thomas Pesquet (2016 et 2021) et Sophie Adenot (2026) y ont séjourné. Sa fin est prévue vers 2030, avec une chute contrôlée dans le Pacifique." },
  { id: 'phobos', bosse: 0.4, p: 'mars', nom: 'Phobos', R: 11.1, a: 9376, P: .31891, ax: [1.2, .83, 1.0], c: '#9c9189',
    intro: "Une petite lune sombre qui file autour de Mars trois fois par jour.", savoir: ["Elle descend d'environ 2 m par siècle et finira brisée en anneau, ou écrasée sur Mars, d'ici 50 millions d'années.", "Le cratère Stickney, 9 km, a failli la faire éclater."] },
  { id: 'deimos', bosse: 0.4, p: 'mars', nom: 'Déimos', R: 6.2, a: 23463, P: 1.26244, ax: [1.2, .85, .97], c: '#a89c90',
    intro: "La plus petite des deux lunes de Mars, 12 km de long, lissée par une couche de poussière.", savoir: ["Vue du sol martien, elle ressemble à une étoile brillante.", "La gravité y est si faible qu'un bon saut suffirait presque à la quitter."] },
  { id: 'io', bosse: 0.28, det: 0.3, p: 'jupiter', nom: 'Io', R: 1821.6, a: 421700, P: 1.769138, L: [106.077, 203.48895579], ep: 2443000.5, teinte: [1.1, .97, .6], c: '#e6d98c',
    intro: "Le corps le plus volcanique du système solaire, peint par le soufre.", savoir: ["Plus de 400 volcans actifs, avec des panaches montant à 400 km.", "Les marées de Jupiter déforment et réchauffent son intérieur en permanence."] },
  { id: 'europe', bosse: 0.24, det: 0.22, p: 'jupiter', nom: 'Europe', R: 1560.8, a: 671034, P: 3.551181, L: [175.732, 101.374724735], ep: 2443000.5, c: '#dccfba',
    intro: "Une banquise fissurée qui cache un océan salé, l'un des meilleurs endroits où chercher la vie.", savoir: ["Son océan contiendrait environ deux fois plus d'eau que tous ceux de la Terre.", "La sonde Europa Clipper, partie en octobre 2024, doit l'étudier à partir de 2030."] },
  { id: 'ganymede', bosse: 0.45, det: 0.5, p: 'jupiter', nom: 'Ganymède', R: 2634.1, a: 1070412, P: 7.154553, L: [120.559, 50.317609207], ep: 2443000.5, c: '#b9b1a6',
    intro: "La plus grande lune du système solaire, plus grosse que Mercure.", savoir: ["C'est la seule lune dotée de son propre champ magnétique.", "La sonde européenne JUICE doit se placer en orbite autour d'elle en 2034."] },
  { id: 'callisto', bosse: 0.5, det: 0.8, p: 'jupiter', nom: 'Callisto', R: 2410.3, a: 1882709, P: 16.689018, L: [84.445, 21.571071177], ep: 2443000.5, c: '#9d9184',
    intro: "L'une des surfaces les plus anciennes et les plus cratérisées que l'on connaisse.", savoir: ["Sa croûte n'a presque pas changé depuis 4 milliards d'années.", "Le bassin Valhalla s'étend en anneaux sur près de 3 800 km."] },
  { id: 'encelade', bosse: 0.4, det: 0.22, vue: [-60, 0], p: 'saturne', nom: 'Encelade', R: 252.1, a: 237948, P: 1.370218, c: '#f0f4f6',
    intro: "Une boule de glace éclatante qui projette son océan dans l'espace.", savoir: ["Ses geysers du pôle Sud alimentent l'anneau E de Saturne.", "Cassini y a détecté du sel, de l'hydrogène, des molécules organiques et des phosphates."] },
  { id: 'rhea', bosse: 0.26, det: 0.75, p: 'saturne', nom: 'Rhéa', R: 763.8, a: 527108, P: 4.518212, c: '#d6d3cf',
    intro: "La deuxième lune de Saturne, faite aux trois quarts de glace.", savoir: ["Elle fut découverte en 1672 par Jean-Dominique Cassini, à l'Observatoire de Paris.", "Une atmosphère infime d'oxygène et de CO₂ l'entoure."] },
  { id: 'titan', det: .1, p: 'saturne', nom: 'Titan', R: 2574.7, a: 1221870, P: 15.945, teinte: [1.12, .86, .55], c: '#e0ab5c', sol: 'titan-sol', solNom: 'Voir le sol sous la brume',
    atm: { c: [.95, .68, .35], s: [.8, .5, .4], H: .03, k: 1.0 }, gaz: 1,
    intro: "La seule lune à l'atmosphère épaisse, avec des pluies, des rivières et des mers de méthane.", savoir: ["La sonde européenne Huygens s'y est posée en 2005 : l'atterrissage le plus lointain jamais réussi.", "La NASA prépare Dragonfly, un drone nucléaire qui survolera ses dunes dans les années 2030."] },
  { id: 'japet', bosse: 0.35, det: 0.7, p: 'saturne', nom: 'Japet', R: 734.5, a: 3560820, P: 79.3215, inc: 15.5, c: '#a89a86',
    intro: "Une lune bicolore : un hémisphère noir comme le charbon, l'autre clair comme la neige.", savoir: ["Une crête de montagnes atteignant 20 km suit presque exactement son équateur.", "Sa face avant s'est couverte de poussière sombre venue d'une lune plus lointaine, Phœbé."] },
  { id: 'titania', bosse: 0.4, p: 'uranus', nom: 'Titania', R: 788.4, a: 435910, P: 8.706, c: '#c4bdb8',
    intro: "La plus grande lune d'Uranus, parcourue de failles géantes.", savoir: ["Le canyon Messina s'y étire sur près de 1 500 km.", "Seule une partie de sa surface a été photographiée, par Voyager 2 en 1986."] },
  { id: 'oberon', bosse: 0.4, p: 'uranus', nom: 'Obéron', R: 761.4, a: 583520, P: 13.463, c: '#b5aaa3',
    intro: "La plus externe des grandes lunes d'Uranus, rougeâtre et très cratérisée.", savoir: ["Le fond de ses grands cratères est couvert d'un dépôt sombre mal compris.", "Comme Titania, elle fut découverte par William Herschel en 1787."] },
  { id: 'triton', bosse: 0.28, det: 0.35, vue: [30, 0], p: 'neptune', nom: 'Triton', R: 1353.4, a: 354759, P: 5.876854, inc: 157, c: '#d9cbc6',
    intro: "Un monde capturé : la seule grande lune qui tourne dans le sens inverse de sa planète.", savoir: ["Voyager 2 y a vu des geysers d'azote montant à 8 km.", "Il s'agit probablement d'un ancien voisin de Pluton, happé par Neptune."] },
  { id: 'charon', det: 0.6, vue: [20, 0], p: 'pluton', nom: 'Charon', R: 606, a: 19591, P: 6.38723, nor: 1, c: '#b7aea8',
    intro: "La moitié du diamètre de Pluton : presque une planète double.", savoir: ["Sa calotte rouge est colorée par du méthane échappé de Pluton.", "Un canyon quatre fois plus long que le Grand Canyon lui barre l'équateur."] }
];
