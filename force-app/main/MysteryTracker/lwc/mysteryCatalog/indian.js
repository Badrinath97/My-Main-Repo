/**
 * Beings of Indian tradition. Many are sacred to people today, so the
 * wording is descriptive: scripture is labelled as scripture, never as a
 * hoax or a mistake.
 */
import { being, record as r } from "./record";

export const INDIAN = [
  being(
    "naga",
    "Nagas",
    "🐍",
    "Serpent beings, often part human with a many-hooded cobra head.",
    "Guardians of water and treasure, honoured at Nag Panchami. Shesha, Vasuki and Takshaka are their best-known kings.",
    [
      r(
        -400,
        "Epic age",
        ["Takshashila (Taxila), Pakistan", 33.75, 72.79],
        "myth",
        "Janamejaya's snake sacrifice",
        "A king tries to destroy all nagas to avenge his father. The young sage Astika stops him.",
        "Mahabharata, Adi Parva"
      ),
      r(
        -300,
        "Puranic tradition",
        ["Kaliya Ghat, Vrindavan, India", 27.58, 77.69],
        "myth",
        "Krishna dances on Kaliya",
        "The child Krishna subdues a many-headed naga that had poisoned the Yamuna.",
        "Bhagavata Purana, Book 10"
      )
    ],
    "Shesha, Vasuki, Takshaka, Kaliya"
  ),
  being(
    "garuda",
    "Garuda",
    "🦅",
    "A vast golden bird, or a man with wings and a beak.",
    "The mount of Vishnu and rival of the nagas. He is the national emblem of Indonesia and Thailand.",
    [
      r(
        -400,
        "Epic age",
        ["The heavens"],
        "myth",
        "Garuda brings the amrita",
        "He takes the nectar of immortality from the gods to free his mother.",
        "Mahabharata, Adi Parva"
      ),
      r(
        -113,
        "About 113 BCE",
        ["Besnagar (Vidisha), Madhya Pradesh, India", 23.55, 77.8],
        "myth",
        "The Heliodorus pillar",
        "A Greek ambassador set up a Garuda pillar for Vasudeva. It is one of the earliest dated records of Garuda worship.",
        "Brahmi inscription"
      )
    ]
  ),
  being(
    "rakshasa",
    "Rakshasas",
    "👹",
    "Powerful shape-shifters who are strongest at night.",
    "Not all are evil. Vibhishana sided with Rama, and Ghatotkacha fought for the Pandavas.",
    [
      r(
        -500,
        "Epic age",
        ["Lanka (traditionally Sri Lanka)", 7.5, 80.7],
        "myth",
        "Ravana, king of Lanka",
        "The ten-headed scholar-king abducts Sita and is defeated by Rama.",
        "Ramayana"
      ),
      r(
        -400,
        "Epic age",
        ["Manali, Himachal Pradesh, India", 32.25, 77.18],
        "myth",
        "Hidimba and Bhima",
        "A rakshasi marries the Pandava Bhima. The Hadimba temple, built in 1553, honours her.",
        "Mahabharata, Adi Parva"
      )
    ]
  ),
  being(
    "yaksha",
    "Yakshas and Yakshinis",
    "🌿",
    "Nature spirits of trees, lakes and hidden treasure.",
    "Led by Kubera, lord of wealth. They can be kind or dangerous.",
    [
      r(
        -400,
        "Epic age",
        ["A forest lake in the epic"],
        "myth",
        "The Yaksha's questions",
        "A spirit strikes down four Pandavas at a lake. Yudhishthira saves them by answering its riddles.",
        "Mahabharata, Vana Parva"
      ),
      r(
        1917,
        "October 1917",
        ["Didarganj, Patna, India", 25.57, 85.26],
        "explained",
        "The Didarganj Yakshi is found",
        "Villagers uncovered a polished sandstone figure on the bank of the Ganga. It is now in Bihar Museum.",
        "Patna archaeological records"
      )
    ]
  ),
  being(
    "vetala",
    "Vetala",
    "🦇",
    "A spirit that lives in corpses and hangs upside down from trees.",
    "It knows the past, present and future. Parts of Goa and the Konkan worship Betal as a guardian.",
    [
      r(
        1070,
        "11th century (text)",
        ["Ujjain, India (traditional)", 23.18, 75.77],
        "myth",
        "Vikram and the Vetala",
        "A king carries a vetala that tells him a riddle-story each time. If he answers, it flies back to its tree.",
        "Kathasaritsagara; Baital Pachisi"
      )
    ],
    "Betal, Baital"
  ),
  being(
    "bhoot-churel",
    "Bhoots and Churels",
    "🕯️",
    "Restless spirits. A churel is a woman's ghost with backward-facing feet.",
    "Said to come from unfinished lives or deaths without proper rites.",
    [
      r(
        1783,
        "Since about the 18th century",
        ["Bhangarh Fort, Rajasthan, India", 27.096, 76.29],
        "folklore",
        "The fort that closes at sunset",
        "Legend blames a sorcerer's curse for the ruined town. A notice bars entry after dark, and famine is the likely reason that people left.",
        "Archaeological Survey of India signboard"
      ),
      r(
        1990,
        "1990s",
        ["Bengaluru, India", 12.97, 77.59],
        "folklore",
        "'Nale Ba' (Come tomorrow)",
        "People wrote this on their doors so that a knocking spirit would read it and leave. It inspired the 2018 film Stree.",
        "Karnataka urban legend"
      ),
      r(
        2009,
        "Long-reported",
        ["Banni grasslands, Kutch, India", 23.6, 69.8],
        "unresolved",
        "Chir Batti, the ghost lights",
        "Villagers and border patrols report floating lights at night. Burning marsh gas is the usual suggestion.",
        "Local and Border Security Force accounts"
      )
    ],
    "Bhut, Chudail"
  ),
  being(
    "pishacha",
    "Pishachas",
    "🌑",
    "Dark spirits with red eyes that haunt cremation grounds.",
    "Said to cause illness and madness. One whole story collection is said to have been written in their language.",
    [
      r(
        1070,
        "11th century (text)",
        ["Kashmir, India", 34.08, 74.8],
        "myth",
        "The book in the goblins' tongue",
        "Gunadhya writes the Brihatkatha in Paishachi, the speech of the pishachas, then burns most of it when a king rejects it.",
        "Kathasaritsagara"
      )
    ]
  ),
  being(
    "gandharva-apsara",
    "Gandharvas and Apsaras",
    "🎶",
    "Heavenly musicians and dancers of great beauty.",
    "Sanskrit writers used 'city of the gandharvas' for a mirage in the sky.",
    [
      r(
        -1000,
        "Vedic age",
        ["Kurukshetra, India", 29.97, 76.88],
        "myth",
        "Urvashi and Pururavas",
        "An apsara loves a mortal king and leaves when a condition is broken. It is one of the oldest love stories known.",
        "Rig Veda 10.95; Shatapatha Brahmana"
      )
    ]
  ),
  being(
    "vanara",
    "Vanaras and Hanuman",
    "🐒",
    "Forest people with monkey features, strong and loyal.",
    "Hanuman is worshipped across India and South-East Asia.",
    [
      r(
        -500,
        "Epic age",
        ["Kishkindha (Hampi), Karnataka, India", 15.34, 76.46],
        "myth",
        "Rama meets Hanuman",
        "Rama allies with the vanara king Sugriva. Anjanadri hill near Hampi is one of the places honoured as Hanuman's birthplace.",
        "Ramayana, Kishkindha Kanda"
      ),
      r(
        -499,
        "Epic age",
        ["Rama Setu, Palk Strait", 9.12, 79.5],
        "myth",
        "The bridge to Lanka",
        "The vanara army builds a crossing. A real chain of shoals links India and Sri Lanka here.",
        "Ramayana, Yuddha Kanda"
      )
    ]
  ),
  being(
    "jatayu",
    "Jatayu",
    "🪽",
    "A giant vulture, old but brave.",
    "He died trying to save Sita. A very large sculpture of him stands at Chadayamangalam in Kerala.",
    [
      r(
        -500,
        "Epic age",
        ["Lepakshi, Andhra Pradesh, India (one tradition)", 13.8, 77.61],
        "myth",
        "The fight with Ravana",
        "Ravana cuts off his wings. He lives long enough to tell Rama what happened.",
        "Ramayana, Aranya Kanda"
      )
    ]
  ),
  being(
    "narasimha",
    "Narasimha",
    "🦁",
    "Vishnu's form as half man, half lion.",
    "He appeared at dusk, on a threshold, as neither man nor beast, to get around a demon king's boon.",
    [
      r(
        -300,
        "Puranic tradition",
        ["Ahobilam, Andhra Pradesh, India", 15.13, 78.67],
        "myth",
        "He bursts from the pillar",
        "He kills Hiranyakashipu to protect the boy Prahlada. Ahobilam is revered as the place where it happened.",
        "Bhagavata Purana, Book 7"
      )
    ]
  ),
  being(
    "makara",
    "Makara",
    "🐊",
    "Part crocodile, part elephant or fish.",
    "The mount of Ganga and Varuna, and the source of the name Makara Sankranti. Look for it on temple doorways.",
    [
      r(
        -250,
        "3rd century BCE onward",
        ["Lomas Rishi Cave, Barabar, Bihar, India", 25.01, 85.06],
        "myth",
        "Makaras in early rock-cut art",
        "The carved cave doorway shows elephants with makara-like creatures at the ends.",
        "Mauryan-era carving"
      )
    ]
  ),
  being(
    "airavata",
    "Airavata",
    "🐘",
    "A white elephant with several trunks or heads.",
    "The mount of Indra and bringer of rain clouds.",
    [
      r(
        -400,
        "Epic age",
        ["The Ocean of Milk"],
        "myth",
        "Born from the churning",
        "He rises when gods and asuras churn the ocean for amrita.",
        "Mahabharata; Vishnu Purana"
      )
    ]
  ),
  being(
    "sharabha-yali",
    "Sharabha and Yali",
    "🏛️",
    "Lion-like beasts mixed with bird, elephant or horse, stronger than any real animal.",
    "Sharabha is a form of Shiva in Shaiva texts. Yalis guard the pillars of South Indian temples.",
    [
      r(
        1560,
        "16th century",
        ["Vittala Temple, Hampi, India", 15.342, 76.475],
        "myth",
        "The yali pillars",
        "Rows of rearing yalis carved from single blocks of granite hold up the temple halls.",
        "Vijayanagara architecture"
      )
    ],
    "Vyala"
  ),
  being(
    "navagunjara",
    "Navagunjara",
    "🦚",
    "One body made from nine animals, with a human hand holding a lotus.",
    "A form of Krishna loved in Odisha and painted in Pattachitra art.",
    [
      r(
        1450,
        "15th century (text)",
        ["Odisha, India", 20.3, 85.8],
        "myth",
        "Arjuna lowers his bow",
        "He is about to shoot the strange beast, sees the lotus and realises that it is Krishna.",
        "Odia Mahabharata of Sarala Das"
      )
    ]
  ),
  being(
    "ganesha-milk",
    "Ganesha's milk miracle",
    "🪔",
    "Statues of Ganesha that appeared to drink milk from a spoon.",
    "Not a creature sighting, but one of the most widely witnessed events of its kind in modern times.",
    [
      r(
        1995,
        "21 September 1995",
        ["New Delhi, India", 28.61, 77.21],
        "explained",
        "Milk offered around the world",
        "Within a day, temples across India and abroad reported it. Government scientists used dyed milk to show that it ran down the stone by surface tension. Many devotees hold it as a miracle.",
        "Indian and world press, 1995"
      )
    ]
  )
];
