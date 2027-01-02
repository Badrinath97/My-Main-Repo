/**
 * Everything the Brahma Purana says about what is to come, in our own words,
 * from the full translation in the Ancient Indian Tradition and Mythology
 * series. Numbers are chapters of that edition.
 */
import { UNDATED, being, from, passages } from "./record";

const part = (number, id) => (chapter) =>
  from(
    `Brahma Purana ${chapter}, Motilal Banarsidass translation, part ${number}`,
    `https://archive.org/details/${id}`
  );
const part1 = part(1, "dli.bengal.10689.20566");
const part2 = part(
  2,
  "brahma-purana-part-2-ancient-indian-tradition-and-mythology"
);
const part3 = part(
  3,
  "brahma-purana-part-3-ancient-indian-tradition-and-mythology"
);
const part4 = part(4, "dli.bengal.10689.20270");

const EARTH = ["The whole earth"];
const WORLDS = ["The three worlds"];
const YAMA = ["The realm of Yama"];
const ROAD = ["The road to Yama"];
const BIRTH = ["A later life on earth"];

const manus = part1("3");
const below = part1("20");
const kalki = part2("104");
const road = part2("105");
const hells = part3("106");
const virtuous = part3("107");
const rebirth = part3("108");
const krishna = part3("118");
const kali = part3("122");
const finalAge = part3("123");
const ending = part3("124");
const absorption = part3("125");
const virtue = part4("105");

