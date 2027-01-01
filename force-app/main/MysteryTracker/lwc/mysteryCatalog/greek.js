/** Beings of Greek mythology, including ancient claims of real sightings. */
import { being, record as r } from "./record";

export const GREEK = [
  being(
    "medusa",
    "Medusa",
    "🐍",
    "Snakes for hair and a gaze that turns people to stone.",
    "The only mortal one of the three Gorgons. Her face was used on shields and temples to keep evil away.",
    [
      r(
        -700,
        "About 700 BCE (text)",
        ["Far western edge of the world"],
        "myth",
        "Perseus takes her head",
        "He uses a polished shield so as not to look at her. Pegasus springs from her neck.",
        "Hesiod, Theogony"
      ),
      r(
        160,
        "2nd century CE",
        ["Argos, Greece", 37.63, 22.73],
        "folklore",
        "Her head under the market",
        "Pausanias was shown a mound said to hold it. He also gives a version in which she was a Libyan queen killed in war.",
        "Pausanias 2.21"
      )
    ],
    "Gorgon"
  ),
  being(
    "minotaur",
    "Minotaur",
    "🐂",
    "A man's body with a bull's head.",
    "Kept in the Labyrinth on Crete and fed young Athenians. The palace at Knossos, with its maze-like plan and bull art, may lie behind the story.",
    [
      r(
        -1400,
        "Legendary age",
        ["Knossos, Crete, Greece", 35.298, 25.163],
        "myth",
        "Theseus in the Labyrinth",
        "He kills the Minotaur and finds his way out with Ariadne's thread.",
        "Apollodorus; Plutarch, Life of Theseus"
      ),
      r(
        1900,
        "1900",
        ["Knossos, Crete, Greece", 35.299, 25.164],
        "explained",
        "Arthur Evans digs at Knossos",
        "He uncovered a huge palace with bull-leaping paintings and named its people Minoans.",
        "Excavation reports"
      )
    ]
  ),
  being(
    "cyclops",
    "Cyclops",
    "👁️",
    "A giant with one round eye in the middle of the forehead.",
    "Fossil dwarf elephant skulls found on Mediterranean islands have a large central nose hole that looks like an eye socket. That may have helped the legend along.",
    [
      r(
        -700,
        "About 8th–7th century BCE (text)",
        ["Sicily, Italy (traditional)", 37.6, 15.16],
        "myth",
        "Odysseus blinds Polyphemus",
        "Trapped in a cave, he says his name is 'Nobody' and escapes under a sheep.",
        "Homer, Odyssey 9"
      ),
      r(
        1342,
        "14th century",
        ["Trapani, Sicily, Italy", 38.02, 12.54],
        "explained",
        "The giant in the cave",
        "Workers reported a seated giant that crumbled when touched. The bones were probably those of a fossil elephant.",
        "Giovanni Boccaccio, Genealogy of the Gods"
      )
    ]
  ),
  being(
    "centaur",
    "Centaur",
    "🏹",
    "Human to the waist, horse below.",
    "Wild and hard-drinking, except for the wise teacher Chiron. The idea may come from people seeing horse riders for the first time.",
    [
      r(
        -700,
        "Legendary age",
        ["Mount Pelion, Greece", 39.44, 23.05],
        "myth",
        "Chiron teaches the heroes",
        "He raises Achilles, Jason and Asclepius in his mountain cave.",
        "Homer; Pindar"
      ),
      r(
        50,
        "Reign of Claudius, 41–54 CE",
        ["Rome, Italy", 41.89, 12.49],
        "hoax",
        "A centaur preserved in honey",
        "Pliny writes that he saw a hippocentaur brought from Egypt. It was almost certainly a made-up specimen.",
        "Pliny the Elder, Natural History 7"
      )
    ]
  ),
  being(
    "satyr-pan",
    "Satyrs and Pan",
    "🐐",
    "Half man, half goat, playing pipes in the wild.",
    "Pan is the god of shepherds. His sudden shout gave us the word 'panic'.",
    [
      r(
        -490,
        "490 BCE",
        ["Mount Parthenion, near Tegea, Greece", 37.48, 22.53],
        "folklore",
        "Pan calls to the runner",
        "On his way to ask Sparta for help before Marathon, the runner said that Pan met him and asked why Athens ignored him.",
        "Herodotus 6.105"
      ),
      r(
        -83,
        "83 BCE",
        ["Apollonia, Albania", 40.72, 19.47],
        "folklore",
        "Sulla's captured satyr",
        "A sleeping satyr was brought to the Roman general. It made only a cry between a horse's neigh and a goat's bleat.",
        "Plutarch, Life of Sulla 27"
      ),
      r(
        30,
        "Reign of Tiberius, 14–37 CE",
        ["Paxi, Greece", 39.2, 20.17],
        "folklore",
        "'Great Pan is dead'",
        "A voice from the island told a ship's pilot to announce Pan's death. Loud weeping answered from the shore.",
        "Plutarch, On the Failure of Oracles"
      )
    ],
    "Faun"
  ),
  being(
    "phoenix",
    "Phoenix",
    "🔥",
    "A red and gold bird that dies and is born again.",
    "Greek writers placed it in Arabia and Egypt. It may be related to the Egyptian bennu bird.",
    [
      r(
        -440,
        "About 440 BCE",
        ["Heliopolis, Egypt", 30.13, 31.31],
        "folklore",
        "Herodotus hears of the phoenix",
        "He was told that it comes every 500 years. He says honestly that he only saw it in paintings.",
        "Herodotus 2.73"
      ),
      r(
        34,
        "34 CE",
        ["Egypt", 29, 31],
        "folklore",
        "A phoenix returns to Egypt",
        "Tacitus records the report and the debate about it, and notes that much is doubtful.",
        "Tacitus, Annals 6.28"
      ),
      r(
        47,
        "47 CE",
        ["Comitium, Rome, Italy", 41.893, 12.485],
        "hoax",
        "A phoenix on show in Rome",
        "Emperor Claudius had one displayed to the public. Pliny says that nobody doubted it was a fake.",
        "Pliny the Elder, Natural History 10"
      )
    ]
  ),
  being(
    "triton-sirens",
    "Tritons and Sirens",
    "🧜",
    "Tritons are fish-tailed sea people. Sirens were first drawn as birds with women's heads.",
    "The two ideas later merged into the mermaid. Many later sightings were probably manatees or seals.",
    [
      r(
        -700,
        "About 8th–7th century BCE (text)",
        ["Li Galli islands, Italy (traditional)", 40.58, 14.43],
        "myth",
        "Odysseus hears the Sirens",
        "Tied to the mast, he listens to their song while his crew row on with wax in their ears.",
        "Homer, Odyssey 12"
      ),
      r(
        25,
        "Reign of Tiberius, 14–37 CE",
        ["Olisipo (Lisbon), Portugal", 38.72, -9.14],
        "folklore",
        "The Triton of Lisbon",
        "The city sent an embassy to the emperor to report a Triton seen and heard playing a shell in a cave.",
        "Pliny the Elder, Natural History 9"
      ),
      r(
        1493,
        "January 1493",
        ["Off Hispaniola, Caribbean", 19.9, -71],
        "explained",
        "Columbus sees three 'sirens'",
        "He noted that they rose high from the sea but were not as beautiful as painted. They were almost certainly manatees.",
        "Columbus's journal, via Las Casas"
      )
    ],
    "Merfolk, mermaids"
  ),
  being(
    "hydra",
    "Hydra",
    "🐲",
    "A water serpent that grows two heads for each one cut off.",
    "Heracles burned the necks to stop them growing back.",
    [
      r(
        -700,
        "Legendary age",
        ["Lerna, Greece", 37.55, 22.72],
        "myth",
        "The second labour of Heracles",
        "He kills the Hydra with help from his nephew Iolaus.",
        "Hesiod; Apollodorus"
      ),
      r(
        1735,
        "1735",
        ["Hamburg, Germany", 53.55, 9.99],
        "hoax",
        "The Hydra of Hamburg",
        "Carl Linnaeus showed that the mayor's prized stuffed hydra was weasel parts covered in snake skin, then left town quickly.",
        "Linnaeus; Royal Society blog, 2022"
      )
    ]
  ),
  being(
    "cerberus",
    "Cerberus",
    "🐕‍🦺",
    "A giant dog, usually with three heads, that guards the underworld.",
    "He lets the dead in and nobody out.",
    [
      r(
        -700,
        "Legendary age",
        ["Cape Tainaron, Greece", 36.4, 22.49],
        "myth",
        "Heracles drags him to daylight",
        "The last labour. The cave at Tainaron was said to be one entrance to Hades.",
        "Apollodorus; Pausanias 3.25"
      )
    ]
  ),
  being(
    "chimera",
    "Chimera",
    "🦁",
    "Lion in front, goat in the middle, snake behind, breathing fire.",
    "Ancient writers already linked it to a hillside in Lycia where flames rise from the rock.",
    [
      r(
        -700,
        "About 8th–7th century BCE (text)",
        ["Lycia, Türkiye"],
        "myth",
        "Bellerophon kills the Chimera",
        "He shoots it from the back of Pegasus.",
        "Homer, Iliad 6; Hesiod"
      ),
      r(
        77,
        "Ancient times to today",
        ["Yanartaş, near Çıralı, Türkiye", 36.43, 30.456],
        "explained",
        "The fires that never go out",
        "Natural gas has burned from cracks in the rock for over 2,000 years. You can still visit it.",
        "Pliny the Elder, Natural History 2; modern geology"
      )
    ]
  ),
  being(
    "sphinx",
    "Sphinx",
    "🗿",
    "A woman's head, a lion's body and a bird's wings.",
    "The Greek sphinx asks riddles and kills. The older Egyptian one is a guardian.",
    [
      r(
        -430,
        "Legendary age",
        ["Thebes, Greece", 38.32, 23.32],
        "myth",
        "The riddle of the Sphinx",
        "'What goes on four legs, then two, then three?' Oedipus answers: a human.",
        "Sophocles; Apollodorus"
      )
    ]
  ),
  being(
    "pegasus",
    "Pegasus",
    "🐎",
    "A white horse with wings.",
    "Born from Medusa. He became a constellation that is still used today.",
    [
      r(
        -460,
        "Legendary age",
        ["Peirene spring, Corinth, Greece", 37.906, 22.88],
        "myth",
        "Bellerophon tames him",
        "He catches the horse with a golden bridle from Athena.",
        "Pindar, Olympian 13"
      )
    ]
  ),
  being(
    "griffin",
    "Griffin",
    "🪶",
    "An eagle's head and wings on a lion's body.",
    "Said to guard gold in Central Asia. Adrienne Mayor suggested that Protoceratops fossils inspired it. Others disagree.",
    [
      r(
        -440,
        "About 440 BCE",
        ["Central Asia, near the Altai", 48, 88],
        "folklore",
        "Gold-guarding griffins",
        "The traveller-poet Aristeas heard that one-eyed people stole gold from griffins. Herodotus passes it on with doubt.",
        "Herodotus 3.116 and 4.13"
      )
    ],
    "Gryphon"
  ),
  being(
    "typhon",
    "Typhon",
    "🌋",
    "A storm giant with a hundred snake heads.",
    "The most dangerous enemy Zeus ever faced, and father of many monsters on this list.",
    [
      r(
        -470,
        "470s BCE",
        ["Mount Etna, Sicily, Italy", 37.75, 14.99],
        "myth",
        "Buried under Etna",
        "Poets explained the volcano's eruptions as Typhon struggling beneath it.",
        "Pindar, Pythian 1"
      )
    ]
  )
];
