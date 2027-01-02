/**
 * Everything the Vishnu Purana says about what is to come, in our own words,
 * from M. N. Dutt's full translation. Numbers are book and section.
 */
import { UNDATED, being, from, passages } from "./record";

const at = (section) =>
  from(
    `Vishnu Purana ${section}, translated by M. N. Dutt`,
    "https://www.gutenberg.org/ebooks/66208"
  );
const manus = at("III.2");
const hells = at("II.6");
const kurus = at("IV.21");
const ikshvakus = at("IV.22");
const magadhas = at("IV.23");
const kings = at("IV.24");
const kali = at("VI.1");
const merit = at("VI.2");
const fire = at("VI.3");
const sleep = at("VI.4");
const death = at("VI.5");

const EARTH = ["The whole earth"];
const WORLDS = ["The three worlds"];
const YAMA = ["The realm of Yama"];
const SHAMBHALA = ["Shambhala village"];
const HASTINAPUR = ["Hastinapur", 29.16, 78.02];
const KAUSHAMBI = ["Kaushambi", 25.34, 81.39];
const AYODHYA = ["Ayodhya", 26.8, 82.2];
const RAJGIR = ["Rajgir, Magadha", 25.03, 85.42];
const PATNA = ["Pataliputra (Patna)", 25.61, 85.14];
const DECCAN = ["The Deccan", 19.48, 75.38];
const INDIA = ["India"];

