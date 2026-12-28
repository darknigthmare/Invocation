// Short, nonverbal vocalisations. Identity comes from the saved genome alone.
// Pitch, two vocal-tract resonances (Hz), breath fraction, flutter (Hz),
// articulation depth and duration. No pitches or samples from recordings.
const throats = {
  biped: ['Glapissement', 254, 925, 2220, 0.4, 16, 0.41, 0.61],
  quadruped: ['Grondement', 82, 322, 1085, 0.58, 31, 0.72, 0.89],
  flying: ['Pépiement', 723, 1810, 3680, 0.15, 8, 0.83, 0.58],
  floating: ['Soupir', 192, 498, 1560, 0.91, 4, 0.15, 1.03],
  serpentine: ['Sifflement', 352, 1850, 4260, 0.98, 22, 0.13, 0.82],
  arachnid: ['Crissement', 473, 1510, 3380, 0.74, 34, 0.98, 0.63],
  amorphous: ['Gargouillis', 125, 342, 949, 0.44, 9, 0.91, 0.83],
  articulated_object: ['Cliquetis', 308, 1237, 3350, 0.89, 14, 1, 0.74],
}

// The first portrait for each silhouette has a dedicated throat. Keep the
// rig guard so that an echo from an older catalogue retains a valid register.
const organs = {
  'ABY-101': ['amorphous', 'Tressaillement de leurre', 178, 514, 1706, 0.661, 8, 0.793, 0.931],
  'ABY-102': ['amorphous', 'Décrochage de ventouses', 272, 1203, 2436, 0.463, 27, 0.942, 0.892],
  'ABY-103': ['amorphous', 'Sifflement de fumerolle', 425, 1608, 3721, 0.984, 12, 0.314, 1.121],
  'ABY-104': ['amorphous', 'Contraction de cloches', 328, 944, 2170, 0.601, 21, 0.967, 0.886],
  'ABY-105': ['amorphous', 'Écrasement de cuirasse', 71, 287, 941, 0.28, 32, 0.747, 1.29],
  'ABY-106': ['amorphous', 'Battement des lanternes', 483, 1103, 2981, 0.744, 7, 0.682, 0.847],
  'ABY-107': ['amorphous', 'Crissement annelé', 297, 1580, 3638, 0.932, 58, 0.746, 0.797],
  'ABY-108': ['amorphous', 'Soupir de la spirale', 201, 477, 982, 0.478, 6, 0.371, 1.151],
  'ABY-109': ['amorphous', 'Déglutition de la fosse', 106, 274, 1041, 0.741, 8, 0.928, 1.021],
  'ABY-110': ['amorphous', 'Fracture des plaques hadales', 129, 594, 1613, 0.93, 34, 0.729, 0.953],
  'FON-1': ['amorphous', 'Fourmillement de la colonie', 302, 997, 2549, 0.91, 47, 0.627, 1.121],
  'FON-2': ['amorphous', 'Souffle des lamelles', 168, 622, 1398, 0.68, 9, 0.311, 0.921],
  'VEG-1': ['amorphous', 'Craquement du vieux saule', 91, 372, 1362, 0.336, 34, 0.871, 1.164],
  'VEG-2': ['amorphous', 'Claquement de mâchoire végétale', 256, 714, 2627, 0.797, 8, 0.943, 0.701],
  'FON-101': ['amorphous', 'Rappel du semeur', 361, 1286, 2710, 0.521, 12, 0.791, 0.88],
  'FON-102': ['amorphous', 'Ruissellement bleu', 492, 1874, 3752, 0.87, 39, 0.659, 0.912],
  'FON-103': ['amorphous', 'Grincement de croûte', 117, 443, 971, 0.381, 42, 0.851, 1.107],
  'FON-104': ['amorphous', 'Frôlement de mousse', 223, 767, 2561, 0.928, 24, 0.623, 0.793],
  'FON-105': ['amorphous', 'Chuintement du sous-bois', 379, 1513, 3547, 0.927, 27, 0.487, 1.13],
  'FON-106': ['amorphous', 'Bruit de spores en suspension', 417, 1437, 2859, 0.889, 57, 0.863, 0.91],
  'VEG-101': ['amorphous', 'Frottement d’épines', 244, 1178, 2785, 0.918, 43, 0.712, 0.821],
  'VEG-103': ['amorphous', 'Clapotement de mangrove', 153, 534, 1512, 0.394, 9, 0.981, 0.875],
  'VEG-104': ['amorphous', 'Frisson de vrilles', 309, 1108, 1764, 0.707, 17, 0.468, 0.867],
  'VEG-105': ['amorphous', 'Fracture du bois', 73, 361, 1149, 0.61, 36, 0.957, 1.13],
  'VEG-106': ['amorphous', 'Exsudation de résine', 428, 1454, 2667, 0.51, 12, 0.436, 0.928],
  'BIO-1': ['articulated_object', 'Battement de membrane', 98, 356, 1122, 0.36, 9, 0.971, 1.12],
  'BIO-2': ['articulated_object', 'Chaînettes du captif', 527, 1765, 4381, 0.951, 34, 0.834, 0.873],
  'BIO-3': ['articulated_object', 'Raclement de plaques', 134, 521, 959, 0.824, 42, 0.61, 0.981],
  'BIO-101': ['articulated_object', 'Déclic de l’échappement', 353, 1335, 3047, 0.724, 7, 0.93, 0.933],
  'BIO-102': ['articulated_object', 'Fuite de vapeur', 471, 1863, 4123, 0.996, 13, 0.4, 0.941],
  'BIO-103': ['articulated_object', 'Décharge de vérin', 123, 476, 1241, 0.93, 21, 0.734, 0.71],
  'BIO-104': ['articulated_object', 'Choc de pignons', 89, 335, 1157, 0.649, 43, 0.921, 1.14],
  'BIO-105': ['articulated_object', 'Frémissement des fibres', 643, 2134, 4418, 0.55, 56, 0.768, 0.844],
  'BIO-106': ['articulated_object', 'Tressaillement de faïence', 411, 1152, 2231, 0.33, 19, 0.536, 0.721],
  'ART-102': ['articulated_object', 'Froissement de vélin', 396, 2047, 4197, 0.982, 31, 0.771, 0.684],
  'ART-103': ['articulated_object', 'Frottement de heaume', 131, 688, 2346, 0.724, 22, 0.756, 1.072],
  'ART-104': ['articulated_object', 'Détente du ressort', 486, 1298, 2831, 0.431, 39, 0.915, 0.731],
  'ART-105': ['articulated_object', 'Crépitement de mèche', 236, 1787, 4285, 0.961, 54, 0.893, 0.743],
  'ART-106': ['articulated_object', 'Résonance du vitrail', 603, 1647, 4113, 0.257, 8, 0.632, 1.254],
  'ART-107': ['articulated_object', 'Sursaut de poupée', 479, 1253, 3224, 0.51, 23, 0.881, 0.611],
  'ART-108': ['articulated_object', 'Accroc de bande', 206, 733, 2381, 0.899, 18, 0.72, 0.926],
  'ART-109': ['articulated_object', 'Tension du métier', 151, 553, 1397, 0.914, 18, 0.597, 0.985],
  'ART-110': ['articulated_object', 'Halètement de soufflet', 212, 651, 1183, 0.811, 9, 0.682, 1.17],
  'INS-101': ['arachnid', 'Choc de deux lames', 422, 2216, 4227, 0.857, 29, 0.884, 0.681],
  'INS-102': ['arachnid', 'Cliquetis de scarabée', 288, 1324, 3132, 0.68, 22, 0.756, 0.81],
  'INS-104': ['arachnid', 'Craquement de plastron', 76, 413, 1161, 0.856, 18, 0.693, 0.991],
  'INS-106': ['arachnid', 'Frottement de mandibules', 537, 1853, 3749, 0.951, 34, 0.743, 0.734],
  'INS-108': ['arachnid', 'Brindille rompue', 312, 1745, 3924, 0.967, 13, 0.951, 0.604],
  'INS-109': ['arachnid', 'Cymbalisation de crypte', 656, 2327, 4156, 0.489, 51, 0.967, 1.083],
  'INS-110': ['arachnid', 'Frôlement des élytres', 316, 631, 2151, 0.812, 9, 0.586, 1.163],
  'ARA-102': ['arachnid', 'Stridulation de basalte', 191, 1084, 2391, 0.826, 37, 0.893, 0.912],
  'ARA-103': ['arachnid', 'Tic de balancier', 431, 1765, 3958, 0.478, 4, 0.981, 0.751],
  'ARA-104': ['arachnid', 'Tambour de guet', 102, 361, 986, 0.317, 18, 0.901, 1.041],
  'ARA-105': ['arachnid', 'Tintement du fuseau', 729, 2136, 4355, 0.257, 17, 0.768, 0.667],
  'ARA-106': ['arachnid', 'Souffle de mygale', 192, 756, 2012, 0.939, 7, 0.263, 1.112],
  'ARA-107': ['arachnid', 'Vibration de fil tendu', 382, 1195, 2921, 0.226, 16, 0.531, 1.091],
  'ARA-108': ['arachnid', 'Grincement de sable', 271, 1443, 3612, 0.924, 43, 0.946, 0.65],
  'ARA-109': ['arachnid', 'Battement du rostre', 172, 843, 2365, 0.71, 25, 0.858, 0.878],
  'ARA-110': ['arachnid', 'Entrechoc des pinces', 204, 657, 1841, 0.811, 9, 0.984, 0.587],
  'MIN-103': ['arachnid', 'Carillon de fluorite', 617, 1543, 3909, 0.226, 26, 0.496, 1.08],
  'DLC05-A1': ['flying', 'Froissement de suie', 126, 560, 1417, 0.889, 8, 0.582, 1.128],
  'DLC05-A6': ['flying', 'Souffle de braise', 98, 617, 1976, 0.754, 23, 0.643, 0.975],
  'DLC07-A5': ['flying', 'Plainte de nacre', 373, 1178, 2917, 0.536, 7, 0.297, 1.104],
  'DLC07-A6': ['flying', 'Rugissement du firmament', 151, 642, 1543, 0.68, 27, 0.695, 1.117],
  'INS-103': ['flying', 'Bourdonnement de cendre', 218, 789, 2803, 0.377, 63, 0.734, 0.82],
  'INS-107': ['flying', 'Vibration du fanal', 613, 1562, 3124, 0.234, 11, 0.449, 0.62],
  'ONI-102': ['flying', 'Chuchotis de phalène', 422, 1458, 3679, 0.897, 8, 0.661, 0.94],
  'DLC02-A6': ['serpentine', 'Murmure de serpents', 183, 849, 2577, 0.908, 38, 0.416, 1.176],
  'DLC07-A1': ['serpentine', 'Crécelle du désert', 381, 1759, 3301, 0.964, 53, 0.914, 0.934],
  'AQU-101': ['serpentine', 'Appel des eaux noires', 421, 971, 2349, 0.415, 5, 0.284, 1.284],
  'AQU-102': ['serpentine', 'Craquement de polypes', 89, 658, 1098, 0.763, 33, 0.831, 0.695],
  'AQU-103': ['serpentine', 'Coassement des tourbières', 117, 521, 1412, 0.416, 15, 0.784, 0.814],
  'AQU-104': ['serpentine', 'Pulsation sous la cloche', 266, 347, 844, 0.848, 4, 0.919, 1.213],
  'AQU-106': ['serpentine', 'Écume des lagunes', 534, 1208, 2941, 0.715, 11, 0.316, 1.153],
  'AQU-107': ['serpentine', 'Crépitement de décharge', 587, 1517, 4086, 0.893, 52, 0.935, 0.581],
  'AQU-108': ['serpentine', 'Pincement de reliquaire', 329, 832, 3439, 0.951, 34, 0.986, 0.641],
  'AQU-109': ['serpentine', 'Trille de salamandre', 486, 1874, 3872, 0.444, 20, 0.721, 0.759],
  'AQU-110': ['serpentine', 'Souffle de conque', 251, 479, 1253, 0.491, 6, 0.533, 1.131],
  'REP-103': ['serpentine', 'Sifflement sidéral', 661, 1862, 3415, 0.71, 10, 0.42, 1.05],
  'REP-109': ['serpentine', 'Grondement de trois gosiers', 88, 336, 1428, 0.736, 18, 0.785, 1.118],
  'ELE-109': ['serpentine', 'Claquement de plasma', 547, 2174, 4217, 0.884, 49, 0.725, 0.627],
  'MIN-107': ['serpentine', 'Frottement de mica', 397, 1021, 3412, 0.813, 31, 0.777, 0.844],
  'DLC05-B5': ['serpentine', 'Bouillonnement de lave', 104, 405, 1149, 0.924, 25, 0.627, 1.016],
  'REP-101': ['quadruped', 'Sifflement de jade', 532, 1507, 3885, 0.884, 15, 0.31, 1.083],
  'REP-102': ['quadruped', 'Râle de fournaise', 89, 445, 1248, 0.815, 22, 0.58, 0.896],
  'REP-104': ['quadruped', 'Claquement d’obsidienne', 63, 307, 1152, 0.39, 19, 0.912, 0.681],
  'REP-105': ['quadruped', 'Hoquet des ombres', 467, 1758, 3019, 0.26, 6, 0.942, 0.523],
  'REP-106': ['quadruped', 'Résonance de carapace', 137, 312, 784, 0.473, 4, 0.486, 1.239],
  'REP-107': ['quadruped', 'Écho de deux mondes', 267, 891, 2264, 0.61, 9, 0.731, 0.954],
  'REP-108': ['quadruped', 'Frémissement du fanon', 174, 643, 1456, 0.91, 38, 0.591, 0.788],
  'MUT-1': ['amorphous', 'Clapotis d’emprunt', 254, 811, 1967, 0.42, 7, 0.834, 1.08],
  'MUT-2': ['amorphous', 'Succion de ventouse', 166, 617, 936, 0.381, 19, 0.961, 0.84],
  'MUT-3': ['amorphous', 'Chœur du récif', 317, 961, 2146, 0.72, 32, 0.756, 1.071],
  'MUT-4': ['amorphous', 'Vague intérieure', 98, 398, 813, 0.617, 3, 0.342, 0.98],
  'MUT-101': ['amorphous', 'Roulement de galets', 63, 511, 910, 0.723, 28, 0.791, 1.075],
  'MUT-102': ['amorphous', 'Cliquetis de valves', 356, 1257, 2644, 0.552, 24, 0.978, 0.763],
  'MUT-103': ['amorphous', 'Résonance de verrière', 562, 1719, 3294, 0.269, 6, 0.561, 1.13],
  'MUT-104': ['amorphous', 'Bourdonnement de la ruche', 184, 758, 1586, 0.766, 47, 0.908, 0.967],
  'MUT-105': ['amorphous', 'Soupir du miroir', 271, 815, 2165, 0.829, 8, 0.219, 1.189],
  'MUT-106': ['amorphous', 'Frottement de facettes', 661, 1982, 4034, 0.694, 37, 0.773, 0.601],
  'MUT-107': ['amorphous', 'Froufrou de soie', 217, 869, 2251, 0.951, 9, 0.571, 0.816],
  'MUT-108': ['amorphous', 'Frisson de filaments', 487, 1137, 3524, 0.712, 18, 0.198, 0.851],
  'MUT-109': ['amorphous', 'Grincement de velours', 117, 728, 1793, 0.568, 16, 0.638, 1.078],
  'MUT-110': ['amorphous', 'Chapelet de bulles', 342, 735, 1405, 0.198, 12, 0.917, 1.069],
  'MUT-111': ['amorphous', 'Murmure de ressac', 140, 493, 1641, 0.914, 5, 0.209, 1.281],
  'MUT-112': ['amorphous', 'Picotement de treillis', 296, 927, 2303, 0.259, 22, 0.897, 0.74],
  'DLC03-A1': ['amorphous', 'Claquement de cisaille', 121, 639, 1523, 0.781, 42, 0.967, 0.642],
  'DLC03-A2': ['amorphous', 'Froissement de la mue', 372, 1535, 3071, 0.898, 21, 0.773, 0.928],
  'DLC03-A3': ['amorphous', 'Battement des jumeaux', 97, 373, 1242, 0.216, 5, 0.917, 1.151],
  'DLC03-A4': ['amorphous', 'Crépitement de corail', 465, 1604, 2937, 0.541, 34, 0.871, 0.695],
  'DLC03-A5': ['amorphous', 'Bruit sec des élytres', 571, 1816, 3817, 0.767, 41, 0.847, 0.677],
  'DLC03-A6': ['amorphous', 'Éclatement de bouton', 310, 805, 2253, 0.344, 14, 0.892, 0.643],
  'DLC03-B1': ['amorphous', 'Remous alternés', 201, 817, 1465, 0.664, 8, 0.974, 1.096],
  'DLC03-B2': ['amorphous', 'Friction de bouclier', 81, 440, 1211, 0.77, 27, 0.786, 1.034],
  'DLC03-B3': ['amorphous', 'Trille de ramure', 617, 1987, 4112, 0.42, 17, 0.641, 0.81],
  'DLC03-B4': ['amorphous', 'Choc d’articulations', 107, 687, 1781, 0.571, 38, 0.875, 0.738],
  'DLC03-B5': ['amorphous', 'Chant nacré', 289, 947, 2285, 0.287, 9, 0.42, 1.164],
  'DLC03-B6': ['amorphous', 'Écoute des profondeurs', 158, 632, 1379, 0.8, 4, 0.206, 1.121],
  'CYB-1': ['articulated_object', 'Psalmodie de bobine', 167, 642, 2131, 0.24, 7, 0.82, 0.942],
  'CYB-2': ['articulated_object', 'Murmure de faisceau', 476, 1436, 3862, 0.67, 11, 0.46, 0.974],
  'CYB-3': ['quadruped', 'Aboiement de fonte', 93, 415, 1211, 0.32, 35, 0.719, 0.671],
  'DLC09-A1': ['articulated_object', 'Crépitement de relais', 402, 1176, 3467, 0.51, 33, 0.943, 0.469],
  'DLC09-A2': ['articulated_object', 'Bourdonnement d’essaim', 372, 993, 3688, 0.73, 47, 0.582, 0.819],
  'DLC09-A3': ['articulated_object', 'Sanglot de cristal', 289, 764, 1821, 0.345, 9, 0.351, 0.781],
  'DLC09-A4': ['articulated_object', 'Râle de fournaise', 67, 341, 989, 0.63, 19, 0.731, 1.056],
  'DLC09-A5': ['articulated_object', 'Sifflet prismatique', 681, 1863, 3992, 0.21, 14, 0.82, 0.611],
  'DLC09-A6': ['articulated_object', 'Chant des fonds de cuivre', 109, 317, 1472, 0.61, 6, 0.37, 1.21],
  'DLC09-B1': ['articulated_object', 'Feu de lentille', 193, 592, 1844, 0.69, 23, 0.91, 0.762],
  'DLC09-B2': ['arachnid', 'Scintillement de toile', 588, 1710, 3156, 0.41, 37, 0.742, 0.574],
  'DLC09-B3': ['articulated_object', 'Sommeilleuse de cuivre', 128, 492, 1124, 0.284, 24, 0.873, 0.539],
  'DLC09-B4': ['articulated_object', 'Cri en éclats', 531, 1425, 3668, 0.31, 28, 0.97, 0.841],
  'DLC09-B5': ['articulated_object', 'Frémissement de fibre', 276, 943, 2376, 0.58, 13, 0.74, 0.975],
  'DLC09-B6': ['articulated_object', 'Ronflement des archives', 142, 671, 1390, 0.854, 9, 0.425, 1.081],
  'CAM-1': ['biped', 'Brame des lisières', 179, 599, 1108, 0.42, 12, 0.63, 0.88],
  'CAM-2': ['biped', 'Trille de branchies', 325, 892, 2907, 0.34, 18, 0.84, 0.72],
  'DLC11-A1': ['biped', 'Écho de tesseract', 216, 849, 2557, 0.16, 7, 0.87, 1.05],
  'DLC11-A2': ['biped', 'Stridulation de soute', 632, 1924, 3549, 0.81, 32, 0.96, 0.53],
  'DLC11-A3': ['biped', 'Souffle de scorie', 113, 419, 1009, 0.74, 24, 0.47, 0.86],
  'DLC11-A4': ['biped', 'Chuchotement de ligne', 389, 1248, 3702, 0.93, 21, 0.58, 0.96],
  'DLC11-A5': ['biped', 'Fracture souterraine', 69, 247, 854, 0.55, 13, 0.83, 1.06],
  'DLC11-A6': ['biped', 'Battement de balancier', 141, 523, 1814, 0.36, 9, 0.96, 0.67],
  'DLC11-B1': ['biped', 'Appel de brume', 176, 536, 1632, 0.48, 6, 0.47, 1.16],
  'DLC11-B2': ['biped', 'Sifflement de soupape', 459, 1554, 3585, 0.97, 19, 0.52, 0.76],
  'DLC11-B3': ['biped', 'Crissement de givre', 397, 1209, 4136, 0.25, 28, 0.77, 0.71],
  'DLC11-B4': ['biped', 'Roucoulement de bourgeon', 303, 897, 1835, 0.38, 16, 0.68, 0.67],
  'DLC11-B5': ['biped', 'Murmure de parchemin', 212, 681, 1729, 0.86, 23, 0.44, 0.74],
  'DLC11-B6': ['biped', 'Rire de grelot', 467, 1398, 3351, 0.22, 11, 0.95, 0.73],
  'JOK-1': ['articulated_object', 'Cancanement de forge', 201, 880, 1560, 0.38, 26, 0.76, 0.53],
  'JOK-2': ['articulated_object', 'Sursaut de ressort', 432, 1104, 3738, 0.71, 12, 0.98, 0.44],
  'JOK-3': ['articulated_object', 'Raclement de gorge', 126, 429, 1226, 0.51, 33, 0.52, 0.76],
  'DLC10-A1': ['articulated_object', 'Grésillement de four', 352, 1315, 4039, 0.93, 25, 0.45, 0.69],
  'DLC10-A2': ['articulated_object', 'Grincement de dossier', 523, 905, 2227, 0.39, 29, 0.92, 0.66],
  'DLC10-A3': ['articulated_object', 'Bouillonnement corsé', 233, 502, 1663, 0.67, 18, 0.73, 0.71],
  'DLC10-A4': ['articulated_object', 'Gloussement sidéral', 366, 1613, 3214, 0.33, 9, 0.88, 0.84],
  'DLC10-A5': ['articulated_object', 'Ronflement de turbine', 97, 376, 773, 0.86, 37, 0.62, 1.05],
  'DLC10-A6': ['articulated_object', 'Entrechoquement d’os', 267, 823, 2881, 0.73, 16, 0.99, 0.47],
  'DLC10-B1': ['articulated_object', 'Crissement de bobine', 548, 1304, 3822, 0.77, 27, 0.91, 0.56],
  'DLC10-B2': ['articulated_object', 'Sifflement de vapeur', 680, 2031, 4329, 0.4, 8, 0.29, 0.88],
  'DLC10-B3': ['articulated_object', 'Soupir de laine', 151, 751, 2172, 0.95, 7, 0.25, 0.83],
  'DLC10-B4': ['articulated_object', 'Décollage de feuillets', 395, 1582, 3408, 0.89, 19, 0.78, 0.36],
  'DLC10-B5': ['articulated_object', 'Couac de greffe', 277, 1076, 2228, 0.25, 17, 0.62, 0.48],
  'DLC10-B6': ['articulated_object', 'Gémissement de verrou', 318, 583, 1778, 0.66, 5, 0.3, 0.92],
  'CHI-1': ['quadruped', 'Jappement en cascade', 221, 836, 2421, 0.34, 24, 0.72, 0.66],
  'CHI-2': ['flying', 'Éternuement de braise', 439, 1388, 3640, 0.58, 12, 0.87, 0.47],
  'CHI-3': ['biped', 'Écho céleste', 505, 1158, 2822, 0.43, 4, 0.66, 0.84],
  'DLC08-A1': ['biped', 'Hoquet spectral', 389, 886, 2374, 0.67, 8, 0.84, 0.64],
  'DLC08-A2': ['serpentine', 'Chuintement de rosée', 627, 1861, 3710, 0.89, 15, 0.45, 0.72],
  'DLC08-A3': ['biped', 'Grincement de pierre', 162, 577, 1508, 0.58, 26, 0.95, 0.74],
  'DLC08-A4': ['biped', 'Babil de mousse', 324, 1221, 2810, 0.12, 11, 0.84, 0.6],
  'DLC08-A5': ['biped', 'Déclic de serrure', 255, 1878, 4012, 0.81, 19, 1, 0.32],
  'DLC08-A6': ['biped', 'Sifflet sous cape', 488, 977, 2143, 0.57, 8, 0.56, 0.77],
  'DLC08-B1': ['biped', 'Bourdonnement de jade', 238, 1104, 3329, 0.36, 34, 0.96, 0.56],
  'DLC08-B2': ['biped', 'Grondement d’orage', 176, 498, 1724, 0.63, 23, 0.71, 0.88],
  'DLC08-B3': ['quadruped', 'Gazouillis de cristal', 308, 1622, 3495, 0.31, 6, 0.51, 0.7],
  'DLC08-B4': ['biped', 'Trille de spores', 569, 1510, 3016, 0.15, 17, 0.64, 0.67],
  'DLC08-B5': ['flying', 'Frisson de papier', 642, 2085, 4191, 0.73, 29, 0.78, 0.49],
  'DLC08-B6': ['biped', 'Cliquetis de cuivre', 342, 1473, 3582, 0.69, 23, 0.95, 0.6],
  'INF-3': ['biped', 'Glapissement de braise', 277, 837, 2360, 0.36, 20, 0.36, 0.63],
  'INF-4': ['quadruped', 'Grondement triple', 78, 308, 924, 0.39, 28, 0.79, 0.96],
  'SPE-1': ['floating', 'Souffle de verre', 167, 446, 2027, 0.94, 5, 0.24, 1.02],
  'INS-105': ['flying', 'Froissement de soie', 634, 1984, 4157, 0.81, 33, 0.52, 0.65],
  'AQU-105': ['serpentine', 'Sifflement des marées', 224, 1179, 3262, 0.93, 6, 0.29, 0.97],
  'REP-110': ['flying', 'Feulement astral', 147, 633, 1391, 0.51, 21, 0.55, 0.92],
  'ARA-101': ['arachnid', 'Frémissement des fils', 511, 1910, 4530, 0.93, 43, 1, 0.77],
  'ART-101': ['articulated_object', 'Claquement de porcelaine', 431, 1765, 3957, 0.69, 9, 1, 0.69],
  'VEG-102': ['amorphous', 'Murmure de pollen', 153, 739, 2325, 0.67, 6, 0.53, 0.98],
}
function throat({ rig, family }) {
  const special = Object.hasOwn(organs, family) ? organs[family] : null
  return special?.[0] === rig ? special.slice(1) : throats[rig]
}