const RECORDS = [
  krishna(
    -3200,
    "Before 3102 BCE by tradition",
    ["Mathura", 27.5, 77.67],
    "myth",
    "Krishna's birth foretold",
    "Shiva tells the sages that Vishnu will be born in the line of Manu, Yayati and Yadu, as the son of Vasudeva."
  ),
  krishna(
    -3150,
    "Before 3102 BCE by tradition",
    ["Dvaraka", 22.24, 68.97],
    "myth",
    "Krishna's rule foretold",
    "He will kill King Jarasandha, free the captive kings, live at Dvaraka and protect the earth. Seeing him is seeing Shiva and Brahma."
  ),

  // 122: the Kali age
  ...passages(
    kali,
    UNDATED,
    "Kali age",
    EARTH,
    "myth",
    [
      "Last of the four ages",
      "Creation is made in the Krita age and ended in the Kali. The four last twelve thousand divine years."
    ],
    [
      "Caste and Vedic rules dropped",
      "People will not follow the duties of caste and order, or the three Vedas."
    ],
    [
      "Marriage is not sacred",
      "Pupils will not obey teachers, sons will not be good, and there will be no proper fire rites."
    ],
    [
      "The strongest is lord",
      "Whatever his birth, the strongest man will rule. Men will take wives from every caste."
    ],
    [
      "Anything is a penance",
      "A Brahmin will be initiated by any means, and any act will atone for sin."
    ],
    [
      "Anything is scripture",
      "Whatever anyone says will be holy. All gods will be equal, and any order of life open to all."
    ],
    [
      "Rites as one pleases",
      "Fasting, effort and giving will be done only as each person likes."
    ],
    ["Proud over little", "A little wealth will make people arrogant."],
    [
      "Hair instead of jewels",
      "As gold, gems and clothes grow scarce, women will adorn themselves only with their hair."
    ],
    [
      "Poor husbands left",
      "Wives will leave men without money. Whoever gives most will be master. This is the text's own view of women."
    ],
    [
      "Savings go into houses",
      "Wealth will be spent on a home, minds on hoarding, and riches on pleasure."
    ],
    [
      "Luxury and ill-gotten gain",
      "Women will want luxury and admire men who earn by crooked means, the text says."
    ],
    [
      "Not a coin for a friend",
      "No one will give up a quarter of the smallest coin, even when begged."
    ],
    [
      "Cows honoured only for milk",
      "Respect for a cow will last only as long as its milk."
    ],
    [
      "Eyes on the sky",
      "Afraid of drought, people will watch the sky and fear hunger."
    ],
    [
      "Roots, leaves and despair",
      "People will live on roots, leaves and fruit, and some will think of ending their lives for want of rain."
    ],
    [
      "Endless famine",
      "Hunger and pain will not stop, and joy will be spoiled by people's own faults."
    ],
    [
      "No bath, worship or offerings",
      "People will eat unwashed and forget fire, gods, guests and ancestors."
    ],
    [
      "Small women, large appetites",
      "The text says women will be greedy, small, with little luck and many children."
    ],
    [
      "Elders disobeyed",
      "Women will scratch their heads and ignore elders and husbands. They will be angry, harsh and untruthful, even in noble families. This is the text's own view of women."
    ],
    [
      "Untrained men study the Vedas",
      "Householders will make no offerings and give nothing fitting."
    ],
    [
      "Hermits eat village food",
      "Monks will stay attached to sons and friends."
    ],
    [
      "Kings take, not protect",
      "They will seize common people's wealth in the name of tax."
    ],
    [
      "Horses make a king",
      "Whoever owns horses, chariots and elephants will be king, and the weak will be servants."
    ],
    [
      "Trades abandoned",
      "Vaishyas will leave farming and trade and live by crafts."
    ],
    [
      "False renouncers",
      "Shudras will beg as monks, and low men will wear the signs of holiness. This is the text's own view of caste."
    ],
    [
      "Flight to wheat and barley lands",
      "Crushed by tax and famine, people will move away."
    ],
    ["Shorter lives", "As heresy grows, sin will grow and life will shrink."],
    ["Infants die", "Because of wrong penances and the faults of kings."],
    [
      "Parents at five to ten",
      "Girls will give birth at five, six or seven, by boys of eight, nine or ten."
    ],
    ["Grey at twelve", "No one will reach twenty."],
    [
      "Quick ruin",
      "With weak minds, wicked kings and false marks of faith, people will soon be destroyed."
    ],
    [
      "Measuring the Kali age",
      "It grows as heresy spreads, good people vanish and their work fails, and sacrifice and Vedic debate stop."
    ],
    [
      "Vishnu not worshipped",
      "Overcome by false belief, people will forget the maker of all."
    ],
    [
      "What use are gods?",
      "People will ask what good there is in gods, Brahmins, the Vedas or washing with water."
    ],
    [
      "Little rain, poor fruit",
      "Clouds give less rain, plants less crop, and fruit less goodness."
    ],
    [
      "Short clothes, thorny trees",
      "Clothes will reach only the knees, trees will be like the shami, and every caste will live like Shudras."
    ],
    [
      "Grain like dust",
      "Grain will be tiny, milk will come from goats, and the only perfume will be ushira grass."
    ],
    [
      "In-laws are the elders",
      "Men will follow their wives' parents and say: whose mother, whose father? A man is made by his own deeds."
    ],
    [
      "Eating out with friends",
      "Men and women will take meals in public eating houses."
    ],
    [
      "Daily sin",
      "People of small mind will fail in word, thought and body every day."
    ],
    [
      "Every misery",
      "All that hurts those without truth, purity and modesty will come."
    ],
    [
      "Hardly a Brahmin left",
      "When Vedic study and offerings stop, a true Brahmin will be rare."
    ],
    [
      "Easy merit",
      "Ten years' merit of the Krita age, one of the Treta or a month of the Dvapara takes a day and night in the Kali."
    ],
    [
      "Singing is enough",
      "Songs to Keshava win what meditation, sacrifice and worship once did."
    ],
    [
      "Women and Shudras are blessed",
      "They reach heaven by simple duty, while others must labour. The text means service to husbands and to the upper castes."
    ]
  ),
  virtue(
    UNDATED,
    "Kali age",
    EARTH,
    "myth",
    "Virtue on one leg",
    "Virtue loses a quarter in each age and stands unsteadily on one leg in the Kali. It does not fade for those who understand it, or at holy places."
  ),

  // 123: the end of the age
  ...passages(
    finalAge,
    UNDATED,
    "End of the Kali age",
    EARTH,
    "awaited",
    [
      "Kings save only themselves",
      "They will take even the share of the gods and protect no one."
    ],
    [
      "Wrong people on the throne",
      "Kings will not be warriors. Brahmins will depend on Shudras, and Shudras live as Brahmins, the text says."
    ],
    [
      "All eat in one row",
      "Learned and fallen Brahmins will sit at the same meal, and offerings will lack their rites."
    ],
    [
      "Hoarding, drink and meat",
      "People will be rude and greedy, and will betray friends with their wives."
    ],
    [
      "Thieves rule, kings steal",
      "Robbers will do the work of kings, and servants will take what they like."
    ],
    [
      "Only wealth is honoured",
      "Good conduct will win no respect, and the fallen no blame."
    ],
    [
      "Ugly and unkempt",
      "People will have broken noses and wild hair. Girls under sixteen will be mothers."
    ],
    [
      "Food, scripture and honour for sale",
      "Cooked food will be sold in the open, Brahmins will sell the Vedas, and women their honour."
    ],
    [
      "Everyone explains God",
      "All will lecture on the supreme. Shudras will teach and Brahmins be their pupils, the text says."
    ],
    [
      "False saints in ochre robes",
      "With white teeth and calm faces, they will live by trickery."
    ],
    [
      "Wild beasts increase",
      "Beasts of prey will grow in number, and cows and good people will grow few."
    ],
    [
      "The worst come last",
      "The lowest will be the ones left at the end, and people will lose all shame."
    ],
    [
      "Merit for sale",
      "Even fine Brahmins will sell the fruit of their penance and sacrifice."
    ],
    [
      "Seasons go wrong",
      "The seasons will turn hostile, and clouds will rain in strange ways."
    ],
    ["Calves under the yoke", "Two-year-old steers will be made to plough."],
    [
      "Low subjects, chance kings",
      "As the people sink lower, men born in heroes' families will still become kings."
    ],
    [
      "Parents give, sons do not",
      "Giving will be left to parents. Sons will perform no rites."
    ],
    [
      "Barren earth, unsafe roads",
      "Land will be dry and salt, highways full of robbers, and almost everyone a trader."
    ],
    [
      "Families fight over shares",
      "Greedy sons will claim their inheritance and try to take each other's."
    ],
    [
      "Beauty gone",
      "When grace and jewels are gone, women will have only their hair."
    ],
    [
      "Fewer men, more women",
      "Most men will be base, and there will be more women than men."
    ],
    [
      "Strength fails",
      "Householders will lack vigour, and no pleasure will equal that with one's own wife, the text says."
    ],
    [
      "Beggars everywhere",
      "Most people will beg and none will give. Kings, robbers, fire and war will destroy them."
    ],
    [
      "Young men like old men",
      "Plants will bear no fruit, the young will be feeble, and the wicked will be happy."
    ],
    [
      "Hail and harsh winds",
      "Rough, low winds will bring hail in the rainy season."
    ],
    [
      "Doubt about the next world",
      "People will no longer be sure there is another life."
    ],
    [
      "No one is family",
      "Kings will live by trade like merchants, and no one will act as kin."
    ],
    [
      "Promises broken, debts denied",
      "Agreements will mean nothing, and debts will not be paid."
    ],
    [
      "Joy is useless, anger works",
      "People's favour will bring nothing, but their anger will."
    ],
    ["Goats for milk", "People will keep goats to have milk."],
    [
      "Experts without authority",
      "Rites will ignore the texts, and no one will explain what scripture says."
    ],
    [
      "Everyone knows everything",
      "No one will ask the old. Everyone will be a poet."
    ],
    [
      "Stars lose their joinings",
      "The stars will stand without their proper conjunctions."
    ],
    [
      "Robber kings",
      "Rulers will be thieves, and cheats and drunkards will preach."
    ],
    [
      "Priests without rules",
      "Brahmins will eat what is forbidden, sacrifice for the unfit, and greedily call out for gifts. No one will study."
    ],
    [
      "Women with a single shell",
      "Women will wear one conch shell and tie their hair with rope."
    ],
    [
      "Dim stars, hostile sky",
      "Stars will lose their light, all ten directions turn adverse, and twilight burn red."
    ],
    [
      "Parents put to work",
      "Sons will employ their fathers, and daughters-in-law their mothers-in-law."
    ],
    [
      "Eating without giving",
      "No one will offer alms or oblations before a meal."
    ],
    [
      "Faithless homes",
      "Wives will leave sleeping husbands who have done no wrong, the text says. No one will be thankful for help."
    ],
    [
      "How decline spreads",
      "Loss of virtue shortens life. Short life brings weakness, then pallor, sickness, and despair."
    ],
    [
      "Only the senses are trusted",
      "Some will believe only what they see and reason. Others will believe nothing at all."
    ],
    [
      "Atheism and false scholars",
      "Unbelief will ruin piety. Brahmins will pose as great scholars, and the ignorant will be proud."
    ],
    [
      "Only today matters",
      "People will trust only what is current for the moment."
    ],
    [
      "Good people remain",
      "Even then some honoured people will keep good rites and give."
    ],
    [
      "Shameless and pitiless",
      "People will eat anything, hide, trust only themselves, and feel no mercy or shame."
    ],
    [
      "Wisdom comes quickly",
      "In that time even the unprepared will reach perfection in a short while."
    ],
    [
      "Great wars and storms",
      "There will be great wars, heavy rain, strong winds and burning heat."
    ],
    [
      "Demons as Brahmins",
      "Demons will enjoy the earth in the dress of priests, and learn all through spies."
    ],
    [
      "Thieves robbing thieves",
      "People will steal crops, clothes, food and small boxes. Thieves will rob thieves and killers kill killers, and when they are gone there will be peace."
    ],
    [
      "Evil men of every kind",
      "The text lists the unread, proud, greedy, cruel, lustful and deceitful, and sages of many forms. People will honour the famous of the age with speeches."
    ],
    [
      "Flight to the forest",
      "Worthless times and crushing taxes will send people into the woods."
    ],
    [
      "Attacked by beasts and pests",
      "When sacrifices stop, demons, beasts, worms, mice and snakes will attack people."
    ],
    [
      "Pockets of plenty",
      "In a few places some good people will have food, health and family."
    ],
    [
      "Bands with rafts",
      "Groups will move about with rafts and gear, guarding themselves and robbed by their own."
    ],
    [
      "Driven from home",
      "People will lose their country, goods and kin, and flee hungry with their children across the river Kaushiki."
    ],
    [
      "Refuge in Anga, Vanga and Kashmir",
      "They will settle in Anga, Vanga, Kalinga, Kashmir and Kosala, in mountain valleys."
    ],
    [
      "The Himalayas and the salt sea",
      "They will fill the Himalayan slopes and sea coasts, wearing bark and skins and living among barbarians."
    ],
    [
      "Food of the last days",
      "Deer, fish, birds, beasts, snakes, insects, worms, honey, roots, and rotting leaves and fruit."
    ],
    [
      "No oil from seeds",
      "People will not be able to press oil. They will keep goats, sheep, asses, mules and camels."
    ],
    [
      "Rivers held back",
      "People will live on river banks, block the current to turn the water, and trade cooked food."
    ],
    [
      "Uncut hair and dirt",
      "Bodies will be hairy and filthy. Some will have many children, others none."
    ],
    [
      "Nobody lives past thirty",
      "Weak from pleasure and sickness, people will live thirty years at most."
    ],
    [
      "Sorrow turns them to good",
      "Fear of short life will make people restrain themselves, seek the good, and speak the truth."
    ],
    [
      "Virtue begins to return",
      "Giving, truth and protection of life come back, first as a quarter of virtue."
    ],
    [
      "What tastes sweet?",
      "As things improve people will ask what is truly good, and see that it is virtue."
    ]
  ),
  finalAge(
    UNDATED,
    "Next Krita age",
    EARTH,
    "awaited",
    "The golden age returns",
    "As decline came step by step, so will growth. When virtue is complete the Krita age begins, like the moon growing full after the dark."
  ),
  finalAge(
    UNDATED,
    "Next Krita age",
    EARTH,
    "awaited",
    "The ages never stop turning",
    "The world always falls and rises. It does not stand still even for a moment."
  ),
  kalki(
    UNDATED,
    "End of the Kali age",
    ["Shambhala village"],
    "awaited",
    "Kalki, called Vishnuyashas",
    "The next coming of the great soul for the good of the world will be Kalki, also called Vishnuyashas, in the village of Shambhala."
  ),

  // 3: the Manus to come
  ...passages(
    manus,
    UNDATED,
    "Ages of the future Manus",
    EARTH,
    "awaited",
    [
      "Sages of the next age",
      "Under Manu Savarna the seven will be Rama, Vyasa, Atreya, Ashvatthama son of Drona, Sharadvat of the Gautamas, Galava and Aurva."
    ],
    [
      "Savarna's sons",
      "Vairin, Adhvarivan, Shamana, Dhritiman, Vasu, Arishta, Adhrishta, Vaji and Sumati. Saying their names each morning brings joy, fame and long life."
    ],
    [
      "Five Savarni Manus",
      "One is the son of the Sun. Four are sons of Brahma and grandsons of Daksha, golden like Mount Meru, where they do penance."
    ],
    [
      "Rauchya and Bhautya",
      "The son of Ruchi will be Manu Rauchya, and the son of Bhuti will be Bhautya. They complete the fourteen."
    ],
    [
      "Length of their rule",
      "Each Manu rules for seventy-one sets of four ages. Together they guard the earth for a thousand."
    ],
    [
      "Ruin between the ages",
      "At the end of each Manu's time comes destruction. Some gods and the seven sages remain, and creation follows."
    ]
  ),
  manus(
    UNDATED,
    "End of the Kalpa",
    WORLDS,
    "awaited",
    "All beings enter Vishnu",
    "After a thousand cycles living things are burned by the sun's rays, and all enter Narayana, with Brahma at their head."
  ),

  // 124-125: dissolution
  ...passages(
    ending,
    UNDATED,
    "End of the Kalpa",
    WORLDS,
    "awaited",
    [
      "Three kinds of ending",
      "At the close of each Kalpa, at the close of Brahma's life, and the final one, which is freedom."
    ],
    [
      "How long until then",
      "Twelve thousand divine years make four ages, and a thousand of these one day of Brahma. A divine year is 360 human years."
    ],
    [
      "A hundred years of drought",
      "When the earth is worn out, rain stops for a hundred years and the weak perish."
    ],
    [
      "The waters drunk",
      "Vishnu, in the sun's seven rays, drinks seas, rivers, springs and the waters below."
    ],
    [
      "Seven suns",
      "Swollen with that water, seven suns burn the three worlds, until earth is bare like a tortoise's back."
    ],
    [
      "The serpent's breath",
      "Shiva burns the underworlds with the hot breath of Shesha, then the earth, sky and heaven, like a frying pan ringed with flame."
    ],
    [
      "The flight upward",
      "Those in heaven flee to Maharloka, and then to Janaloka."
    ],
    [
      "Clouds of every colour",
      "Huge clouds rise from his breath, black, smoky, yellow, turmeric, red, blue, and white as jasmine, shaped like cities, hills and towers."
    ],
    [
      "A hundred years of rain",
      "They put out the fire and flood earth, sky and heaven in darkness."
    ]
  ),
  ...passages(
    absorption,
    UNDATED,
    "End of the Kalpa",
    WORLDS,
    "awaited",
    [
      "Wind for a hundred years",
      "When the water reaches the seven stars, Vishnu's breath scatters the clouds. Then he drinks in the wind."
    ],
    [
      "Sleep on Shesha",
      "He sleeps on the serpent, praised by the saints, for a night as long as the day. Then he wakes and creates as Brahma."
    ]
  ),
  ...passages(
    absorption,
    UNDATED,
    "End of Brahma's life",
    WORLDS,
    "awaited",
    [
      "Earth loses its smell",
      "Water takes smell from earth, and earth melts into it. Waves fill everything."
    ],
    ["Water loses its taste", "Fire takes taste, and the waters become flame."],
    [
      "Fire loses its colour",
      "Wind takes colour, light ends, and wind blows in all ten directions."
    ],
    ["Wind loses its touch", "Space takes touch. Only sound is left."],
    [
      "Ego, intellect, nature",
      "Ego takes sound, intellect takes ego, and nature takes intellect. The seven worlds of the egg go with them."
    ],
    [
      "Only Vishnu remains",
      "Nature and spirit merge in the supreme. For him there is neither day nor night; the words are only a picture."
    ]
  ),

  // 105: the road of Yama
  ...passages(
    road,
    UNDATED,
    "At death",
    ["Every person"],
    "myth",
    [
      "Everyone must go",
      "Old, young or unborn, asleep or awake, at home, in forest or in water, all leave friends and riches and take the road."
    ],
    [
      "Who dies in peace",
      "Those who give food and water, believe, keep faith with others, tell no lies and are gentle, modest and free of envy."
    ],
    [
      "Gifts that help on the day",
      "Giving wealth defeats cold, sandal paste heat, comfort pain, teaching confusion, and lamps darkness."
    ],
    [
      "Who dies in confusion",
      "False witnesses, liars, killers and those who mock the Vedas."
    ],
    [
      "The servants of Yama appear",
      "Foul-smelling, with iron clubs, riding bears, tigers, owls and snakes. They have beast faces, tusks, and two to a thousand arms."
    ],
    [
      "A new body for pain",
      "The dead get a body of the same shape, made not by parents but by their deeds."
    ]
  ),
  ...passages(
    road,
    UNDATED,
    "After death",
    ROAD,
    "myth",
    [
      "86,000 yojanas",
      "The road is as hot as red copper, without tree, pond, well, village or rest."
    ],
    [
      "Bound and dragged",
      "Chained and beaten, the sinful cry for father, mother and son over thorns, fire and gravel."
    ],
    ["Those who gave nothing", "They walk on burning sand and thorns."],
    [
      "Those who killed",
      "They walk smeared with filth, pierced by spears, swords and arrows."
    ],
    [
      "Those who ate meat",
      "They are sawn and cut, and gored by buffaloes, oxen and boars."
    ],
    ["Those who drank", "Swarms of bees and flies eat and sting them."],
    [
      "Those who betrayed trust",
      "Killers of master, friend or woman are split by weapons. Demons swallow those who killed animals or the innocent."
    ],
    [
      "Those who stole clothes, grain or land",
      "They run naked, chased and beaten with stones and rods."
    ],
    [
      "Those who robbed or struck Brahmins",
      "Their ears, eyes and noses are cut, and vultures and jackals tear them."
    ]
  ),
  ...passages(
    road,
    UNDATED,
    "After death",
    YAMA,
    "myth",
    [
      "The city of Yama",
      "A hundred thousand yojanas wide, square, with gold walls ten thousand yojanas high."
    ],
    [
      "Eastern gate",
      "Of diamond, sapphire and pearl, for gods, sages, yogis and heavenly beings."
    ],
    [
      "Northern gate",
      "With bells, flutes and holy chant, for those who gave water in summer and fire in winter, eased the tired, spoke kindly, and honoured parents and guests."
    ],
    [
      "Western gate",
      "With jewelled steps and drums, for devotees of Shiva, pilgrims, and those who died for master, friend, people or cattle."
    ],
    [
      "Southern gate",
      "Dark, full of thorns, scorpions, snakes and wolves with mouths of flame. Killers, rapists, thieves, poisoners, arsonists, liars, sellers of daughters and those who abuse parents go in here."
    ],
    [
      "Twenty-two chief hells",
      "They include Raurava, Raudra, Shukara, Tala, Kumbhipaka, Shalmala, Vimohana, Krimibhaksha, Agnijvala and Asipatravana, with rivers of pus and blood and the Vaitarani."
    ]
  ),

  // 106: judgment and the hells
  ...passages(
    hells,
    UNDATED,
    "After death",
    YAMA,
    "myth",
    [
      "At the southern door",
      "Goblins and howling jackals surround it. Sinners faint, and are dragged on over needles, razors, mud, coals and sand."
    ],
    [
      "Food they cannot have",
      "They see rice, curd, milk and cool drinks and beg. The servants say: you never gave, so this is kept for those who did."
    ],
    [
      "Yama in anger",
      "Eighteen arms, curved fangs, red clothes, on a great buffalo, with Death, Smallpox, Nightmare and every disease beside him."
    ],
    [
      "Chitragupta rebukes kings",
      "Where is the kingdom now, for which you hurt your people? Your deeds are your own; blame no one else."
    ],
    [
      "Kings thrown first",
      "Servants whirl them by the feet and strike them on rock, until wind revives them for the next hell."
    ],
    [
      "Mahavichi",
      "A river of blood and steel thorns, for killing cows. A hundred thousand years."
    ],
    [
      "Kumbhipaka",
      "Burning sand and copper jars, for killing a Brahmin, seizing land, or keeping trust money."
    ],
    [
      "Raurava",
      "Blazing darts, for false witnesses, who are pressed like sugar cane."
    ],
    ["Manjusha", "A red-hot iron box in which the bound dead are burnt."],
    ["Apratishtha", "Full of pus and filth, for troubling a Brahmin."],
    ["Lakshaprajvalita, or Vilepana", "Boiling lac, for drinking."],
    [
      "Mahaprabha, or Mahapreta",
      "A tall blazing trident, for parting husband and wife."
    ],
    ["Mahaghora", "The hot iron block Jayanti, for adultery."],
    [
      "Shalmala",
      "Burning thorn trees to be embraced, for a woman with many men, and for those who attack others' weak points."
    ],
    [
      "Tongues and eyes",
      "Liars' tongues are torn out, and eyes that looked with lust are pierced."
    ],
    [
      "Fourteen reigns of Indra",
      "So long suffer those who violate mother, sister, daughter or daughter-in-law, or kill women, children and the old."
    ],
    [
      "Maharaurava",
      "Fourteen thousand yojanas of flame, for burning towns, fields, houses and villages."
    ],
    [
      "Tamisra",
      "Swords and clubs rain down on thieves for three hundred Kalpas."
    ],
    [
      "Mahatamisra",
      "Dark, with leeches and snakes, for killing mother, brother or a trusting friend, as long as earth lasts."
    ],
    ["Asipatravana", "Falling swords, for treachery to friends."],
    [
      "Karambhavaluka",
      "A pit of hot sand, coals and thorns, for burning people by cruel means."
    ],
    ["Kakola", "Pus and worms, for eating sweets alone."],
    ["Kudmala", "Filth and blood, for neglecting the daily offerings."],
    ["Mahabhima", "Flesh and blood, for eating what is forbidden."],
    ["Mahavata", "A great pit of corpses and worms, for selling a daughter."],
    ["Tilapaka", "Crushed like sesame, for hurting others."],
    [
      "Tailapaka",
      "Boiling oil, for killing friends or those who seek shelter."
    ],
    ["Vajrakapata", "A steel chain, for selling milk."],
    ["Nirucchvasa", "Dark and airless, for stopping a gift to a Brahmin."],
    ["Angaropachaya", "Hot coals, for promising a gift and not giving it."],
    ["Mahapayi", "Hung face down, for constant liars."],
    ["Mahajvala", "Long burning, for minds set on sin."],
    ["Krakacha", "Steel saws, for forbidden relations."],
    [
      "Gudapaka",
      "Boiling treacle, for mixing castes. This is the text's own view."
    ],
    ["Kshuradhara", "Razors, for seizing a Brahmin's land. One Kalpa."],
    [
      "Ambarisha",
      "The fire of the last day, for stealing gold. A billion Kalpas."
    ],
    ["Vajrakuthara", "Thunderbolts, for cutting trees."],
    ["Paritapa", "Fire, for poisoning, or stealing honey and wine."],
    ["Kalasutra", "Steel wires, for plundering another's crops."],
    ["Kashmala", "Phlegm, for love of wine and meat."],
    ["Ugragandha", "Spit and filth, for not feeding one's ancestors."],
    [
      "Durdhara",
      "Leeches and scorpions, for taking bribes. Ten thousand years."
    ],
    ["Vajramahapida", "Razors and fire, for stealing wealth, grain or gold."],
    ["Eaters of living things", "They are made to eat their own flesh."],
    ["Ayasa", "Burning iron, for imprisoning people."],
    [
      "Parilumpa",
      "Vultures, dogs and wolves, for killing children and the old."
    ],
    [
      "Karala",
      "Corpses and ghosts, for hurting a Brahmin, who is eaten by demons."
    ],
    [
      "Who has seen this?",
      "Fools will ask who ever saw it with their own eyes, and go on sinning, says the text. Even the smallest wrong is punished."
    ]
  ),
  below(
    UNDATED,
    "After death",
    YAMA,
    "myth",
    "The hells under the waters",
    "Chapter 20 gives another list, close to the Vishnu Purana: Raurava for liars and killers, Shukara for drink, murder and theft of gold, Taptakumbha for killing kings and for incest, Vimohana for thieves, and more."
  ),
  below(
    UNDATED,
    "After death",
    YAMA,
    "myth",
    "Hells of chapter 20",
    "Lalabhaksha for eating before gods, Vishasana for weapon makers, Krimipuya for star-tellers and those who eat alone, Rudhirandha for spies, actors and arsonists, Vaitarani for killing villagers, Asipatravana for felling forests, Vahnijvala for hunters, Shvabhojana for broken vows."
  ),
  below(
    UNDATED,
    "After death",
    YAMA,
    "myth",
    "Remembering Vishnu frees",
    "One who is sorry and remembers Hari at dawn, noon, dusk or night is freed of sin at once."
  ),

  // 107: the road of the good
  ...passages(
    virtuous,
    UNDATED,
    "After death",
    ROAD,
    "myth",
    [
      "The gentle and truthful",
      "They ride to Yama's city in chariots of gold and diamond, served by heavenly women."
    ],
    [
      "Givers of food",
      "They go in splendid chariots, and givers of milk, butter and honey in golden cars drawn by geese, with music."
    ],
    ["Givers of cows", "To poor and good people: a chariot of divine light."],
    [
      "Givers of shoes, umbrellas and beds",
      "They go with horses, elephants and umbrellas of gold or silver."
    ],
    ["Givers of fruit and flowers", "In cars drawn by swans."],
    [
      "Builders of ponds and wells",
      "In cars bright as the moon, with ringing bells. Those who gave water never feel thirst."
    ],
    ["Planters of gardens", "They travel in cool shade, with song."],
    [
      "Givers of gold, land or lamps",
      "In cars like gold, like the rising sun, or bright enough to light all ten directions."
    ],
    ["Givers of homes", "They find golden rest houses on the way."],
    ["Those who welcome travellers", "In cars drawn by geese, in great joy."],
    [
      "Those who fast",
      "Eating once in four days, a car of peacocks; once in six, an elephant; after a fortnight, tigers; after a month, a car like the sun."
    ],
    [
      "Those who give up life in faith",
      "The text promises shining cars to devotees who end life by fire, water or fasting. It is the text's promise, not advice."
    ],
    [
      "Those who die defending others",
      "Killed while saving a woman or cattle, they shine like the sun."
    ],
    ["Pilgrims of Vishnu", "They cross the terrible road in comfort."]
  ),

  // 108: rebirth
  ...passages(
    rebirth,
    UNDATED,
    "Next birth",
    BIRTH,
    "myth",
    [
      "Only virtue goes with you",
      "Parents, children and friends weep a while and turn away. Good deeds alone follow the dead."
    ],
    [
      "Who is watching",
      "Earth, wind, space, water, fire, mind, intellect and soul witness everything, day and night."
    ],
    [
      "Taking gifts from the fallen",
      "A Brahmin is born an ass for fifteen years, a bull for seven, and a demon for three months."
    ],
    [
      "Sacrificing for the fallen",
      "Born a worm for fifteen years, then ass, cock and jackal for five years each."
    ],
    [
      "Betraying confidence",
      "Born a fish for eight years, then a fawn, a goat and an insect."
    ],
    ["Stealing grain", "Born a rat, then a boar that dies young, then a dog."],
    [
      "Another man's wife",
      "Born a wolf, dog, jackal, vulture, snake, heron and crane in turn."
    ],
    ["A brother's wife", "Born a cuckoo for a year."],
    [
      "A friend's, teacher's or king's wife",
      "Born a boar for five years, a crane for ten, then an ant and a worm."
    ],
    [
      "Breaking a daughter's betrothal",
      "Three births: dog, flesh-eating demon and ass."
    ],
    ["Desiring a teacher's wife in thought", "Born a dog for a year."],
    ["A teacher who kills a pupil", "Born a fierce beast."],
    ["Disrespecting parents", "Born an ass for ten years, then a thief."],
    [
      "Angering parents or ignoring a teacher",
      "Born an ass for two years and a cat for seven months."
    ],
    [
      "Scolding or striking parents",
      "Born a parrot. For blows, a porcupine for three years, then a snake."
    ],
    [
      "Betraying the king one serves",
      "Born a monkey for ten years, a rat for seven, and a dog for six months."
    ],
    [
      "Keeping a deposit",
      "Hell, then born a worm for fifteen years. Another verse says a fish."
    ],
    [
      "No offerings to gods and ancestors",
      "Born a crow for a hundred years, then a cock and a snake."
    ],
    [
      "Slighting an elder brother",
      "Born a heron for ten years, then a chakora bird."
    ],
    [
      "A Shudra with a Brahmin woman",
      "Born a worm, a boar, a dog and a rat. This is the text's own view of caste."
    ],
    [
      "Ingratitude",
      "Beaten in Yama's realm and cast into the sword leaves and hot sand. Then a worm for fifteen years, many deaths in the womb, and a tortoise."
    ],
    ["Stealing curd or fish", "Born a crane or frog, or a honey bee."],
    ["Stealing fruit, radish or sweet bread", "Born an ant."],
    ["Stealing rice pudding or flour cakes", "Born a partridge, or an owl."],
    ["Stealing water or copper", "Born a crow, or a pigeon."],
    ["Stealing a silver or gold cup", "Born a dove, or a worm."],
    ["Stealing silk", "Born an osprey, a parrot or a swan."],
    [
      "Stealing cotton, wool or red cloth",
      "Born a heron, a hare or peacock, or a chakora bird."
    ],
    ["Stealing paint and perfume", "Born a musk deer for fifteen years."],
    [
      "Stealing milk, oil or butter",
      "Born a crane, an oil-drinking insect, or a crow."
    ],
    [
      "Killing an unarmed person",
      "Born an ass killed by weapons, a hunted deer, a netted fish, then a tiger for ten years."
    ],
    ["Stealing musical instruments", "Born covered in hair."],
    [
      "Stealing food with oil cake",
      "Born a brown, hairy rat that bites people."
    ],
    ["Stealing fish meat or salt", "Born a crow, or a cricket."],
    [
      "Sin after sin",
      "Those who drop their vows are born sick, poor and outcaste."
    ],
    ["Free from sin since birth", "They are born healthy, handsome and rich."]
  )
].flat();

export const BRAHMA_PURANA = being(
  "brahma-purana",
  "Brahma Purana",
  "🕉️",
  "The closing days of the Kali age, and what awaits the dead.",
  "The sage Vyasa answers the sages' questions about the future. This lists what the book says about the time to come and life after death, in our own words, with the chapter. The views on caste and women are those of the text. Other editions number and spell things differently.",
  RECORDS,
  "Brahma Puranam, Adi Purana, Kali Yuga, Kalki, Naraka, Pralaya"
);
