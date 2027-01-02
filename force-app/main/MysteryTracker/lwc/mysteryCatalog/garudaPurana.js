/**
 * Everything the Garuda Purana says about what is to come, in our own words,
 * from the full translation in the Ancient Indian Tradition and Mythology
 * series (book, chapter) and the separate Saroddhara, read at funerals.
 */
import { UNDATED, being, from, passages } from "./record";

const full = (part, id) => (chapter) =>
  from(
    `Garuda Purana ${chapter}, Motilal Banarsidass translation, part ${part}`,
    `https://archive.org/details/${id}`
  );
const part1 = full(1, "dli.bengal.10689.20541");
const part2 = full(2, "dli.bengal.10689.21508");
const part3 = full(3, "dli.bengal.10689.12942");
const saroddhara = (chapter) =>
  from(
    `Garuda Purana Saroddhara ${chapter}, translated by Wood and Subrahmanyam, 1911`,
    "https://archive.org/details/the-garuda-purana-ernest-wood-s.-v.-subrahmanyam"
  );

const EARTH = ["The whole earth"];
const WORLDS = ["The three worlds"];
const YAMA = ["The realm of Yama"];
const ROAD = ["The road to Yama"];
const BIRTH = ["A later life on earth"];
const HASTINAPUR = ["Hastinapur", 29.16, 78.02];
const AYODHYA = ["Ayodhya", 26.8, 82.2];
const RAJGIR = ["Rajgir, Magadha", 25.03, 85.42];

const incarnations = part1("I.1");
const avatars3 = part3("III.16, note");
const manus = part1("I.87");
const parashara = part1("I.107");
const stars = part1("I.59-62");
const bodies = part1("I.63-65");
const breath = part1("I.67");
const maxims = part1("I.115");
const kings = part1("I.141");
const kali = part2("I.223");
const dissolution = part2("I.224");
const rebirth = part2("I.225");
const hells = part2("II.3");
const ghosts = part2("II.20");
const dreams = part3("II.23");
const lifespan = part3("II.24");
const signs = part3("II.46");
const s1 = saroddhara("1");
const s2 = saroddhara("2");
const s3 = saroddhara("3");
const s4 = saroddhara("4");
const s5 = saroddhara("5");
const s6 = saroddhara("6");
const s14 = saroddhara("14");