// Start, apex and end pitch relative to the individual. Last three values
// control the count of exhalations, duration and vocal effort.
const responses = {
  apparition: ['ample', 0.77, 1.34, 0.68, 1, 1.08, 1],
  greet: ['montant', 0.86, 1.12, 1.33, 1, 0.81, 0.73],
  feed: ['satisfait', 1.05, 0.95, 0.57, 2, 0.91, 0.77],
  play: ['enjoué', 0.85, 1.56, 1.17, 3, 0.98, 0.86],
  care: ['apaisé', 1.18, 1.03, 0.69, 1, 1, 0.65],
  rest: ['assoupi', 0.89, 0.72, 0.51, 1, 1.14, 0.52],
  transfer: ['bref', 0.78, 1.19, 0.82, 1, 0.57, 0.68],
  alert: ['d’alerte', 1.12, 1.66, 0.79, 2, 0.83, 1],
  hatch: ['naissant', 1.31, 1.51, 0.94, 2, 0.68, 0.83],
}

export function residentCaption(entity, reaction = 'greet') {
  const rig = entity?.genome?.rig
  if (!Object.hasOwn(throats, rig) || !Object.hasOwn(responses, reaction)) return ''
  return throat(entity.genome)[0] + ' ' + responses[reaction][0]
}

