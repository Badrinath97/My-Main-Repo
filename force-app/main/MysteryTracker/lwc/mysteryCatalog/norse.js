/** Beings of Norse mythology and Scandinavian / Icelandic tradition. */
import { being, record as r } from "./record";

export const NORSE = [
  being(
    "jormungandr",
    "Jörmungandr",
    "🌊",
    "A serpent so long that it circles the world and bites its own tail.",
    "Child of Loki. Thor and the serpent will kill each other at Ragnarök.",
    [
      r(
        1220,
        "About 1220 (text)",
        ["Iceland", 64.66, -21.29],
        "myth",
        "Thor goes fishing",
        "He hooks the serpent with an ox head, and the giant Hymir cuts the line in fear.",
        "Snorri Sturluson, Prose Edda"
      ),
      r(
        1345,
        "1345",
        ["Lagarfljót, Iceland", 65.2, -14.6],
        "folklore",
        "The Lagarfljót worm",
        "Annals record a 'wonderful thing' like humps or islands in the lake. Later tradition made it a giant worm.",
        "Skálholt Annals"
      ),
      r(
        1555,
        "1555",
        ["Near Bergen, Norway", 60.4, 5.0],
        "folklore",
        "Olaus Magnus's sea serpent",
        "He describes a serpent about 60 metres long that leaves its cave to eat cattle and snatch sailors.",
        "History of the Northern Peoples"
      ),
      r(
        2012,
        "February 2012",
        ["Lagarfljót, Iceland", 65.1, -14.75],
        "explained",
        "The worm on video",
        "A clip of something snaking through icy water went viral. Analysis suggested a stuck object, such as a frozen net, moved by the current.",
        "RÚV"
      )
    ],
    "Midgard Serpent"
  ),
  being(
    "fenrir",
    "Fenrir",
    "🐺",
    "A giant wolf bound by a ribbon made from impossible things.",
    "He will break free at Ragnarök and swallow Odin.",
    [
      r(
        950,
        "10th century",
        ["Isle of Man", 54.36, -4.5],
        "myth",
        "Thorwald's Cross",
        "A carved stone in Andreas church shows a figure, probably Odin, with his foot in a wolf's jaws.",
        "Runestone, Kirk Andreas"
      ),
      r(
        1220,
        "About 1220 (text)",
        ["Iceland", 64.66, -21.29],
        "myth",
        "The binding of Fenrir",
        "Týr puts his hand in the wolf's mouth as a pledge, and loses it.",
        "Snorri Sturluson, Prose Edda"
      )
    ]
  ),
  being(
    "draugr",
    "Draugr",
    "⚰️",
    "A swollen, blue-black walking corpse that guards its grave.",
    "Unlike a ghost, it has a solid body and great strength.",
    [
      r(
        1000,
        "About 1000",
        ["Fróðá, Snæfellsnes, Iceland", 64.89, -23.6],
        "folklore",
        "The hauntings at Fróðá",
        "Dead members of a household came back each night to sit by the fire. They left after being put on trial by law.",
        "Eyrbyggja Saga"
      ),
      r(
        1015,
        "Early 11th century",
        ["Forsæludalur, Iceland", 65.35, -20.2],
        "folklore",
        "Grettir fights Glámr",
        "The outlaw defeats an undead shepherd, who curses him to fear the dark.",
        "Grettis Saga"
      )
    ]
  ),
  being(
    "valkyries",
    "Valkyries",
    "🛡️",
    "Warrior women who choose which fighters die.",
    "They bring half of the slain to Odin's hall, Valhalla.",
    [
      r(
        1014,
        "Good Friday, 1014",
        ["Caithness, Scotland", 58.4, -3.5],
        "folklore",
        "The bloody loom",
        "A man named Dörruð is said to have seen twelve women weaving with entrails on the day of the Battle of Clontarf.",
        "Njáls Saga (Darraðarljóð)"
      )
    ]
  ),
  being(
    "huldufolk",
    "Elves and Huldufólk",
    "🧝",
    "Human-like 'hidden people' who live in rocks and hills.",
    "Many Icelanders say that they would not rule them out, and road plans have been changed for them.",
    [
      r(
        2015,
        "2013–2015",
        ["Gálgahraun, Álftanes, Iceland", 64.1, -22.0],
        "folklore",
        "The elf church that was moved",
        "A road was delayed by protests. In March 2015 a 70-tonne rock said to be an elf church was carefully moved aside.",
        "Iceland Monitor, 18 March 2015"
      )
    ],
    "Álfar, hidden people"
  ),
  being(
    "trolls",
    "Trolls and Jötnar",
    "🧌",
    "Large, strong, often slow, and turned to stone by sunlight.",
    "The jötnar of myth are rivals, and often relatives, of the gods. Later folklore made them into trolls.",
    [
      r(
        1862,
        "Traditional",
        ["Reynisdrangar, Vík, Iceland", 63.4, -19.03],
        "folklore",
        "Trolls caught by the dawn",
        "The sea stacks are said to be trolls who were dragging a ship ashore when the sun rose. They are basalt columns.",
        "Icelandic folk tales"
      )
    ]
  ),
  being(
    "sleipnir",
    "Sleipnir",
    "🐴",
    "Odin's grey horse with eight legs.",
    "The child of Loki, and the best of all horses.",
    [
      r(
        750,
        "8th century",
        ["Tjängvide, Gotland, Sweden", 57.4, 18.6],
        "myth",
        "Eight-legged horse in stone",
        "A picture stone shows a rider on an eight-legged horse being welcomed by a woman with a horn.",
        "Tjängvide image stone"
      ),
      r(
        1870,
        "Traditional",
        ["Ásbyrgi, Iceland", 66.02, -16.5],
        "explained",
        "The hoofprint canyon",
        "This horseshoe-shaped canyon is said to be where Sleipnir touched the ground. Glacial floods carved it.",
        "Icelandic folklore; geology"
      )
    ]
  ),
  being(
    "odin",
    "Odin the Wanderer",
    "🧙",
    "An old man with one eye, a wide hat and a cloak.",
    "Sagas tell of him visiting kings in disguise long after they became Christian.",
    [
      r(
        998,
        "About 998",
        ["Avaldsnes, Norway", 59.35, 5.29],
        "folklore",
        "The guest who knew too much",
        "A one-eyed stranger keeps King Olaf Tryggvason up with old stories, then disappears. The king decides that it was Odin.",
        "Saga of Olaf Tryggvason, Heimskringla"
      )
    ]
  ),
  being(
    "mara",
    "Mara",
    "🌙",
    "A spirit that sits on a sleeper's chest and brings bad dreams.",
    "The 'mare' in nightmare. Doctors now call the experience sleep paralysis.",
    [
      r(
        1225,
        "About 1225 (text)",
        ["Uppsala, Sweden", 59.9, 17.63],
        "folklore",
        "The death of King Vanlandi",
        "A witch sends a mara to crush the sleeping king.",
        "Ynglinga Saga"
      )
    ],
    "Nightmare"
  ),
  being(
    "nidhogg",
    "Níðhöggr",
    "🌳",
    "A dragon that gnaws the roots of the world tree.",
    "A squirrel carries insults between it and the eagle at the top of Yggdrasil.",
    [
      r(
        1270,
        "About 1270 (manuscript)",
        ["Iceland"],
        "myth",
        "The dragon at the root",
        "It chews on the dead and is seen flying after Ragnarök.",
        "Poetic Edda: Völuspá and Grímnismál"
      )
    ]
  )
];