const RECORDS = [
  // I.141: the kings
  kings(
    -900,
    "No date in the text",
    HASTINAPUR,
    "myth",
    "The future Pauravas",
    "From Shatanika, grandson of Parikshit, the kings are named down to Kshemaka. After him come Shudra kings."
  ),
  kings(
    -700,
    "No date in the text",
    RAJGIR,
    "myth",
    "The future kings of Magadha",
    "From Jarasandha and Sahadeva the line of Brihadratha is named down to Ripunjaya."
  ),
  kings(
    -500,
    "No date in the text",
    AYODHYA,
    "myth",
    "The future Ikshvakus",
    "From Brihadbala the line is named down to Sumitra. It includes Shakya, Shuddhodana and Prasenajit's house, names also known from the life of the Buddha."
  ),
  kings(
    -345,
    "No date in the text",
    ["India"],
    "myth",
    "Then only wicked kings",
    "After these lines the rulers will be men of impious deeds. The book adds that all these kings are gone, so avoid sin."
  ),
  incarnations(
    -500,
    "About the fifth century BCE in history",
    ["Kikata (Bihar)", 24.7, 84.99],
    "matched",
    "Vishnu born as the Buddha",
    "At the start of the Kali age he will be born in Kikata as the Buddha, son of Jina, to mislead the demons. That is the Hindu text's view, not that of Buddhists."
  ),

  // I.223, 107, 115: the Kali age
  ...passages(
    kali,
    UNDATED,
    "Kali age",
    EARTH,
    "myth",
    [
      "Virtue stands on one foot",
      "When Krishna has lifted the earth's burden, virtue will keep only one of its four feet."
    ],
    [
      "Vicious and pitiless people",
      "People will turn wicked and cruel, as darkness rules the mind."
    ],
    [
      "How to know the age",
      "When lies, sloth, sleep, violence, grief, delusion, fear and misery rule, that is the Kali age."
    ],
    ["Lust and harsh words", "People will be lustful and will speak roughly."],
    [
      "Robbers everywhere",
      "Thieves will overrun the land and be taken for holy men."
    ],
    ["Vedas spoiled", "False teachers will twist the meaning of the Vedas."],
    [
      "Kings beg from subjects",
      "Rulers will live by asking their people for money."
    ],
    ["Ruled by sex and stomach", "Desire and appetite will govern people."],
    [
      "Students without vows",
      "Religious students will be impure and keep no rules."
    ],
    ["Monks with households", "Mendicants will become family men."],
    [
      "Hermits move to villages",
      "Ascetics will leave the forest, and trustees will covet the money left with them."
    ],
    [
      "Short people, large appetites",
      "People will be small but eat a great deal."
    ],
    [
      "Servants desert masters",
      "Servants will walk out on those they serve, and hermits on their vows."
    ],
    [
      "Caste roles exchanged",
      "Shudras will accept religious gifts and Vaishyas will turn to penance. This is the text's own view of caste."
    ],
    [
      "All look like ghouls",
      "Unhappy and unwashed, people will look like pishachas. They will feed fire, gods and guests with ill-gotten food."
    ],
    ["Ancestors forgotten", "No one will offer water to the dead."],
    [
      "Men devoted to women",
      "Men will be ruled by their wives and live as Shudras, the text says."
    ],
    [
      "Women with many children",
      "They will have many children and little luck. Scolded, they will scratch their heads and refuse to obey. This is the text's own view of women."
    ],
    [
      "Vishnu not worshipped",
      "Led by heretics, people will stop worshipping him."
    ],
    [
      "The one great virtue",
      "Singing of Krishna sets a person free. In other ages it took meditation, sacrifice or service."
    ]
  ),
  ...passages(
    parashara,
    UNDATED,
    "Kali age",
    EARTH,
    "myth",
    [
      "Giving is the chief virtue",
      "In this age charity counts most. Other virtues leave people."
    ],
    ["Curses take a year", "A curse will work only after a year."],
    [
      "True priests and sages are rare",
      "Few Brahmins will keep all the rites, and few sages will be found."
    ]
  ),
  ...passages(
    maxims,
    UNDATED,
    "Kali age",
    EARTH,
    "myth",
    [
      "Truth in exile",
      "Virtue has renounced the world, penance has gone travelling, truth lives abroad and the earth is barren. People cheat, priests are greedy, women fickle, and low men rise high."
    ],
    [
      "Happy are the dead",
      "Lucky are those who do not live to see their family ruined, their land lost and their children in vice."
    ]
  ),
  part2("I.230")(
    UNDATED,
    "Kali age",
    EARTH,
    "myth",
    "Kali cannot touch a mind fixed on God",
    "For one who keeps Govinda in mind, the Kali age becomes the golden age. Without him, even the golden age becomes Kali."
  ),
  ...passages(
    lifespan,
    UNDATED,
    "Kali age",
    EARTH,
    "myth",
    [
      "Hardly anyone reaches a hundred",
      "The Vedas promise a hundred years, but in this age sin cuts life short."
    ],
    [
      "What shortens life",
      "Neglect of study and custom, idleness, eating in any house, adultery, impurity, lies, deceit and lack of faith."
    ],
    [
      "Bad kings die early",
      "So does a ruler who is cruel, foolish or wicked, or who troubles his people."
    ],
    [
      "Death in childhood",
      "Up to the age of five even a small sin, from a past life, can bring death. After that only great sins do."
    ]
  ),

  // II.20 and 23: ghosts
  ...passages(
    ghosts,
    UNDATED,
    "Kali age",
    EARTH,
    "myth",
    [
      "Many become ghosts",
      "From the Satya age to the end of the Dvapara no one became a ghost. In the Kali age liars and unbelievers will."
    ],
    [
      "Ghosts harm their own family",
      "Those who loved their people in life turn hostile to them in death."
    ],
    [
      "Signs in the family",
      "Childlessness, children who die young, lost cattle and money, and one unhappy child among many are blamed on ghosts."
    ],
    [
      "Signs in daily life",
      "So are sudden changes of nature, family quarrels, loss of work, greed, failed crops in good rain, taxes, fire, theft and disease that will not heal."
    ],
    [
      "Signs in faith",
      "So are loss of faith in scripture, abuse of gods and teachers, careless rites for the dead, and sin on pilgrimage."
    ],
    [
      "Who is safe",
      "Those who are devout, feed guests, and speak truth kindly are not troubled."
    ]
  ),
  ...passages(
    dreams,
    UNDATED,
    "In dreams",
    EARTH,
    "myth",
    [
      "Animals in a dream",
      "A horse, elephant or bull, a man with a twisted face, or waking on the wrong side of the bed means a ghost is at work."
    ],
    [
      "Chains and hungry ancestors",
      "Being chained, or dead relatives asking for food, is a sign from a ghost."
    ],
    [
      "Food snatched away",
      "So is having food taken while eating, drinking in thirst, riding a bull, flying up, or reaching a holy place hungry."
    ],
    [
      "A living relative seen dead",
      "Seeing wife, husband, son or kin as dead, or family and cattle leaving home, is also its work."
    ],
    [
      "How to end it",
      "Bathe, pour water at a fig tree, give black grain, worship, and offer gifts to a scholar. Food offered to the dead wards off coming distress."
    ]
  ),

  // I.59-67: fortune telling
  ...passages(
    stars,
    UNDATED,
    "Any time",
    EARTH,
    "myth",
    [
      "Stars that kill travellers",
      "A journey begun under Vishakha, the three Uttaras, Magha, Ardra, Bharani, Ashlesha or Krittika ends in death."
    ],
    [
      "Good and bad planet periods",
      "The Moon, Mercury, Jupiter and Venus bring wealth, joy and kingdoms. The Sun, Mars, Saturn and Rahu bring grief, sickness and the fall of kings."
    ],
    [
      "Lucky signs on setting out",
      "Deer, snake, monkey, cat, dog, boar, birds or a mongoose on the right, or a Brahmin girl, a conch, or a full water pot."
    ],
    [
      "Unlucky signs on setting out",
      "Cotton, medicine, oil, hot coals, a woman with loose hair, red garlands or a naked person."
    ],
    [
      "What a hiccup foretells",
      "From the east, great gain; south-east or south-west, sorrow; south, loss; west, a feast; north-west, money; north, a quarrel; north-east, death."
    ],
    [
      "The birth star on the body",
      "Counted on a figure of the sun: on the feet, early death; knees, foreign travel; navel, contentment; heart, greatness; hands, a thief; shoulders, wealth; head, silk clothes."
    ],
    [
      "The moon's place from the birth sign",
      "Third, royal honour; fourth, quarrels; sixth, wealth; eighth, danger to life; tenth and eleventh, success; twelfth, death."
    ],
    [
      "A woman's rising sign",
      "The text gives each sign a fate, such as few children for Leo, beauty for Virgo and Libra, harsh speech for Scorpio, good luck for Sagittarius and renunciation for Pisces."
    ]
  ),
  ...passages(
    bodies,
    UNDATED,
    "Any time",
    EARTH,
    "myth",
    [
      "Feet of a king",
      "Soft, dry soles like a lotus, close toes, copper nails and an arch like a tortoise mean a throne. Rough, flat, dry feet mean poverty."
    ],
    [
      "Hairs in each pore",
      "One means a king or great man, two a scholar, three a poor man."
    ],
    [
      "Lines on the forehead",
      "Three lines to the ears mean a hundred years, two seventy, and one only twenty. Broken lines mean an early death. Another chapter counts them differently."
    ],
    [
      "The line of life",
      "Reaching between the middle and index fingers, it means a hundred years. Reaching only the middle finger, sixty."
    ],
    ["A trident on the brow", "Children, wealth and a hundred years of life."],
    [
      "Eyes, brows and head",
      "Dark eyes mean good luck, blue-lotus eyes learning, pitiful eyes poverty. Long separate brows mean wealth, and a head like an umbrella riches or a throne."
    ],
    [
      "Marks of a queen",
      "A goad, wheel, fish, lotus, banner, conch or fort wall in a woman's palm or sole means she will marry a king, even from a poor home."
    ],
    [
      "Signs of an unhappy wife",
      "Uneven hair, round eyes, many lines, heavy steps, or toes that do not touch the ground are said to mean grief or widowhood. This is the text's own view of women."
    ],
    [
      "Other parts of the body",
      "The same chapters read fate from every part of men's and women's bodies, private parts included."
    ]
  ),
  ...passages(
    breath,
    UNDATED,
    "Any time",
    EARTH,
    "myth",
    [
      "Left breath, right breath",
      "Breath in the left nostril favours journeys, trade and peace. The right favours battle, meals and harsh deeds. Both at once mean that work fails, and death."
    ],
    [
      "Answers from the breath",
      "A question about gain, victory or life is answered by the nostril in use and the side the asker stands on."
    ]
  ),

  // I.1: Kalki, I.87: Manus
  incarnations(
    UNDATED,
    "End of the Kali age",
    EARTH,
    "awaited",
    "Kalki is born",
    "When all kings are nearly gone, the lord of the world will be born as Kalki, son of Vishnuyashas."
  ),
  avatars3(
    UNDATED,
    "End of the Kali age",
    EARTH,
    "awaited",
    "Kalki restores order",
    "The translators explain that he will destroy the lawless and restore the four castes and four stages of life as the Krita age begins."
  ),
  ...passages(
    manus,
    UNDATED,
    "Ages of the future Manus",
    EARTH,
    "awaited",
    [
      "Eighth Manu: Savarni",
      "His nine sons include Vijaya, Arvavira and Nirdeha. The sages are Ashvatthama, Kripa, Vyasa, Galava, Diptimat, Rishyashringa and Rama."
    ],
    [
      "Bali becomes Indra",
      "Virochana's son Bali, who gave Vishnu his three steps, will be king of the gods. Then he will give up the post and be freed."
    ],
    [
      "Ninth Manu: Daksha-Savarni",
      "His sons include Dhrishtaketu, Diptiketu and Panchahasta. The demon Kalaksha will be the enemy, killed by Padmanabha."
    ],
    [
      "Tenth Manu: son of Dharma",
      "His sons include Sukshetra and Uttamaujas. Shanti will be Indra. Hari will kill the demon Bali with his mace."
    ],
    [
      "Eleventh Manu: son of Rudra",
      "His sons include Sarvatraga and Susharman. Vrisha will be Indra. The demon Dashagriva will be killed by Vishnu in the form of Shri."
    ],
    [
      "Twelfth Manu: son of Daksha",
      "His sons include Devavan and Upadeva. Ritadhaman will be Indra. Hari, as a eunuch, will kill the demon Taraka."
    ],
    [
      "Thirteenth Manu: Rauchya",
      "His sons include Chitrasena and Vichitra. Divaspati will be Indra. Vishnu, as a peacock, will kill the demon Tvashtibha."
    ],
    [
      "Fourteenth Manu: Bhautya",
      "His sons include Uru and Gabhira. Shuchi will be Indra. Hari himself will kill the demon Mahadaitya."
    ],
    [
      "Vishnu comes as Vyasa",
      "Though one, he will take the form of Vyasa and arrange the books of knowledge."
    ]
  ),

  // I.224: dissolution
  ...passages(
    dissolution,
    UNDATED,
    "End of the Kalpa",
    WORLDS,
    "awaited",
    [
      "A hundred years without rain",
      "After a thousand cycles of four ages a drought begins."
    ],
    [
      "Seven suns",
      "Seven fierce suns drink every drop and wither the three worlds. Vishnu, as Rudra, burns the underworlds too."
    ],
    [
      "A hundred years of rain",
      "Clouds from his mouth pour down until the world is one ocean and every being is gone."
    ],
    [
      "Sleep on the serpent Ananta",
      "He sleeps a thousand years on Ananta, then creates again."
    ]
  ),
  ...passages(
    dissolution,
    UNDATED,
    "End of Brahma's life",
    WORLDS,
    "awaited",
    [
      "Brahma himself is absorbed",
      "When Brahma's hundred years are over, Hari takes him and the universe into himself."
    ],
    [
      "The cosmic egg bursts",
      "Filled with a hundred years of rain, the egg of the world breaks and melts in the water."
    ],
    [
      "Element into element",
      "Earth goes into water, water into fire, fire into wind, wind into space, then into mind, nature and the eternal spirit."
    ],
    [
      "Creation starts again",
      "Hari sleeps a hundred years, and at the new day makes everything again in the same order."
    ]
  ),

  // Saroddhara 1-2: dying and the road
  ...passages(
    s1,
    UNDATED,
    "At death",
    ["Every person"],
    "myth",
    [
      "All the worlds seen as one",
      "In the last moment comes a divine vision, and the dying can no longer speak."
    ],
    [
      "A hundred scorpions",
      "As breath leaves, a moment feels like an age, with pain like a hundred scorpion stings."
    ],
    [
      "Two messengers of Yama",
      "For the sinful come two terrifying figures, black as crows, hair on end, with nooses and rods."
    ],
    [
      "A soul the size of a thumb",
      "The soul is pulled from the body while it looks back at it, and is put in a body made to suffer."
    ]
  ),
  ...passages(
    s1,
    UNDATED,
    "First days after death",
    ROAD,
    "myth",
    [
      "A first look at hell",
      "The soul is rushed to Yama, shown the torments, and brought back home."
    ],
    [
      "Ten days make a body",
      "Rice balls offered each day build a new body: head, neck and shoulders, heart, back, navel, hips, thighs, knees and feet. On the tenth day come hunger and thirst."
    ],
    [
      "If nothing is offered",
      "Without these gifts the dead wander in misery in an empty forest until the end of the age."
    ],
    [
      "The thirteenth day",
      "Bound like a captured monkey, the soul sets out alone."
    ],
    [
      "86,000 yojanas",
      "That is the length of the road. The dead cover 247 yojanas each day and night."
    ]
  ),
  ...passages(
    s2,
    UNDATED,
    "First year after death",
    ROAD,
    "myth",
    [
      "No shade, food or water",
      "Twelve suns burn overhead. Cold winds, thorns, snakes, lions, dogs, scorpions and fire meet the sinful."
    ],
    [
      "The forest of sword leaves",
      "Two thousand yojanas wide, full of crows, owls, vultures, bees and fire, its leaves cut whoever passes."
    ],
    [
      "Pits, razors and storms",
      "There are hidden wells, cliffs, spear points, leeches, hot sand, and rain of coals, stones, blood, weapons and boiling water."
    ],
    [
      "The river Vaitarani",
      "A hundred yojanas of pus and blood with banks of bone. It boils when a sinner comes near, and is full of crocodiles and sharp-beaked birds."
    ],
    [
      "Dragged and laden",
      "The sinful are pulled by nooses through nose and ears, carry loads of iron, and are beaten with hammers."
    ],
    [
      "The soul's regret",
      "It mourns: I gave nothing, dug no wells, fed no cow, served no one. A wife mourns that she did not obey or follow her husband into the fire. That is the text's own view."
    ],
    [
      "Where is your money now?",
      "Yama's servants mock: where are your wealth, children and friends? You knew a traveller needs provisions."
    ],
    [
      "Day 18: Saumya",
      "The first city, with the river Pushpabhadra and a fig tree. The soul rests and remembers its family."
    ],
    [
      "Sauripura",
      "King Jangama, who looks like Death, rules here. The soul eats what was given after three fortnights."
    ],
    ["Month 2: Nagendrabhavana", "A city of frightening forests."],
    [
      "Month 3: Gandharva city",
      "The soul eats the third month's offering and moves on."
    ],
    ["Month 4: Shailagama", "Stones rain on the dead."],
    [
      "Month 5: Krauncha, then Krurapura",
      "The soul eats the fifth month's offering, and the one before the half year."
    ],
    [
      "Chitrabhavana and the ferry",
      "King Vichitra, Yama's younger brother, rules here. Boatmen offer to cross the Vaitarani, but only for those who gave a cow."
    ],
    [
      "Hooked like a fish",
      "Those who gave nothing are carried across with a skewer through the lips."
    ],
    ["Month 7: Bahvapada", "The soul enjoys what its children gave."],
    ["Month 8: Duhkhada", "The city of pain, reached through the air."],
    ["Month 9: Nanakranda", "A city of many people crying."],
    [
      "Month 10: Sutaptabhavana",
      "The burning city. Even offerings bring no joy."
    ],
    [
      "Month 11: Raudra, then Payovarshana",
      "In the second, clouds pour misery on the dead."
    ],
    [
      "Year's end: Shitadhya",
      "Its cold is a hundred times that of the Himalayas. The soul looks for any relative who might help."
    ],
    [
      "Bahubhiti",
      "Near Yama's city the soul drops its hand-sized body and takes one made for its deeds."
    ]
  ),

  // Saroddhara 3 and 14: judgment
  ...passages(
    s3,
    UNDATED,
    "One year after death",
    YAMA,
    "myth",
    [
      "The doorkeeper Dharmadhvaja",
      "He reports each arrival to Chitragupta, who tells the King of Justice."
    ],
    [
      "The Shravanas heard everything",
      "These sons of Brahma, and their wives for women, see and hear from afar all that is said, done or thought."
    ],
    [
      "Who bears witness",
      "Sun, moon, fire, wind, sky, earth, water, the heart, day, night, both twilights and Justice all know a person's deeds."
    ],
    [
      "Yama as sinners see him",
      "Huge, on a buffalo, black as soot, thirty-two arms full of weapons, eyes like wells, fangs and red eyes."
    ],
    [
      "Chitragupta speaks",
      "Why did you do this? You sinned with joy, so suffer. Yama treats fool and scholar, beggar and rich, weak and strong alike."
    ],
    [
      "The burning tree",
      "Five yojanas wide, it glows like fire. Sinners hang on it head down and are beaten."
    ],
    [
      "You gave not even a mouthful",
      "The servants remind them they fed no dog, crow, guest or ancestor. Only Hari forgives, they say; we punish as ordered."
    ],
    [
      "The punishments",
      "Some are sawn, axed, pierced, pressed like sugar cane, smelted like ore, boiled in butter or oil, trampled by elephants, or thrown into pits of worms."
    ],
    [
      "Creditors at the gate",
      "Those once cheated cry for their money, and flesh is torn from the debtor to pay them."
    ],
    [
      "8.4 million hells",
      "Of these, twenty-one are the worst: Tamisra, Lohashanku, Maharaurava, Shalmali, Raurava, Kudmala, Kalasutra, Putimrittika, Sanghata, Lohitoda, Savisha, Sampratapana, Mahaniraya, Kakola, Sanjivana, Mahapatha, Avichi, Andhatamisra, Kumbhipaka, Sampratapana and Tapana."
    ],
    [
      "Andhatamisra",
      "The place of deepest darkness, for those who fed their family only by wrong."
    ],
    [
      "Back, made clean",
      "After every torment in its order, the soul returns to earth purified."
    ]
  ),
  ...passages(
    s14,
    UNDATED,
    "After death",
    YAMA,
    "myth",
    [
      "The city of Justice",
      "A thousand yojanas wide, built of diamond, with four gates. No god or demon can break in."
    ],
    [
      "Chitragupta's house",
      "Here he weighs every life and never errs. Around it live Fever, Smallpox, Jaundice, Headache, Dysentery and other diseases."
    ],
    [
      "The hall of the good",
      "A hall without heat, cold, grief, age or hunger, where trees give any fruit wished for."
    ],
    [
      "The court",
      "Sages, ancestors and kings such as Manu, Nala, Bharata and Shantanu sit there. There is no favour, lie or envy."
    ],
    [
      "The eastern gate",
      "For sages, devotees of Shiva, those who shelter others, comfort the sad, honour their parents, and give land, homes, cows or learning."
    ],
    [
      "The northern gate",
      "For Veda scholars, hosts of guests, worshippers of Durga and the Sun, and those who die for right, at Kashi, or saving cattle."
    ],
    [
      "The western gate",
      "For devotees of Vishnu, the faithful in marriage, the celibate, the calm, and those who wish well to all beings."
    ],
    ["The southern gate", "Only the sinful use it. They never see the hall."],
    [
      "Yama as the good see him",
      "He rises, welcomes them, washes their feet and honours them, with conch, discus, mace and sword in four gentle hands."
    ],
    [
      "Heaven, then a good birth",
      "After ages of joy they are born again wealthy, wise and learned, and can rise to the highest state."
    ]
  ),

  // II.3: the seven great hells and the rest
  ...passages(
    hells,
    UNDATED,
    "After death",
    YAMA,
    "myth",
    [
      "Raurava",
      "For liars and false witnesses. Two thousand yojanas of burning coal, where each step burns."
    ],
    [
      "Maharaurava",
      "For sins done with ill intent. The ground is hot copper, and crows, ants and scorpions bite the bound sinner."
    ],
    [
      "Atishita",
      "The very cold hell, for hoarders. They cling together in dark and ice and eat marrow and blood."
    ],
    [
      "Nikrintana",
      "Sinners spin on potter's wheels and are cut into a hundred pieces, then made whole again, for thousands of years."
    ],
    [
      "Apratishtha",
      "For those who made others suffer. They turn without rest on wheels, tied like pots on a water wheel."
    ],
    [
      "Asipatravana",
      "For those who lived without piety and the hot-tempered. A cool forest whose leaves fall as blades, where dogs wait."
    ],
    [
      "Taptakumbha",
      "Jars of boiling oil and iron filings. Vultures pull sinners out and drop them back."
    ],
    ["Sent to Rodha", "For killing a cow or an unborn child, or for arson."],
    ["Sent to Sukara", "For killing a Brahmin, drinking, or stealing gold."],
    ["Sent to Tala", "For killing a warrior or a Vaishya."],
    [
      "Sent to Taptakumbha",
      "For killing a Brahmin, adultery with a teacher's wife, incest with a sister, a soldier's lies, selling drink, or deserting a devotee."
    ],
    [
      "Sent to Mahajvala",
      "For incest with a daughter or daughter-in-law, or selling or blaming the Vedas."
    ],
    [
      "Sent to Shabala",
      "For insulting a teacher or going with an unfit woman."
    ],
    ["Sent to Vimohana", "For breaking the rules of war."],
    ["Sent to Krimibhaksha", "For doing unwelcome harm."],
    ["Sent to Lalabhaksha", "For dishonouring gods and Brahmins."],
    [
      "Sent to Vishasana",
      "For a potter who digs pits, a doctor who betrays trust, one who sets fire to parks, and a Brahmin who takes forbidden gifts."
    ],
    ["Sent to Adhomukha", "For a warrior without courage."],
    [
      "Sent to Puyavaha",
      "For selling milk, drink, meat, scent or sesame, cutting wood, or catching and eating birds, pigs, deer and goats."
    ],
    [
      "Sent to Rudhirandha",
      "For buffalo dealers, jugglers, actors, bird hunters, arsonists, poisoners, pimps, drunkards, meat-eaters and killers of animals."
    ],
    ["Sent to Vidbhuj", "For poisoning guests at a meal."],
    ["Sent to Vaitarani", "For drinking alcohol."],
    ["Sent to Mutra", "For calling others names."],
    ["Sent to Agnijvala", "For hunting deer. Crows eat them there."],
    [
      "Sent to Sandansha",
      "For breaking a vow during a sacrifice, or a student's loss of celibacy."
    ],
    [
      "Sent to Abhojana",
      "For fathers who take lessons or orders from their sons."
    ],
    [
      "A day like a hundred years",
      "One day in hell equals a hundred years on earth."
    ],
    [
      "Heaven in sight",
      "Sinners look up at the gods, and the gods look down at the hells."
    ],
    [
      "Born again after hell",
      "As worm, fly, elephant, cow, ass, horse or buffalo, then as a hunchback, a dwarf or an outcaste, rising by degrees to Brahmin or god."
    ],
    [
      "The way of the good",
      "Gandharvas come singing, and flying chariots carry the good to heaven. When their merit is spent they are born to kings and nobles."
    ]
  ),

  // Saroddhara 4: who goes to hell
  ...passages(
    s4,
    UNDATED,
    "After death",
    YAMA,
    "myth",
    [
      "Who takes the southern road",
      "Murderers, poisoners, thieves of temple, teacher, women's or children's goods, those who do not repay debts, betray trust, mock the good or the scriptures, or enjoy others' pain."
    ],
    [
      "Who falls into the Vaitarani",
      "Those who shame parents and teachers, leave a good wife, slander the virtuous, break promises, take back gifts, move field boundaries or plough up pastures."
    ],
    [
      "The river, by caste",
      "Also Brahmins who sell drink or eat meat, and Shudras who study the Vedas or wear the thread. This is the text's own view of caste."
    ],
    [
      "Who is beaten at the silk-cotton tree",
      "False witnesses, cheats, those who cut down great trees and groves, and a woman who despises her husband."
    ],
    [
      "Destroyers of wells and homes",
      "Those who ruin wells, ponds, shrines or houses go to hell."
    ],
    [
      "Those who eat first",
      "So do those who eat before wife, children, servants, guests, ancestors and gods."
    ],
    ["Those who block roads", "With posts, stones, timber or thorns."],
    [
      "Those who do not worship",
      "Who ignore Shiva, Hari, Surya, Ganesha, the wise and good teachers."
    ],
    [
      "Those who love quarrels",
      "Who set Brahmins at odds or enjoy cow-fights."
    ],
    [
      "Those who foul water, fire and roads",
      "Who throw body waste in fire, water, gardens, roads or cow sheds."
    ],
    ["Makers and sellers of weapons", "Swords, bows and arrows."],
    [
      "Dealers in hides, hair and poison",
      "Vaishyas who sell skins, women who sell their hair, and sellers of poison."
    ],
    [
      "Those without mercy",
      "Who do not pity the helpless, hate the good, or punish the guiltless."
    ],
    [
      "Those who turn guests away",
      "When food is cooked and guests have come in hope."
    ],
    ["Those cruel to creatures", "Who suspect, hurt and deceive all beings."],
    ["Those who break vows", "Who take up a discipline and throw it away."],
    ["Those who betray friends", "Who cut friendship short and destroy hopes."],
    [
      "Forbidden times and places",
      "Those who have relations on holy days, by day, in water, during a wife's period, or by force of malice at conception."
    ],
    [
      "Those who stop weddings and pilgrims",
      "Who disturb marriages, processions or pilgrim bands. From their hell there is no return."
    ],
    [
      "Arsonists",
      "Who burn a house, village or wood are baked in pits of fire, sent for shade to the sword forest, and given boiling oil to drink."
    ],
    [
      "Born again from the bottom",
      "From hell they return as trees, grass, rocks, insects, birds, fish and animals, 8.4 million kinds of birth, and at last as poor and sick people."
    ]
  ),

  // Saroddhara 5: what each sin becomes
  ...passages(
    s5,
    UNDATED,
    "Next birth",
    BIRTH,
    "myth",
    [
      "Killing a Brahmin",
      "Born with consumption. Also as an ass, camel or buffalo."
    ],
    ["Killing a cow", "Born hunchbacked and weak-minded."],
    ["Killing a girl", "Born with leprosy."],
    ["Killing a woman or an unborn child", "Born diseased, in a wild tribe."],
    [
      "Adultery",
      "Born impotent. With a teacher's wife, with diseased skin, then as grass and bushes."
    ],
    [
      "Eating meat",
      "Born very red. Those who eat others' flesh are born sick."
    ],
    ["Drinking", "Born with black teeth, then as a wolf, dog or jackal."],
    ["Eating what is forbidden", "Born with a swollen belly."],
    ["Eating sweets alone", "Born with a swollen neck."],
    ["Giving impure food at a funeral rite", "Born a spotted leper."],
    [
      "Insulting a teacher",
      "Born with epilepsy. One who spits at him becomes a ghost in a waterless waste."
    ],
    ["Despising the Vedas", "Born with jaundice."],
    ["False witness", "Born dumb."],
    ["Spoiling a shared meal", "Born one-eyed."],
    ["Stopping a marriage", "Born without lips."],
    ["Stealing a book", "Born blind."],
    ["Kicking a cow or a Brahmin", "Born lame."],
    ["Lying, and listening to lies", "Born a stammerer, and born deaf."],
    ["Poisoning", "Born insane."],
    ["Arson", "Born bald."],
    ["Selling meat", "Born unlucky."],
    ["Stealing jewels", "Born in a low caste."],
    ["Stealing gold", "Born with bad nails, then as worm, insect and bird."],
    ["Stealing metal", "Born poor."],
    ["Stealing food", "Born a rat."],
    ["Stealing grain", "Born a locust."],
    ["Stealing water", "Born a chataka bird, which drinks only rain."],
    ["Stealing poison", "Born a scorpion."],
    ["Stealing vegetables", "Born a peacock."],
    ["Stealing perfume", "Born a musk-rat."],
    ["Stealing honey", "Born a gadfly."],
    ["Stealing meat", "Born a vulture."],
    ["Stealing salt", "Born an ant."],
    ["Stealing betel, fruit or flowers", "Born a forest monkey."],
    ["Stealing shoes, grass or cotton", "Born a sheep."],
    ["Violence, robbery and hunting", "Born a goat in a butcher's house."],
    ["Dying by poison", "Born a black snake on a mountain."],
    ["An unrestrained nature", "Born an elephant in a lonely forest."],
    ["Eating without offering", "Born a tiger in a lonely forest."],
    ["False piety", "A Brahmin wicked within is born a crane."],
    ["Sacrificing for the unfit", "Born a village pig; for too many, an ass."],
    ["Eating without grace", "Born a crow."],
    ["Keeping knowledge back", "Born a bull."],
    ["A pupil who does not serve", "Born an ass or a cow."],
    ["Breaking a promised gift", "Born a jackal."],
    ["Turning guests away", "Born a howling fire-faced demon."],
    ["Deceiving a friend", "Born a mountain vulture."],
    ["Cheating in trade", "Born an owl."],
    ["Speaking ill of caste and order", "Born a wood pigeon."],
    [
      "Destroying hope and love, or leaving a wife",
      "Born a ruddy goose for a long time."
    ],
    [
      "Hating parents, quarrelling with brothers and sisters",
      "Dies in the womb for a thousand births."
    ],
    [
      "A wife who abuses her in-laws",
      "Born a leech. One who scolds her husband is born a louse."
    ],
    [
      "A wife who leaves for another man",
      "Born a flying fox, house lizard or snake."
    ],
    ["Relations within the family", "Born a hyena, a porcupine, then a bear."],
    ["Relations with a holy woman", "Born a desert demon."],
    ["Abusing a girl", "Born a great snake."],
    [
      "Coveting a teacher's, king's or friend's wife",
      "Born a chameleon, a corrupt man, or a donkey."
    ],
    [
      "Sexual sins by the text's rules",
      "What it calls unnatural vice leads to birth as a pig, a Shudra wife to birth as a bull, and lust to birth as a horse. These are the text's own views."
    ],
    ["Living off funeral food", "Born a dog."],
    ["Worship for money", "Born from a hen."],
    [
      "Stealing a wife, a deposit or a Brahmin's goods",
      "Born a Brahmin demon. Such goods ruin a family for seven generations."
    ],
    [
      "Passing over a learned Brahmin",
      "Born blind and poor, a beggar and not a giver."
    ],
    [
      "Taking back given land",
      "Sixty thousand years as a worm in filth, or hell until the flood."
    ],
    [
      "Robbing one's own gift",
      "Born a lame dog. One who takes a Brahmin's living becomes an ape, a dog and a monkey."
    ],
    [
      "Never giving",
      "Born poor, so sins from want, goes to hell, and is born poor again."
    ],
    [
      "Nothing is lost",
      "No deed fades, even in millions of ages, until it is lived out."
    ]
  ),
  ...passages(
    s6,
    UNDATED,
    "Next birth",
    BIRTH,
    "myth",
    [
      "How a body grows",
      "A lump in one night, round by the fifth. Head in the first month, arms in the second, nails, hair and bones in the third. By the sixth it moves."
    ],
    [
      "The child prays in the womb",
      "It remembers hundreds of lives and begs Vishnu: if I get out, I will seek freedom."
    ],
    [
      "Memory lost at birth",
      "It is pushed out head first after ten months, and forgets."
    ],
    [
      "The same mistakes",
      "Youth brings bad company, desire, pride and quarrels. Old age and death follow, then hell again, unless one breaks the circle."
    ]
  ),

  // I.225 and II.46: rebirths in the other chapters
  ...passages(
    rebirth,
    UNDATED,
    "Next birth",
    BIRTH,
    "myth",
    [
      "Twelve days to Yama",
      "In twelve days the dead reach Yama. The good go to heaven, the sinful to hell, and then to a new womb."
    ],
    [
      "Taking gifts from the fallen",
      "Born in a low state. A beggar is born a worm."
    ],
    [
      "Cheating a teacher",
      "Born a dog, even for only coveting his wife or wealth."
    ],
    ["Dishonouring friends", "Born an ass."],
    ["Troubling parents", "Born a tortoise."],
    ["A servant who deceives his master", "Born a monkey."],
    ["Keeping trust money", "Hell, then born a worm."],
    ["Envy", "Hell, then born a demon."],
    ["Breaking trust", "Born a fish."],
    ["Hoarding barley", "Born a mouse."],
    ["Forcing another's wife", "Born a fierce wolf."],
    ["A brother's wife", "Born a cuckoo. With a teacher's wife, a pig."],
    ["Hindering gift, sacrifice or wedding", "Born a worm."],
    ["Eating before gods and ancestors", "Hell, then born a crow."],
    ["Insulting an elder brother", "Born a crane."],
    [
      "A Shudra with a Brahmin woman",
      "Born a worm, or a termite if there is a child. This is the text's own view of caste."
    ],
    ["Ingratitude", "Born a germ, a worm, a locust and a scorpion in turn."],
    ["Attacking the unarmed", "Born a mule."],
    ["Killing women or children", "Born a worm."],
    ["Stealing cooked food or rice", "Born a fly, or a cat."],
    ["Stealing sesame, butter or fish", "Born a mouse, a mongoose, or a crow."],
    ["Stealing honey or cakes", "Born a gnat, or an ant."],
    ["Stealing timber or a gold cup", "Born a pigeon, or a worm."],
    ["Stealing cotton, fire or paint", "Born a crane, a stork, or a peacock."],
    ["Stealing red things or perfume", "Born a chakora bird, or a mole."],
    ["Stealing ornaments", "Born impotent."],
    [
      "Stealing wood, flowers or lac",
      "Born a grass worm, a poor beggar, or lame."
    ],
    [
      "Stealing greens or stored water",
      "Born a green pigeon, or a chataka bird."
    ],
    ["Taking another's house", "Raurava and the other hells, then rebirth."],
    ["Stealing grass, creepers, cows or gold", "Born a tree."]
  ),
  ...passages(
    signs,
    UNDATED,
    "Next birth",
    BIRTH,
    "myth",
    ["Eating uninvited", "Born a crow."],
    ["Eating without scruple", "Born a tiger in the wild."],
    ["Scolding without cause", "Born a cat."],
    ["Burning dry wood", "Born a glow-worm."],
    ["Teaching the unworthy", "Born a bull."],
    ["Giving stale food", "Born hunchbacked."],
    ["Malice", "Born blind."],
    ["Stealing fruit", "Born a monkey, or with goitre."],
    ["Taking food given unwillingly", "Born impotent."],
    ["Never thinking of the self", "Born a dull trader."],
    ["Stealing gold", "Born an alligator."],
    ["Blocking water", "Born a fish."],
    ["Selling what is forbidden", "Born with deformed eyes, or poor."],
    ["Deceiving a woman", "Born an owl."],
    ["Killing a snake", "Born a boar."],
    ["Slandering Brahmins", "Born a tortoise."],
    ["Living off idols", "Born an outcaste."],
    ["Kicking the sacred fire", "Born a cat."],
    ["Stealing scent or other goods", "Born foul-smelling, or a swallow."],
    ["Human again", "A person is born human when good and evil deeds balance."]
  )
].flat();

export const GARUDA_PURANA = being(
  "garuda-purana",
  "Garuda Purana",
  "🦅",
  "The road after death, the hells, rebirth, and the age to come.",
  "Vishnu answers the bird Garuda. This lists what the book says about the future and life after death, in our own words, with the chapter. It covers the full Purana and the Saroddhara, the version read at funerals. The views on caste, women and illness are those of the text. Other editions number and spell things differently.",
  RECORDS,
  "Garuda Puranam, Yama, Naraka, Vaitarani, Preta Khanda, Kalki, Chitragupta"
);