const unit = (value, fallback) => (Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : fallback)
const tau = 2 * Math.PI
const rate = 24000

// Two periods include a quiet subharmonic. Interpolate through the table
// so the audio loop does not need several trigonometric calls per sample.
const glottis = Float32Array.from({ length: 4096 }, (_, i) => {
  const t = (tau * i) / 2048
  return Math.sin(t + Math.sin(t) * 0.86) + 0.37 * Math.sin(t * 0.5)
})

// Damped formant. Recompute the centre frequency every 2 ms as the mouth opens.
function formant(width) {
  const r = Math.exp((-Math.PI * width) / rate)
  let a,
    gain,
    y = 0,
    last = 0
  return {
    tune(hz) {
      const w = (tau * hz) / rate
      a = 2 * r * Math.cos(w)
      gain = (1 - r) * Math.sin(w)
    },
    tick(x) {
      const next = a * y - r * r * last + gain * x
      last = y
      y = next
      return y
    },
  }
}

function synthesize(ctx, genome, reaction, stress, energy, trust) {
  const [, pitch, low, high, air, flutter, depth, length] = throat(genome)
  const [, start, apex, end, count, duration, effort] = responses[reaction]
  let seed = 2171
  for (const c of genome.family + '/' + genome.seed) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619)
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const register = pitch * (0.82 + 0.36 * random()) * (1 + 0.23 * stress)
  const size = 0.89 + 0.23 * random()
  const speed = flutter * (0.9 + 0.23 * random())
  const tremor = 0.012 + (1 - unit(genome.stability, 0.8)) * 0.061 + stress * 0.058
  const seconds = duration * length * (0.92 + 0.16 * random()) * (1.09 - 0.16 * energy)
  const buffer = ctx.createBuffer(1, Math.ceil(seconds * rate), rate)
  const samples = buffer.getChannelData(0)
  const mechanical = genome.rig === 'articulated_object'
  const first = formant(mechanical ? 55 : 165),
    second = formant(mechanical ? 76 : 350)
  const growl = genome.rig === 'quadruped'
  const fluttering = genome.rig === 'flying'
  // The two flanking muzzles enter later. Varying their speed prevents
  // a fixed comb filter, while their envelopes still follow the same call.
  const triple = genome.family === 'INF-4' && growl
  const sideA = formant(138),
    sideB = formant(196)
  let phase = 0,
    peak = 0,
    power = 0,
    envelope = 0,
    rasp = 0
  // Slow values are shared by at most 48 samples. Interpolate amplitude
  // between control points, keeping both ends of the buffer exactly silent.
  for (let i = 1; i < samples.length; i += 48) {
    const stop = Math.min(i + 48, samples.length)
    const t = (stop - 1) / rate
    const u = ((stop - 1) / (samples.length - 1)) * count
    const x = u - Math.floor(u)
    const mouth = Math.sin(Math.PI * x)
    // Breath at both ends, a pitched core and a rough, less regular throat
    // under strain. The first pulse of an exhalation is the strongest.
    rasp += (random() - 0.5 - rasp) * 0.37
    const flutterWave = Math.sin(tau * speed * t + 0.71 * Math.sin(22 * t))
    const voiced = mouth * (1 - air)
    const breath = 1 - voiced * 0.91
    const shake = rasp * ((growl ? 0.77 : 0.16) + 0.25 * stress)
    const lift = fluttering ? 0.28 * Math.sin(13 * x) : 0
    first.tune(low * size * (mechanical ? 1 : 0.77 + mouth * 0.35))
    second.tune(high * size * (mechanical ? 1 : 1.04 - mouth * 0.17))
    if (triple) {
      sideA.tune(409 * size * (0.84 + 0.167 * Math.sin(t * 21)))
      sideB.tune(538 * size * (0.91 + 0.117 * Math.cos(t * 23)))
    }
    const contour = shake + lift + start + (end - start) * x + (apex - (start + end) / 2) * mouth
    const pitchBend =
      genome.rig === 'amorphous'
        ? 0.49 * flutterWave
        : mechanical
          ? 0
          : tremor * flutterWave + 0.024 * Math.sin(37 * t)
    const step = ((register * 2048) / rate) * (contour + pitchBend) * (1 - 0.064 * Math.floor(u))
    const gate = 1 - depth * (0.5 + 0.5 * flutterWave)
    const target = Math.sqrt(mouth) * (mechanical ? gate ** 5 : gate) * (1 - 0.52 * x) * (1 + rasp * 0.78)
    const slope = (target - envelope) / (stop - i)
    for (let j = i; j < stop; j++) {
      phase += step
      const k = Math.floor(phase)
      const pulse = glottis[k & 4095] * (1 - phase + k) + glottis[(k + 1) & 4095] * (phase - k)
      const grain = random() * 2 - 1
      const excitation = breath * grain + voiced * (pulse + 0.61 * grain * pulse)
      const color = first.tick(excitation) * 3.7 + second.tick(excitation) * 2.4
      const tone = mechanical ? 0.16 * Math.sin((3.47 * tau * phase) / 2048) : 0.34 * voiced * pulse
      envelope += slope
      const side = triple
        ? 1.52 * sideA.tick(glottis[(Math.floor(phase * 0.83) + 313) & 4095] + grain) * Math.min(1, t * 5) +
          1.24 *
            sideB.tick(glottis[(Math.floor(phase * 1.09) + 1012) & 4095] + 0.52 * grain) *
            Math.min(1, t * 3.4)
        : 0
      const sample = envelope * (color + tone + side)
      peak = Math.max(peak, Math.abs(sample))
      power += sample * sample
      samples[j] = sample
    }
    envelope = target
  }
  samples[samples.length - 1] = 0
  // Match breath and pitched calls while preserving the player's mix and
  // effort. Keep sharp onsets under the effects bus headroom.
  const level = effort * (0.73 + 0.2 * energy + 0.1 * trust)
  const gain = level * Math.min(0.47 / peak, 0.108 / Math.sqrt(power / samples.length))
  for (let i = 0; i < samples.length; i++) samples[i] *= gain
  return buffer
}

// At most eight mono buffers, independent of how many residents exist.
// Repeated actions share the same articulation until the state changes.
export function voiceBank(ctx) {
  const cache = new Map()
  return (entity, reaction = 'greet') => {
    if (!residentCaption(entity, reaction)) return null
    const { genome } = entity
    const state = [unit(entity.stress / 100, 0), unit(entity.energy / 100, 1), unit(entity.trust / 100, 0.5)]
    const key = [genome.rig, genome.family, genome.seed, genome.stability, reaction, ...state].join('/')
    if (!cache.has(key)) {
      if (cache.size === 8) cache.delete(cache.keys().next().value)
      cache.set(key, synthesize(ctx, genome, reaction, ...state))
    }
    return cache.get(key)
  }
}
