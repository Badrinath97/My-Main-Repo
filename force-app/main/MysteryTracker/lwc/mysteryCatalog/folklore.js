/**
 * The 27 beings from the original wish list, in the list's own order.
 * Names follow the list, with the usual spelling in `aka`.
 */
import { being, record as r } from "./record";

export const FOLKLORE = [
  being(
    "werewolf",
    "Werewolf",
    "🐺",
    "A person who turns into a wolf, or a wolf that walks and thinks like a person.",
    "Werewolf trials ran alongside the European witch trials from the 1400s to the 1700s. Confessions were usually given under torture.",
    [
      r(
        1574,
        "1573–1574",
        ["Dole, France", 47.09, 5.49],
        "folklore",
        "Gilles Garnier, the Werewolf of Dole",
        "A hermit was convicted of killing children in wolf form and burned at the stake.",
        "French court records"
      ),
      r(
        1589,
        "31 October 1589",
        ["Bedburg, Germany", 50.99, 6.57],
        "folklore",
        "Execution of Peter Stumpp",
        "A farmer confessed under threat of torture to killing as a wolf, using a belt he said the Devil gave him.",
        "London pamphlet, 1590"
      ),
      r(
        1692,
        "1692",
        ["Jürgensburg, Livonia (now Latvia)", 57.0, 25.2],
        "folklore",
        "Old Thiess, the 'hound of God'",
        "A man in his eighties told judges he was a werewolf who fought the Devil to protect the harvest.",
        "Livonian trial records"
      ),
      r(
        1764,
        "1764–1767",
        ["Gévaudan, France", 44.7, 3.5],
        "explained",
        "Beast of Gévaudan",
        "A wolf-like animal was blamed for around 100 deaths. The attacks stopped after Jean Chastel shot a large animal in June 1767. Most historians think it was one or more wolves.",
        "French royal and parish records"
      )
    ],
    "Lycanthrope, loup-garou"
  ),
  being(
    "vampire",
    "Vampire",
    "🧛",
    "A dead person who rises from the grave to feed on the living.",
    "Official reports from Habsburg-ruled Serbia spread the word 'vampire' across Europe in the 1720s and 1730s. Normal decay, which can make a corpse look fresh or bloated, explains most of what was described.",
    [
      r(
        1672,
        "1672",
        ["Kringa, Istria, Croatia", 45.17, 13.83],
        "folklore",
        "Jure Grando",
        "Villagers opened the grave of a man said to have terrorised them for 16 years after his death. He is often called the first real person described as a vampire.",
        "J. W. Valvasor, 1689"
      ),
      r(
        1725,
        "1725",
        ["Kisiljevo, Serbia", 44.73, 21.4],
        "explained",
        "Petar Blagojević",
        "Nine villagers died soon after him and blamed him. An Austrian official watched his body being staked and reported it.",
        "Austrian official report, 1725"
      ),
      r(
        1732,
        "Winter 1731–1732",
        ["Medveđa, Serbia"],
        "explained",
        "Arnold Paole and the Medveđa exhumations",
        "Army surgeons examined graves after a run of deaths. Their signed report set off a Europe-wide vampire debate.",
        "'Visum et Repertum', 1732"
      ),
      r(
        1892,
        "17 March 1892",
        ["Exeter, Rhode Island, USA", 41.57, -71.53],
        "explained",
        "Mercy Brown",
        "Neighbours exhumed a young woman, believing she was draining her sick brother. The family had tuberculosis.",
        "Providence Journal, 1892"
      ),
      r(
        1970,
        "1970",
        ["Highgate Cemetery, London, UK", 51.567, -0.147],
        "explained",
        "Highgate Vampire",
        "Reports of a tall dark figure led crowds of would-be hunters to climb into the cemetery in March. It is now seen as a media-driven panic.",
        "British newspapers and TV, 1970"
      )
    ]
  ),
  being(
    "lizard-men",
    "Lizard-Men",
    "🦎",
    "Scaly, two-legged, about 2 metres tall, often with red eyes and three fingers.",
    "Reptile-like people appear in old stories worldwide. The modern sightings come mostly from the United States.",
    [
      r(
        1972,
        "March 1972",
        ["Loveland, Ohio, USA", 39.27, -84.26],
        "explained",
        "Loveland Frog",
        "A police officer reported a frog-like creature by the road. A second officer shot an animal two weeks later and said in 2016 that it was a large iguana without its tail.",
        "Local press; officer interview, 2016"
      ),
      r(
        1988,
        "29 June 1988",
        ["Scape Ore Swamp, South Carolina, USA", 34.2, -80.3],
        "unresolved",
        "Lizard Man of Scape Ore Swamp",
        "Christopher Davis, 17, said a green, red-eyed creature attacked his car at about 2 a.m. while he was changing a tyre. More reports followed that summer. Sceptics doubt the story.",
        "Sheriff's office and press reports, 1988"
      )
    ],
    "Reptilian humanoids"
  ),
  being(
    "bigfoot",
    "Bigfoot",
    "🦶",
    "A hairy, ape-like figure 2 to 3 metres tall that leaves very large footprints.",
    "Indigenous peoples of the Pacific Northwest have long told of wild forest giants. No body, bone or confirmed DNA has ever been found.",
    [
      r(
        1924,
        "July 1924",
        ["Ape Canyon, Mount St. Helens, USA", 46.12, -122.09],
        "unresolved",
        "Ape Canyon incident",
        "Gold prospectors said 'apemen' threw rocks at their cabin all night.",
        "The Oregonian, 1924"
      ),
      r(
        1958,
        "August–October 1958",
        ["Bluff Creek, California, USA", 41.3, -123.7],
        "hoax",
        "The footprints that named Bigfoot",
        "Workers found giant tracks at a road site. In 2002 the family of Ray Wallace said he had made them with carved wooden feet.",
        "Humboldt Times, 1958"
      ),
      r(
        1967,
        "20 October 1967",
        ["Bluff Creek, California, USA", 41.44, -123.7],
        "unresolved",
        "Patterson–Gimlin film",
        "Under a minute of film shows a hairy figure walking away and looking back. People still argue over whether it is a costume.",
        "16 mm film"
      )
    ],
    "Sasquatch"
  ),
  being(
    "wendigo",
    "Wendigo",
    "🦌",
    "A gaunt, ice-hearted giant that is always hungry for human flesh.",
    "A being in the traditions of Algonquian-speaking peoples such as the Cree and Ojibwe. It stands for winter, famine and greed. The antlers are a modern film addition.",
    [
      r(
        1879,
        "Winter 1878–1879",
        ["Fort Saskatchewan, Alberta, Canada", 53.71, -113.21],
        "explained",
        "Swift Runner",
        "A Cree trapper killed and ate his family during the winter and said a wendigo had possessed him. He was hanged in December 1879.",
        "North-West Mounted Police and court records"
      ),
      r(
        1907,
        "1907",
        ["Sandy Lake, Ontario, Canada", 53.05, -93.33],
        "folklore",
        "Jack Fiddler, wendigo slayer",
        "An Oji-Cree leader who said he had defeated 14 wendigos was arrested for killing a woman believed to be turning into one.",
        "North-West Mounted Police records"
      )
    ],
    "Windigo"
  ),
  being(
    "moth-man",
    "Moth-Man",
    "🦋",
    "A grey winged figure taller than a man, with glowing red eyes.",
    "About a year of sightings around one West Virginia town ended when its bridge collapsed. Sceptics suggest a large owl or a sandhill crane.",
    [
      r(
        1966,
        "12 November 1966",
        ["Clendenin, West Virginia, USA", 38.49, -81.35],
        "unresolved",
        "The gravediggers",
        "Men digging a grave said a brown, man-like shape flew over them.",
        "Later press accounts"
      ),
      r(
        1966,
        "15 November 1966",
        ["Point Pleasant, West Virginia, USA", 38.84, -82.14],
        "unresolved",
        "First famous sighting",
        "Two young couples said a winged figure with red eyes chased their car near an old munitions site.",
        "Point Pleasant Register, 16 November 1966"
      ),
      r(
        1967,
        "15 December 1967",
        ["Silver Bridge, Point Pleasant, USA", 38.845, -82.141],
        "explained",
        "Silver Bridge collapse",
        "The bridge fell and 46 people died. Legend links it to Mothman. Investigators found that a single cracked steel link had failed.",
        "US National Transportation Safety Board"
      )
    ],
    "Mothman"
  ),
  being(
    "krakken",
    "Krakken",
    "🦑",
    "A sea creature so large that sailors mistook it for an island.",
    "The one being here with a real animal behind it. Giant squid grow to around 12 metres and were probably the source of many tales. Most accounts here are real squid that were found, caught or filmed.",
    [
      r(
        1250,
        "About 1250",
        ["Greenland Sea", 68, -20],
        "folklore",
        "Hafgufa in The King's Mirror",
        "A Norwegian book describes a fish as big as an island that lures shoals into its open mouth.",
        "Konungs skuggsjá"
      ),
      r(
        1752,
        "1752–1753",
        ["Bergen, Norway", 60.39, 5.32],
        "folklore",
        "Bishop Pontoppidan describes the kraken",
        "He collected fishermen's accounts of a creature over two kilometres around that created whirlpools as it sank.",
        "The Natural History of Norway"
      ),
      r(
        1861,
        "30 November 1861",
        ["Near Tenerife, Atlantic Ocean", 28.9, -17],
        "explained",
        "The Alecton meets a giant squid",
        "A French warship tried to haul a huge squid aboard and kept only part of the tail.",
        "Report to the French Academy of Sciences"
      ),
      r(
        2004,
        "30 September 2004",
        ["Ogasawara Islands, Japan", 27, 142],
        "explained",
        "First photos of a live giant squid in the wild",
        "Tsunemi Kubodera and Kyoichi Mori photographed one attacking bait at 900 metres.",
        "Proceedings of the Royal Society B, 2005"
      )
    ],
    "Kraken"
  ),
  being(
    "yeti",
    "Yeti",
    "❄️",
    "A shaggy, ape-like figure that walks upright in the high Himalaya.",
    "Part of Sherpa and Tibetan tradition. DNA tests of supposed yeti samples published in 2017 matched bears and a dog.",
    [
      r(
        1921,
        "September 1921",
        ["Lhakpa La, Everest region, Tibet", 28.0, 86.98],
        "explained",
        "Footprints on the first Everest expedition",
        "Charles Howard-Bury saw large tracks and thought they were a wolf's. A journalist's mistranslation gave us 'Abominable Snowman'.",
        "1921 British expedition"
      ),
      r(
        1925,
        "1925",
        ["Zemu Glacier, Sikkim, India", 27.75, 88.2],
        "unresolved",
        "N. A. Tombazi's sighting",
        "The photographer saw an upright figure pulling at bushes at about 4,600 metres, then found footprints.",
        "Tombazi's expedition account"
      ),
      r(
        1951,
        "November 1951",
        ["Menlung Glacier, Nepal–Tibet border", 27.97, 86.6],
        "unresolved",
        "Eric Shipton's footprint photo",
        "A sharp photo of a print beside an ice axe became the best-known yeti evidence.",
        "1951 Everest reconnaissance"
      ),
      r(
        2008,
        "2003–2008",
        ["Garo Hills, Meghalaya, India", 25.5, 90.3],
        "explained",
        "Mande Barung, the Garo Hills 'yeti'",
        "Hairs collected after a forester's 2003 sighting were DNA tested. They came from a Himalayan goral, a goat-like animal.",
        "BBC-arranged tests, 2008"
      ),
      r(
        2019,
        "April 2019",
        ["Near Makalu Base Camp, Nepal", 27.86, 87.1],
        "explained",
        "Indian Army footprint tweet",
        "The army posted photos of prints about 80 cm long. Experts said they were most likely overlapping bear tracks.",
        "Indian Army on Twitter, 29 April 2019"
      )
    ],
    "Abominable Snowman, Meh-Teh"
  ),
  being(
    "skin-walkers",
    "Skin Walkers",
    "🌘",
    "In Navajo belief, a harmful witch who can take the shape of an animal.",
    "Called yee naaldlooshii in Navajo. Many Navajo people prefer not to discuss them with outsiders, so most popular versions come from other sources.",
    [
      r(
        1800,
        "Traditional",
        ["Navajo Nation, south-west USA", 36.2, -109.6],
        "folklore",
        "Yee naaldlooshii",
        "The name means roughly 'with it, he goes on all fours'. Stories describe a healer who turned to harm.",
        "Navajo oral tradition"
      ),
      r(
        1996,
        "June 1996",
        ["Skinwalker Ranch, Utah, USA", 40.26, -109.89],
        "unresolved",
        "The Sherman family's ranch",
        "The owners reported strange lights, cattle mutilations and a wolf that bullets did not stop. Years of private study gave no published proof.",
        "Deseret News, June 1996"
      )
    ],
    "Yee naaldlooshii"
  ),
  being(
    "kitsune",
    "Kitsune",
    "🦊",
    "A clever fox that can look human and grows up to nine tails with age.",
    "In Japan, foxes are both tricksters and messengers of Inari, the deity of rice.",
    [
      r(
        822,
        "About 822",
        ["Mino Province (Gifu), Japan", 35.4, 136.8],
        "folklore",
        "The fox wife of Mino",
        "A man's wife is revealed as a fox when a dog frightens her. One of Japan's oldest fox-wife stories.",
        "Nihon Ryōiki"
      ),
      r(
        2022,
        "5 March 2022",
        ["Nasu, Tochigi, Japan", 37.1, 140.0],
        "explained",
        "The 'Killing Stone' splits",
        "The rock said to hold the nine-tailed fox Tamamo-no-Mae was found broken in two. Rainwater freezing in existing cracks is the likely cause.",
        "Japanese press, March 2022"
      )
    ]
  ),
  being(
    "ghouls",
    "Ghouls",
    "🧟",
    "A shape-shifting desert demon that lures travellers, and in later stories eats the dead.",
    "The Arabic ghūl is older than Islam. The grave-robbing habit was largely added by Antoine Galland's French Arabian Nights in the early 1700s.",
    [
      r(
        600,
        "Before or around 600",
        ["Arabian Peninsula", 23, 45],
        "folklore",
        "Ta'abbata Sharran fights a ghoul",
        "Poems credited to this warrior-poet tell of killing a ghūl alone in the desert at night.",
        "Early Arabic poetry"
      ),
      r(
        1849,
        "1848–1849",
        ["Montparnasse Cemetery, Paris, France", 48.838, 2.327],
        "explained",
        "The 'Ghoul' of Montparnasse",
        "Graves were found disturbed at night. The culprit was a soldier, Sergeant François Bertrand, who was jailed.",
        "French court-martial, 1849"
      )
    ],
    "Ghūl"
  ),
  being(
    "loch-ness-monster",
    "Loch Ness Monster",
    "🦕",
    "A long neck and one or more humps rising from the water.",
    "More than a thousand sightings have been logged. A 2018 DNA survey of the loch found no reptile DNA but a great deal of eel DNA.",
    [
      r(
        565,
        "565",
        ["River Ness, Scotland", 57.46, -4.24],
        "folklore",
        "Saint Columba and the water beast",
        "The saint is said to have ordered a beast to leave a swimmer alone. It was written down about a century later.",
        "Adomnán, Life of Columba"
      ),
      r(
        1933,
        "April 1933",
        ["Loch Ness, Scotland", 57.32, -4.42],
        "unresolved",
        "Aldie Mackay's sighting",
        "A hotel manager reported a whale-like shape rolling in the loch. The local report started the modern legend.",
        "Inverness Courier, 2 May 1933"
      ),
      r(
        1933,
        "22 July 1933",
        ["Loch Ness, Scotland", 57.25, -4.49],
        "unresolved",
        "George Spicer's sighting",
        "He and his wife said a long-necked animal crossed the road in front of their car.",
        "Inverness Courier, August 1933"
      ),
      r(
        1934,
        "April 1934",
        ["Loch Ness, Scotland", 57.3, -4.45],
        "hoax",
        "The Surgeon's Photograph",
        "The most famous Nessie picture was a toy submarine with a modelled head. Christian Spurling confessed to helping make it.",
        "Daily Mail, 1934; confession made public in 1994"
      ),
      r(
        2018,
        "2018–2019",
        ["Loch Ness, Scotland", 57.33, -4.43],
        "explained",
        "Environmental DNA survey",
        "Neil Gemmell's team tested about 250 water samples. They could not rule out large eels but found no sign of a giant reptile.",
        "University of Otago, September 2019"
      )
    ],
    "Nessie"
  ),
  being(
    "the-rake",
    "The Rake",
    "🩻",
    "A pale, hairless, crouching figure with long claws, seen at the foot of the bed.",
    "Invented online. The 'old witness accounts' in the story were written as fiction, so there are no real sightings to record.",
    [
      r(
        2005,
        "Late 2005",
        ["Online (4chan)"],
        "fiction",
        "Created by forum users",
        "Anonymous users designed a new monster together. The story then spread as a creepypasta and some readers took it as real.",
        "4chan /b/ thread; Know Your Meme"
      )
    ]
  ),
  being(
    "dog-man",
    "Dog-Man",
    "🐕",
    "A man's body with a dog's head, about 2 metres tall.",
    "Dog-headed people were reported by ancient and medieval travellers. The modern version belongs to the American Midwest.",
    [
      r(
        -400,
        "About 400 BCE",
        ["Mountains of India, as told in Persia", 31, 77],
        "folklore",
        "Dog-headed people of Ctesias",
        "A Greek doctor at the Persian court wrote of mountain people with dogs' heads who barked instead of speaking.",
        "Ctesias, Indica"
      ),
      r(
        1887,
        "1887",
        ["Wexford County, Michigan, USA", 44.33, -85.58],
        "folklore",
        "First Michigan Dogman story",
        "Two lumberjacks are said to have met a creature with a man's body and a dog's head.",
        "Local legend, no record from the time known"
      ),
      r(
        1987,
        "1987",
        ["Traverse City, Michigan, USA", 44.76, -85.62],
        "fiction",
        "'The Legend' goes on air",
        "DJ Steve Cook played a song about a dogman as an April Fools' joke. Listeners then phoned in with sightings of their own.",
        "WTCM radio"
      ),
      r(
        1989,
        "1989–1991",
        ["Bray Road, Elkhorn, Wisconsin, USA", 42.68, -88.5],
        "unresolved",
        "Beast of Bray Road",
        "Several drivers reported a large, wolf-like animal that could stand upright. Reporter Linda Godfrey collected the accounts.",
        "The Week (Walworth County), 29 December 1991"
      )
    ],
    "Dogman, Cynocephalus"
  ),
  being(
    "leviathans",
    "Leviathans",
    "🐉",
    "A vast, armoured sea serpent that no human can master.",
    "Named in the Hebrew Bible and related to the older sea serpent Lotan from Ugarit. Later sailors used the idea for anything huge in the sea.",
    [
      r(
        -1300,
        "About 1300 BCE",
        ["Ugarit (Ras Shamra), Syria", 35.6, 35.78],
        "myth",
        "Lotan, the twisting serpent",
        "Clay tablets tell how a seven-headed sea serpent was defeated.",
        "The Baal Cycle"
      ),
      r(
        -500,
        "About 6th–4th century BCE",
        ["Hebrew Bible"],
        "myth",
        "Leviathan in the Book of Job",
        "God describes a creature with armoured scales and breath like fire to show Job the limits of human power.",
        "Job 41"
      ),
      r(
        1734,
        "6 July 1734",
        ["Off the coast of Greenland", 64.2, -52.5],
        "explained",
        "The Egede sea monster",
        "Those on board saw a 'most terrible creature' longer than the ship. A 2005 study argues that it was a whale.",
        "Hans and Poul Egede"
      ),
      r(
        1817,
        "August 1817",
        ["Gloucester, Massachusetts, USA", 42.61, -70.66],
        "unresolved",
        "Gloucester sea serpent",
        "Many townspeople saw a long, humped animal in the harbour. Sworn statements were taken from witnesses.",
        "Linnaean Society of New England"
      ),
      r(
        1848,
        "6 August 1848",
        ["South Atlantic Ocean", -24.73, 9.37],
        "unresolved",
        "HMS Daedalus sea serpent",
        "Captain Peter M'Quhae and his officers watched a long animal pass their ship. A whale is the usual modern suggestion.",
        "Captain's report to the Admiralty"
      )
    ]
  ),
  being(
    "leprechauns",
    "Leprechauns",
    "🍀",
    "A small, solitary shoemaker who guards a hidden pot of gold.",
    "Medieval Irish tales describe them as water spirits called lúchorpáin. Early descriptions dress them in red, not green.",
    [
      r(
        750,
        "About 8th century",
        ["Ulster, Ireland", 54.6, -6.7],
        "folklore",
        "King Fergus and the lúchorpáin",
        "Small water sprites try to carry off a sleeping king. He catches them and wins a wish. It is the earliest known leprechaun tale.",
        "Saga of Fergus mac Léti"
      ),
      r(
        1964,
        "30 June 1964",
        ["Kensington, Liverpool, UK", 53.41, -2.95],
        "unresolved",
        "Liverpool leprechaun craze",
        "Children said they saw little men at a bowling green. Crowds of children searched the parks for days.",
        "Liverpool Echo, July 1964"
      ),
      r(
        2006,
        "March 2006",
        ["Crichton, Mobile, Alabama, USA", 30.71, -88.09],
        "hoax",
        "Crichton Leprechaun",
        "Crowds gathered around a tree and a TV report went viral. A man later said that it was him, in costume, as a prank.",
        "WPMI-TV, 14 March 2006"
      )
    ]
  ),
  being(
    "harpy",
    "Harpy",
    "🦅",
    "A bird with a woman's face, as fast as the storm winds.",
    "In early Greek stories they are wind spirits who snatch people away. The name means 'snatchers'.",
    [
      r(
        -250,
        "3rd century BCE (text)",
        ["Salmydessus, Thrace (now Kıyıköy, Türkiye)", 41.63, 28.1],
        "myth",
        "The harpies torment King Phineus",
        "They steal and foul the blind king's food until two of the Argonauts chase them off.",
        "Apollonius, Argonautica 2"
      ),
      r(
        -19,
        "19 BCE (text)",
        ["Strofades Islands, Greece", 37.25, 21.01],
        "myth",
        "Aeneas lands on the harpies' island",
        "The harpies raid the Trojans' feast and Celaeno curses them with hunger.",
        "Virgil, Aeneid 3"
      ),
      r(
        1784,
        "October 1784",
        ["Paris, France", 48.857, 2.352],
        "hoax",
        "The harpy of Chile",
        "Prints claimed that a harpy had been captured at a lake in Chile. The story was invented, and the image was soon used to mock Marie Antoinette.",
        "Paris engravings, 1784"
      )
    ]
  ),
  being(
    "cryptids",
    "Cryptids",
    "🔎",
    "Any animal that people report but science has not confirmed.",
    "An umbrella term coined in 1983. Most cases are misidentified animals, but a few 'legends' turned out to be real.",
    [
      r(
        1901,
        "1901",
        ["Ituri Forest, DR Congo", 1.5, 28.5],
        "explained",
        "The okapi is confirmed",
        "Europeans doubted reports of an 'African unicorn' until Harry Johnston sent skins and a skull to London.",
        "Zoological Society of London"
      ),
      r(
        1909,
        "16–23 January 1909",
        ["Pine Barrens, New Jersey, USA", 39.8, -74.5],
        "hoax",
        "Jersey Devil week",
        "Hundreds reported a winged, hoofed creature and its tracks. Schools closed. Showmen later displayed a kangaroo with fake wings.",
        "Philadelphia newspapers, 1909"
      ),
      r(
        1938,
        "December 1938",
        ["East London, South Africa", -33.02, 27.9],
        "explained",
        "The coelacanth is found alive",
        "Marjorie Courtenay-Latimer spotted a fish thought extinct for 66 million years in a trawler's catch.",
        "Nature, 1939"
      ),
      r(
        1948,
        "1940s",
        ["Ziro Valley, Arunachal Pradesh, India", 27.59, 93.83],
        "folklore",
        "The Buru",
        "Apatani elders described large lizard-like animals that once lived in their marsh. A 1948 expedition to a nearby valley found none.",
        "Ralph Izzard, The Hunt for the Buru"
      ),
      r(
        1995,
        "August 1995",
        ["Canóvanas, Puerto Rico", 18.38, -65.9],
        "explained",
        "Chupacabra",
        "Madelyne Tolentino described a spiny, big-eyed creature during a wave of livestock deaths. Her description closely matches the alien in the film Species.",
        "Benjamin Radford's investigation, 2011"
      ),
      r(
        2001,
        "May 2001",
        ["Delhi, India", 28.66, 77.27],
        "explained",
        "Monkey Man of Delhi",
        "More than 350 sightings and about 60 injuries were reported in the city. Researchers describe it as mass hysteria.",
        "Delhi Police; Indian Journal of Medical Sciences, 2003"
      )
    ]
  ),
  being(
    "fairy",
    "Fairy",
    "🧚",
    "From tiny winged figures to human-sized people of a hidden world.",
    "Older fairies were feared, not cute. The small winged version became popular in Victorian times.",
    [
      r(
        1691,
        "1691–1692",
        ["Aberfoyle, Scotland", 56.18, -4.38],
        "folklore",
        "Robert Kirk's Secret Commonwealth",
        "A minister wrote down his parishioners' accounts of fairies as fact. Legend says that they took him in 1692.",
        "The Secret Commonwealth"
      ),
      r(
        1895,
        "March 1895",
        ["Ballyvadlea, County Tipperary, Ireland", 52.45, -7.65],
        "explained",
        "The death of Bridget Cleary",
        "Her husband killed her, claiming that fairies had swapped her for a changeling. He was convicted of manslaughter.",
        "Irish court records, 1895"
      ),
      r(
        1917,
        "1917–1920",
        ["Cottingley, West Yorkshire, UK", 53.83, -1.82],
        "hoax",
        "Cottingley Fairies",
        "Two cousins' photos convinced Arthur Conan Doyle. In 1983 they admitted the fairies were paper cut-outs.",
        "The Strand Magazine, 1920"
      )
    ]
  ),
  being(
    "gnome",
    "Gnome",
    "🍄",
    "A small, bearded earth-dweller who guards underground treasure.",
    "Invented as an 'earth elemental' by the Swiss doctor Paracelsus in the 1500s. Garden gnomes came from Germany in the 1800s.",
    [
      r(
        1566,
        "1566 (published)",
        ["Basel, Switzerland", 47.56, 7.59],
        "folklore",
        "Paracelsus names the gnome",
        "He described beings that move through solid earth as fish move through water.",
        "Liber de Nymphis"
      ),
      r(
        1979,
        "23 September 1979",
        ["Wollaton Park, Nottingham, UK", 52.95, -1.21],
        "unresolved",
        "Wollaton gnomes",
        "A group of children said about 60 gnomes drove small cars around the park at dusk. They were interviewed within two days.",
        "School interview transcript; Simon Young"
      )
    ]
  ),
  being(
    "djinn",
    "Djinn",
    "🧞",
    "Unseen beings made from smokeless fire who can be good or bad.",
    "Older than Islam and part of Islamic belief, where they have free will like humans.",
    [
      r(
        620,
        "About 620",
        ["Mosque of the Jinn, Mecca", 21.433, 39.829],
        "myth",
        "The jinn who listened",
        "A group of jinn hears the Quran and believes. The mosque marks the traditional place.",
        "Quran, Surah 72 (Al-Jinn)"
      ),
      r(
        1977,
        "Since the 1970s",
        ["Feroz Shah Kotla, Delhi, India", 28.635, 77.245],
        "folklore",
        "Letters to the djinns",
        "Visitors leave written wishes for the djinns in the alcoves of this 14th-century fort, mostly on Thursdays.",
        "Anand Vivek Taneja, Jinnealogy"
      )
    ],
    "Jinn, genie"
  ),
  being(
    "ghosts",
    "Ghosts",
    "👻",
    "The spirit of a dead person, seen, heard or felt by the living.",
    "Reported in nearly every culture on record. No case has been confirmed under controlled conditions.",
    [
      r(
        100,
        "About 100 CE (written)",
        ["Athens, Greece", 37.98, 23.73],
        "folklore",
        "Athenodorus and the chained ghost",
        "A philosopher rents a haunted house and follows a ghost in chains to buried bones. The haunting ends after a proper burial.",
        "Pliny the Younger, Letters 7.27"
      ),
      r(
        1936,
        "19 September 1936",
        ["Raynham Hall, Norfolk, UK", 52.79, 0.79],
        "unresolved",
        "The Brown Lady photograph",
        "Two magazine photographers captured a veiled shape on the stairs. Sceptics suggest a double exposure or light leak.",
        "Country Life, December 1936"
      ),
      r(
        1929,
        "1929–1939",
        ["Borley Rectory, Essex, UK", 52.05, 0.69],
        "explained",
        "The 'most haunted house in England'",
        "Harry Price reported bells, writing and a phantom nun. A 1956 review accused him of faking some of the events.",
        "Daily Mirror; Dingwall, Goldney and Hall, 1956"
      )
    ],
    "Spirits, phantoms"
  ),
  being(
    "poltergeists",
    "Poltergeists",
    "🪑",
    "An unseen force that knocks, throws objects and moves furniture.",
    "German for 'noisy ghost'. Cases often centre on one young person in the house.",
    [
      r(
        1662,
        "1662–1663",
        ["Tidworth, Wiltshire, UK", 51.24, -1.66],
        "folklore",
        "Drummer of Tedworth",
        "Night-time drumming began after a magistrate confiscated a drum. Sceptics at the time suspected a trick.",
        "Joseph Glanvill, Saducismus Triumphatus"
      ),
      r(
        1817,
        "1817–1821",
        ["Adams, Tennessee, USA", 36.58, -87.06],
        "folklore",
        "Bell Witch",
        "A voice and unseen hands are said to have tormented the Bell family. Most details come from a book written decades later.",
        "M. V. Ingram, 1894"
      ),
      r(
        1967,
        "1967–1968",
        ["Rosenheim, Germany", 47.856, 12.12],
        "unresolved",
        "Rosenheim poltergeist",
        "Lights swung and phones dialled themselves in a law office until a young employee left. Critics point to possible tricks.",
        "Hans Bender, Freiburg"
      ),
      r(
        1977,
        "1977–1979",
        ["Enfield, London, UK", 51.66, -0.04],
        "unresolved",
        "Enfield poltergeist",
        "A police officer said she saw a chair slide. The girls admitted faking some events, and investigators still disagree about the rest.",
        "Society for Psychical Research"
      )
    ]
  ),
  being(
    "grim-reapers",
    "Grim Reapers",
    "💀",
    "A hooded skeleton with a scythe who comes for the dying.",
    "Death was drawn as a skeleton across Europe after the Black Death. The English name 'Grim Reaper' dates from the 1800s.",
    [
      r(
        1425,
        "1424–1425",
        ["Holy Innocents' Cemetery, Paris, France", 48.861, 2.348],
        "folklore",
        "The Danse Macabre mural",
        "A famous painting showed skeletons leading people of every rank to the grave.",
        "Cemetery mural, destroyed in 1669"
      ),
      r(
        1847,
        "19th century",
        ["Brittany, France", 48.2, -3.5],
        "folklore",
        "The Ankou",
        "In Breton villages, hearing the creaking cart of this hatted figure meant that someone would die.",
        "Anatole Le Braz, 1893"
      ),
      r(
        2001,
        "2001",
        ["Tepito, Mexico City, Mexico", 19.45, -99.13],
        "folklore",
        "Santa Muerte's public shrine",
        "Enriqueta Romero put her statue of 'Holy Death' on the street. Devotion has since grown to millions.",
        "R. Andrew Chesnut, Devoted to Death"
      )
    ]
  ),
  being(
    "demon",
    "Demon",
    "👹",
    "A harmful spirit, sometimes said to enter and control a person.",
    "Found in most religions. Doctors usually link possession cases to illness, trauma or suggestion.",
    [
      r(
        -700,
        "1st millennium BCE",
        ["Mesopotamia (now Iraq)", 33, 44],
        "myth",
        "Pazuzu, king of wind demons",
        "A frightening demon whose image was worn to drive off worse ones, especially to protect mothers.",
        "Assyrian and Babylonian amulets"
      ),
      r(
        1634,
        "1632–1634",
        ["Loudun, France", 47.01, 0.08],
        "explained",
        "Loudun possessions",
        "Nuns said that demons possessed them. The priest Urbain Grandier was burned. Historians see politics and mass hysteria.",
        "French trial records"
      ),
      r(
        1949,
        "1949",
        ["St. Louis, Missouri, USA", 38.63, -90.2],
        "unresolved",
        "'Roland Doe' exorcism",
        "Priests performed rites over a 13- or 14-year-old boy for weeks. It inspired The Exorcist. Sceptics suspect that he was acting out.",
        "Priest's diary; Washington Post, 1949"
      )
    ]
  ),
  being(
    "satan",
    "Satan",
    "😈",
    "The tempter and adversary. Horns and hooves come from later art.",
    "In Hebrew the word means 'accuser'. He became the chief enemy of God in Christian and Islamic tradition, where he is also called Iblis.",
    [
      r(
        30,
        "1st century CE",
        ["Judaean Desert", 31.87, 35.43],
        "myth",
        "The temptation of Jesus",
        "Satan tests Jesus three times during a 40-day fast and is refused.",
        "Matthew 4; Luke 4"
      ),
      r(
        1521,
        "1521–1522",
        ["Wartburg Castle, Eisenach, Germany", 50.966, 10.306],
        "folklore",
        "Luther's ink pot",
        "Legend says that Martin Luther threw ink at the Devil while translating the New Testament. The stain was topped up for tourists.",
        "Later German tradition"
      ),
      r(
        1692,
        "1692–1693",
        ["Salem, Massachusetts, USA", 42.52, -70.9],
        "explained",
        "Salem witch trials",
        "Accusers said that people had signed the Devil's book. Nineteen were hanged. The colony later admitted that the trials were wrong.",
        "Massachusetts court records"
      ),
      r(
        1855,
        "8–9 February 1855",
        ["Exe Estuary, Devon, UK", 50.63, -3.43],
        "unresolved",
        "The Devil's Footprints",
        "Hoof-like marks ran for miles across fresh snow, even over roofs. Animals and hoaxers are both suspected.",
        "The Times and local press, 1855"
      )
    ],
    "The Devil, Lucifer, Iblis"
  ),
  being(
    "aliens",
    "Aliens",
    "👽",
    "Often small and grey with large black eyes, or known only by their craft.",
    "In 2024 the US Pentagon's review office said it had found no evidence that any sighting was extraterrestrial technology.",
    [
      r(
        1947,
        "24 June 1947",
        ["Mount Rainier, Washington, USA", 46.85, -121.76],
        "unresolved",
        "Kenneth Arnold's nine objects",
        "A pilot saw nine bright objects flying in a line. Press reports of his description gave us 'flying saucer'.",
        "East Oregonian, June 1947"
      ),
      r(
        1947,
        "July 1947",
        ["Roswell, New Mexico, USA", 33.39, -104.52],
        "explained",
        "Roswell incident",
        "The army announced a 'flying disc', then a weather balloon. In the 1990s it said the debris was from Project Mogul, a secret spy balloon.",
        "US Air Force reports, 1994 and 1997"
      ),
      r(
        1961,
        "19–20 September 1961",
        ["White Mountains, New Hampshire, USA", 44.1, -71.68],
        "unresolved",
        "Betty and Barney Hill",
        "The couple reported a craft and lost time, then recalled an abduction under hypnosis. It was the first widely known abduction story.",
        "John G. Fuller, The Interrupted Journey"
      ),
      r(
        1994,
        "16 September 1994",
        ["Ariel School, Ruwa, Zimbabwe", -17.89, 31.24],
        "unresolved",
        "Ariel School sighting",
        "About 60 pupils said they saw a craft and figures near the playground. Sceptics suggest mass suggestion.",
        "BBC; John Mack interviews"
      ),
      r(
        1997,
        "13 March 1997",
        ["Phoenix, Arizona, USA", 33.45, -112.07],
        "explained",
        "Phoenix Lights",
        "Thousands saw lights over the state. The later row of lights was traced to military flares, and the earlier V shape was probably aircraft.",
        "Arizona press; US Air National Guard"
      ),
      r(
        2004,
        "14 November 2004",
        ["Off San Diego, Pacific Ocean", 31.3, -117.3],
        "unresolved",
        "USS Nimitz 'Tic Tac'",
        "Navy pilots chased a smooth white object that moved in ways they could not explain. The video was officially released in 2020.",
        "US Department of Defense"
      )
    ],
    "Extraterrestrials, UFOs / UAP"
  )
];