const RECORDS = [
  // IV.21-24: the kings
  kurus(
    -900,
    "No date in the text",
    HASTINAPUR,
    "myth",
    "Parikshit's line",
    "King Parikshit, ruling as the book is spoken, will have four sons: Janamejaya, Srutasena, Ugrasena and Bhimasena. Janamejaya's son Satanika will learn the Vedas, give up the world and be freed."
  ),
  kurus(
    -800,
    "No date in the text",
    KAUSHAMBI,
    "matched",
    "The Ganges takes Hastinapur",
    "In King Nichakshu's time Hastinapur will lie in the bed of the Ganges, and he will live at Kaushambi. Diggers at Hastinapur in the 1950s found signs of an old flood."
  ),
  kurus(
    -400,
    "No date in the text",
    KAUSHAMBI,
    "myth",
    "The Kuru family ends with Kshemaka",
    "A list of more than twenty kings, among them Udayana, closes with Kshemaka. The family that gave so many priests, warriors and royal saints will end with him in the Kali age."
  ),
  ikshvakus(
    -500,
    "No date in the text",
    AYODHYA,
    "myth",
    "The line of Ikshvaku ends with Sumitra",
    "The future kings of Rama's family are named from Brihadbala on. They include Sakya, Suddhodana, Rahula and Prasenajit, names also known from the life of the Buddha. The line ends with Sumitra."
  ),
  magadhas(
    -700,
    "No date in the text",
    RAJGIR,
    "myth",
    "A thousand years of Brihadrathas",
    "The kings of Magadha descended from Jarasandha will rule for a thousand years and end with Ripunjaya."
  ),
  kings(
    -650,
    "No date in the text",
    RAJGIR,
    "myth",
    "The Pradyotas",
    "A minister will kill Ripunjaya and crown his own son Pradyota. Five kings of this family will rule 138 years."
  ),
  kings(
    -550,
    "No date in the text",
    RAJGIR,
    "matched",
    "The Shishunagas",
    "Ten Shishunaga kings will rule 362 years. The names include Bimbisara and Ajatashatru, who lived at the time of the Buddha."
  ),
  kings(
    -345,
    "About 345 BCE in history",
    PATNA,
    "matched",
    "The Nandas",
    "Mahapadma Nanda, son of a Shudra woman, will destroy the warrior class and bring the earth under one rule. He and his eight sons will reign for a hundred years."
  ),
  kings(
    -321,
    "About 321 BCE in history",
    PATNA,
    "matched",
    "Kautilya crowns Chandragupta",
    "The Brahmin Kautilya will uproot the nine Nandas and place Chandragupta Maurya on the throne."
  ),
  kings(
    -268,
    "About 268 BCE in history",
    PATNA,
    "matched",
    "Bindusara, Ashoka and the other Mauryas",
    "Chandragupta's son will be Bindusara, and his son Ashoka. The Mauryas will rule for 173 years in this translation; other copies say 137."
  ),
  kings(
    -185,
    "About 185 BCE in history",
    PATNA,
    "matched",
    "Pushyamitra and the Shungas",
    "The general Pushyamitra will kill the last Maurya and take the throne. Ten Shunga kings will rule 112 years."
  ),
  kings(
    -73,
    "About 73 BCE in history",
    PATNA,
    "matched",
    "The four Kanvas",
    "The minister Vasudeva will kill the gambling king Devabhuti. He and three heirs will rule 45 years."
  ),
  kings(
    -30,
    "About the first century BCE in history",
    DECCAN,
    "matched",
    "The thirty Andhras",
    "The servant Sipraka will kill the last Kanva and seize the throne. Thirty Andhra kings, Satakarni among them, will rule about 450 years."
  ),
  kings(
    100,
    "No date in the text",
    INDIA,
    "matched",
    "Abhiras, Shakas, Yavanas and Tukharas",
    "Then come seven Abhira, sixteen Gardabhila and sixteen Shaka kings, eight Yavanas, fourteen Tukharas, thirteen Mundas and eighteen Maunas, 1,399 years in all. Eleven Pauras rule for 300 years more."
  ),
  kings(
    250,
    "No date in the text",
    INDIA,
    "matched",
    "The Kailakila Yavanas and Vindhyashakti",
    "The Kailakila Yavanas will be kings, with Vindhyashakti as chief. Nine kings of his line will rule 160 years, followed by many small houses."
  ),
  kings(
    300,
    "No date in the text",
    PATNA,
    "myth",
    "Vishvasphatika mixes the castes",
    "A king of Magadha will root out the warrior class and raise fishermen, barbarians, Brahmins and others to power."
  ),
  kings(
    320,
    "About 320 CE in history",
    ["The Ganges to Prayaga", 25.43, 81.85],
    "matched",
    "The nine Nagas and the Guptas",
    "Nine Nagas will reign in Padmavati, Kantipuri and Mathura, and the Guptas of Magadha along the Ganges as far as Prayaga."
  ),
  kings(
    350,
    "No date in the text",
    ["Kalinga and the east coast", 20.27, 85.84],
    "myth",
    "Devarakshita and the Guhas",
    "Devarakshita will rule the Kosalas, Pundras and Tamraliptas from a city by the sea. The Guhas will hold Kalinga and the Mahendra hills."
  ),
  kings(
    400,
    "No date in the text",
    ["The Indus, Chenab and Kashmir", 33.0, 74.5],
    "myth",
    "Outsiders rule the north-west",
    "Abhiras and Shudras will hold Saurashtra, Avanti and the desert. Those the text calls outcastes and barbarians will hold the Indus, the Chenab and Kashmir."
  ),

  // IV.24 and VI.1: the Kali age
  kings(
    -3102,
    "3102 BCE by Hindu tradition",
    EARTH,
    "myth",
    "The day the Kali age began",
    "It began the day Krishna left the earth. While his feet touched the ground, Kali could do nothing. The year comes from later astronomers, not from this passage."
  ),
  ...passages(
    kings,
    UNDATED,
    "Kali age",
    EARTH,
    "myth",
    [
      "Cruel kings of short reign",
      "Rulers will be bad-tempered, false and wicked. They will kill women, children and cows, seize property, rise and fall quickly, and die young."
    ],
    [
      "People copy their rulers",
      "Subjects will take on their kings' ways. Barbarians with royal backing will ruin the people."
    ],
    [
      "Wealth and virtue shrink daily",
      "Both will fall day by day until the whole world is depraved."
    ],
    [
      "Money decides rank",
      "Wealth alone will be the test of birth and of goodness."
    ],
    [
      "Passion is the only marriage tie",
      "Mutual consent will be the whole wedding."
    ],
    [
      "Lies win lawsuits",
      "Falsehood will be the only way to succeed in court."
    ],
    [
      "Women seen only as pleasure",
      "Women will be treated merely as objects of desire."
    ],
    [
      "Land valued for its minerals",
      "The earth will be respected only for what can be dug out of it."
    ],
    [
      "A thread makes a Brahmin",
      "The sacred thread will be the only proof of a Brahmin, and outward marks the only difference between orders of life."
    ],
    [
      "Dishonesty is how people live",
      "Wickedness will be the only way to earn a living, and weakness the reason for serving others."
    ],
    [
      "Threats pass for learning",
      "Boldness and menace will take the place of scholarship."
    ],
    [
      "Good clothes make an honest man",
      "Anyone well dressed will be thought honest, and a simple wash will count as purification."
    ],
    [
      "Far water is holy water",
      "Any water will be called a sacred spring as long as it is far away."
    ],
    [
      "The strongest becomes king",
      "Whoever is strongest, of any caste, will rule."
    ],
    [
      "Taxes drive people to the mountains",
      "Crushed by greedy kings, people will hide in mountain valleys. They will eat wild honey, herbs, roots, fruit, flowers and leaves, and wear bark in cold, wind, sun and rain."
    ],
    ["Nobody lives past 23", "No one will live more than twenty-three years."]
  ),
  ...passages(
    kali,
    UNDATED,
    "Kali age",
    EARTH,
    "myth",
    [
      "Caste and Vedic rules dropped",
      "People will no longer live by the rules of caste, order and the three Vedas."
    ],
    [
      "Marriage and teaching lose their rules",
      "Weddings will not follow the law, pupils will not obey teachers, and husband and wife will not keep their duties."
    ],
    [
      "Any powerful man is master",
      "Whoever is strong will be lord of all, whatever his family, and may marry a girl of any caste."
    ],
    [
      "Initiation by any means",
      "A Brahmin will count as initiated however it is done, and any act will do as penance."
    ],
    [
      "Any text is scripture",
      "Whatever anyone says will be holy writ. All gods will be gods to everyone, and all orders of life open to all."
    ],
    [
      "Fasting and giving as one likes",
      "Fasts, hardship and gifts, done as each person pleases, will be called religion."
    ],
    ["Pride over a little money", "A small fortune will make people arrogant."],
    [
      "Hair is the only ornament",
      "When gold, jewels and fine clothes are gone, women will take pride in their hair."
    ],
    [
      "Wives leave poor husbands",
      "A wife will leave a man without money, and the rich man will be her lord. This is the text's own view of women."
    ],
    [
      "Whoever gives most is master",
      "People will serve the one who pays them most. Family will no longer matter."
    ],
    [
      "Money goes into houses",
      "Savings will be spent on building homes, minds will think only of earning, and wealth will serve only pleasure."
    ],
    [
      "Dishonest riches admired",
      "People will set their hopes on money gained by cheating."
    ],
    [
      "No one gives up a coin",
      "Nobody will lose the smallest coin, even when a friend begs."
    ],
    [
      "All castes claim to be equal",
      "Every person will think himself the equal of a Brahmin."
    ],
    [
      "Cows valued only for milk",
      "A cow will be honoured only as long as it gives milk."
    ],
    [
      "Eyes on the sky",
      "People will fear drought and hunger, and always watch for rain."
    ],
    [
      "Living on leaves and roots",
      "In famine people will eat leaves, roots and fruit like hermits, and some will end their lives for want of rain."
    ],
    [
      "Endless famine",
      "Without strength or joy, people will face constant hunger and distress."
    ],
    [
      "No bath, no worship, no guests",
      "People will eat without washing and will stop honouring fire, gods, guests and ancestors."
    ],
    [
      "Greedy, short and overfed women",
      "The text says women will be fickle, short, greedy, with many children and little fortune."
    ],
    [
      "Women disobey",
      "Scratching their heads with both hands, they will ignore husbands and parents, scold, lie, and seek bad company. This is the text's own view of women."
    ],
    [
      "Students without vows",
      "Boys will study the Vedas without keeping the rules. Householders will neither offer nor give."
    ],
    [
      "Hermits eat village food",
      "Forest hermits will live on villagers' food, and monks will stay tied to friends and family."
    ],
    [
      "Kings rob by taxation",
      "Kings will not protect people but take their wealth and call it tax."
    ],
    [
      "Owning horses makes a king",
      "Anyone with chariots, elephants and horses will be a king, and anyone weak a servant."
    ],
    [
      "Farmers and traders leave their work",
      "Vaishyas will give up farming and trade for service and crafts."
    ],
    [
      "False holy men",
      "Shudras will beg in the dress of monks, and impure men will spread false teachings. This is the text's own view of caste."
    ],
    [
      "Migration for coarse grain",
      "Driven out by famine and tax, people will move to lands where poor grain grows."
    ],
    [
      "False belief shortens life",
      "As the Vedic path is lost and heresy grows, sin will rise and lives will shorten."
    ],
    [
      "Children die for the king's faults",
      "Strange penances and bad kings will make children die young."
    ],
    [
      "Parents at five to ten",
      "Girls will give birth at five, six or seven, and boys be fathers at eight, nine or ten."
    ],
    [
      "Grey at twelve",
      "Hair will turn grey at twelve, and no one will live past twenty."
    ],
    [
      "Weak minds, false marks",
      "With little sense, bad hearts and false signs of holiness, people will soon perish."
    ],
    [
      "How to measure the Kali age",
      "The wise can judge how far it has gone by the growth of heresy, the loss of good people, the failure of their work, and the end of sacrifice and Vedic debate."
    ],
    [
      "Vishnu not worshipped",
      "People misled by false teachers will not worship Vishnu, the maker of all."
    ],
    [
      "What use are gods and Vedas?",
      "People will ask what good there is in gods, Brahmins, the Vedas or washing."
    ],
    [
      "Light rain, poor crops",
      "Clouds will give little rain, fields little grain, and fruit little juice."
    ],
    [
      "Hemp clothes and shami trees",
      "Clothes will be of coarse hemp, most trees will be thorny shami, and most people will live as Shudras."
    ],
    [
      "Tiny grain, goat's milk",
      "Grain will be light, millet will be the common food, milk will come mainly from goats, and the only perfume will be ushira grass."
    ],
    [
      "In-laws before parents",
      "A wife's parents will be most honoured. Men will say: who has a father or mother? Each is born of his own deeds."
    ],
    [
      "Sin every day",
      "With little sense, people will go wrong in word, mind and body, and sin daily."
    ],
    [
      "A few good people remain",
      "When study and sacrifice stop, a few will live at a holy place, where merit is won with the least effort."
    ],
    [
      "Every sorrow comes",
      "All that troubles people who are without truth, purity and modesty will come in this age."
    ]
  ),
  ...passages(
    merit,
    UNDATED,
    "Kali age",
    EARTH,
    "myth",
    [
      "A day is worth ten years",
      "Merit that took ten years in the Krita age, one in the Treta and a month in the Dvapara is gained in a day and a night of the Kali."
    ],
    [
      "Saying the name is enough",
      "What meditation, sacrifice and worship won in earlier ages is won in the Kali by reciting the name of Keshava."
    ],
    [
      "Blessed Shudras and women",
      "The sage Vyasa calls them fortunate: by plain duty they reach what Brahmins gain only through long rites. The text means service to others and to husbands."
    ]
  ),

  // IV.24 and III.2: Kalki and the next age
  ...passages(
    kings,
    UNDATED,
    "End of the Kali age",
    SHAMBHALA,
    "awaited",
    [
      "Most of mankind is destroyed",
      "As the Kali age closes, the greater part of humanity will be gone."
    ],
    [
      "Kalki is born",
      "When Vedic rites and law have almost ceased, a part of Vishnu will be born in the family of Vishnuyashas, a leading Brahmin of Shambhala, with the eight great powers."
    ],
    [
      "Kalki destroys the wicked",
      "With a might nothing can stop, he will kill barbarians, thieves and all given to sin, and set up virtue again."
    ]
  ),
  manus(
    UNDATED,
    "End of the Kali age",
    EARTH,
    "awaited",
    "Kalki leads the wicked back",
    "At the end of the fourth age Vishnu, as Kalki, will bring the wicked back to the path of right."
  ),
  ...passages(
    kings,
    UNDATED,
    "Next Krita age",
    EARTH,
    "awaited",
    [
      "Minds clear as crystal",
      "Those left alive will wake with pure minds. They will be the seed of a new people who live by the laws of the Krita age."
    ],
    [
      "The sign in the sky",
      "The Krita age returns when the Sun, the Moon, the star Tishya and Jupiter stand in one mansion."
    ],
    [
      "Two kings are waiting",
      "Devapi of the Puru line and Maru of the Ikshvaku line are alive in the village of Kalapa. They will come out and found the royal families again."
    ],
    [
      "Length of the Kali age",
      "It lasts 1,200 divine years. This translation prints 360,800 human years; the usual reckoning is 432,000."
    ]
  ),

  // III.2: the Manus to come
  ...passages(
    manus,
    UNDATED,
    "Ages of the future Manus",
    EARTH,
    "awaited",
    [
      "Eighth Manu: Savarni",
      "Bali, now in the underworld, will be Indra. The seven sages will be Diptimat, Galava, Rama, Kripa, Drauni (Ashvatthama), Vyasa and Rishyashringa."
    ],
    ["Ninth Manu: Daksha-Savarni", "The king of the gods will be Adbhuta."],
    ["Tenth Manu: Brahma-Savarni", "The king of the gods will be Shanti."],
    ["Eleventh Manu: Dharma-Savarni", "The king of the gods will be Vrisha."],
    ["Twelfth Manu: Rudra-Savarni", "The king of the gods will be Ritudhama."],
    ["Thirteenth Manu: Rauchya", "The king of the gods will be Divaspati."],
    [
      "Fourteenth Manu: Bhautya",
      "The king of the gods will be Shuchi. With him the day of Brahma is complete."
    ],
    [
      "The Vedas vanish and return",
      "At the end of every four ages the Vedas disappear, and the seven sages come down to teach them again."
    ]
  ),
  manus(
    UNDATED,
    "End of the Kalpa",
    WORLDS,
    "awaited",
    "A night as long as the day",
    "The fourteen Manus make up a thousand cycles of four ages. A night of equal length follows, and then creation begins again."
  ),

  // VI.3-4: dissolution
  ...passages(
    fire,
    UNDATED,
    "End of the Kalpa",
    WORLDS,
    "awaited",
    [
      "Three kinds of ending",
      "The world ends for a time at the close of each Kalpa, fully when the life of Brahma ends, and for one soul when it is set free."
    ],
    [
      "A hundred years of drought",
      "After a thousand cycles the worn-out earth will have no rain for a hundred years, and the weak will perish."
    ],
    [
      "Vishnu drinks the waters",
      "Entering the seven rays of the sun, he will dry up seas, rivers, springs and the waters below the earth."
    ],
    [
      "Seven suns",
      "Fed by that water, the sun's rays become seven suns that burn the three worlds. Earth is left bare like a tortoise's back."
    ],
    [
      "Fire from the serpent's breath",
      "Rudra, as the breath of the serpent Shesha, burns the underworlds, then earth and heaven, until all is one frying pan of flame."
    ],
    [
      "The flight to higher worlds",
      "Those living in the heavens flee the heat to Maharloka, and from there to Janaloka."
    ],
    [
      "Clouds of every colour",
      "Huge Samvartaka clouds rise from Rudra's breath, like elephants, mountains, lotuses and towers: black, white, red, yellow, blue and grey."
    ],
    [
      "A hundred years of rain",
      "They roar, put out the fire and rain for over a hundred years, until the worlds are under water in the dark."
    ]
  ),
  ...passages(
    sleep,
    UNDATED,
    "End of the Kalpa",
    WORLDS,
    "awaited",
    [
      "Wind, then silence",
      "The breath of Vishnu drives the clouds away for a hundred years. Then he draws the wind in again."
    ],
    [
      "Vishnu sleeps on the serpent",
      "He lies on Shesha in the one ocean, praised by the saints, for a night as long as the day. On waking he creates again as Brahma."
    ]
  ),
  ...passages(
    sleep,
    UNDATED,
    "End of Brahma's life",
    WORLDS,
    "awaited",
    [
      "Earth melts into water",
      "Water takes smell, the quality of earth, and earth dissolves into it."
    ],
    [
      "Water melts into fire",
      "Fire takes taste, and the waters are gone. Flame fills everything."
    ],
    [
      "Fire melts into wind",
      "Wind takes form and colour. Light ends, and only wind blows."
    ],
    [
      "Wind melts into space",
      "Space takes touch. Only empty space and sound remain."
    ],
    [
      "Space melts into ego, mind and nature",
      "Ego takes sound, intellect takes ego, and nature takes intellect."
    ],
    [
      "All returns to Vishnu",
      "Nature and spirit both merge into the supreme. His day is two parardhas long, and his night the same."
    ]
  ),

  // VI.5: death and after
  ...passages(
    death,
    UNDATED,
    "At death",
    ["Every person"],
    "myth",
    [
      "Three kinds of suffering",
      "Pain comes from one's own body and mind, from other beings, and from nature and the gods. It returns in birth, age, death and hell."
    ],
    [
      "Pain of birth",
      "The child lies cramped in the womb, remembers hundreds of past lives, and forgets everything when the air touches it."
    ],
    [
      "Pain of old age",
      "Body, sight, hearing and memory fail, and the old person is mocked at home."
    ],
    [
      "Pain of dying",
      "The throat rattles, the joints ache as if sawn, and the dying worry over wealth, wife, children and house."
    ]
  ),
  ...passages(
    death,
    UNDATED,
    "After death",
    YAMA,
    "myth",
    [
      "The servants of Yama",
      "They bind the dead with cords, beat them, and lead them by a terrible road to the face of Yama."
    ],
    [
      "Tortures without number",
      "Some are sawn, roasted, axed, buried, staked, thrown to beasts, torn by vultures or tigers, boiled in oil, or dropped from heights."
    ],
    [
      "Even heaven ends",
      "Those in heaven fear the fall back to earth. They are born again, and die again."
    ],
    [
      "The one cure",
      "Only reaching God, through knowledge and works, ends birth, age and death for good."
    ]
  ),

  // II.6: the hells
  ...passages(
    hells,
    UNDATED,
    "After death",
    YAMA,
    "myth",
    [
      "The hells named",
      "Under the earth and waters lie Raurava, Sukara, Rodha, Tala, Vishasana, Mahajvala, Taptakumbha, Lavana, Vimohana, Rudhirandha, Vaitarani, Krimisha, Krimibhojana, Asipatravana, Krishna, Lalabhaksha, Daruna, Puyavaha, Papa, Vahnijvala, Adhoshiras, Sandansha, Kalasutra, Tamas, Avichi, Shvabhojana, Apratishtha and a second Avichi."
    ],
    [
      "Raurava",
      "For false witnesses, unfair judges between people, and liars."
    ],
    [
      "Rodha",
      "For causing an abortion, destroying a town, killing a cow, or strangling someone."
    ],
    [
      "Sukara",
      "For drinking alcohol, killing a Brahmin, stealing gold, or keeping company with those who do."
    ],
    [
      "Tala",
      "For killing a warrior or a Vaishya, or adultery with a teacher's wife."
    ],
    ["Taptakumbha", "For incest with a sister, or killing a king's envoy."],
    [
      "Taptaloha",
      "For selling one's wife, keeping a prison, dealing in horses, or deserting one's followers."
    ],
    ["Mahajvala", "For incest with a daughter or daughter-in-law."],
    [
      "Lavana",
      "For disrespect to a teacher, abusing or selling the Vedas, or going with forbidden women."
    ],
    ["Vimohana", "For thieves, and those who despise the proper rites."],
    ["Krimibhaksha", "For hating father, Brahmins or gods, or spoiling gems."],
    ["Krimisha", "For harmful magic."],
    [
      "Lalabhaksha",
      "For eating before offering to gods, ancestors and guests."
    ],
    ["Vedhaka", "For makers of arrows."],
    ["Vishasana", "For makers of spears, swords and other weapons."],
    [
      "Adhomukha",
      "For taking bribes, sacrificing for the unworthy, or foretelling by the stars."
    ],
    [
      "Puyavaha",
      "For eating sweets alone, selling lac, meat, drink, sesame or salt as a Brahmin, violence, or rearing cats, cocks, goats, dogs, pigs or birds."
    ],
    [
      "Rudhirandha",
      'For Brahmins who are actors, fishermen, poisoners (printed as "prisoner" here), informers, those who live off a wife, arsonists, false friends, soothsayers, village priests and sellers of soma.'
    ],
    ["Vaitarani", "For destroying a beehive or a village."],
    [
      "Krishna",
      "For causing impotence, crossing others' boundaries, being impure, or living by magic rites."
    ],
    [
      "Asipatravana",
      "For cutting down trees without need. The leaves of this forest are swords."
    ],
    [
      "Vahnijvala",
      "For shepherds, deer hunters, and those who fire unbaked pots."
    ],
    ["Sandansha", "For breaking a vow or the rules of one's order."],
    [
      "Shvabhojana",
      "For students who sleep by day, and those who are taught by their own children."
    ],
    [
      "Thousands more hells",
      "These and countless others punish every act, word or thought against one's duty."
    ],
    [
      "Heaven and hell in view",
      "The gods look down on those in hell, who hang head down and see the gods above."
    ],
    [
      "Climbing back to life",
      "After hell, beings are born in order as plants, worms, water creatures, birds, animals, people, holy people and gods, until they are freed."
    ],
    [
      "Remembering Hari",
      "There are penances for every sin, but the best is to remember Hari, morning, noon, evening or night. It destroys the sin at once."
    ],
    [
      "What heaven and hell are",
      "What pleases the mind is heaven and what hurts it is hell. The same thing can bring joy, then pain."
    ]
  )
].flat();

export const VISHNU_PURANA = being(
  "vishnu-purana",
  "Vishnu Purana",
  "🪷",
  "Kings to come, the Kali age, Kalki, and the end of the world.",
  "The sage Parashara tells Maitreya what lies ahead. This lists what the book says about the future and life after death, in our own words, with book and section. Historians think the kings were written in after they ruled. The views on caste and women are those of the text. Other editions number and spell things differently.",
  RECORDS,
  "Visnu Purana, Kali Yuga, Kalki, Manvantara, Pralaya, Naraka"
);
