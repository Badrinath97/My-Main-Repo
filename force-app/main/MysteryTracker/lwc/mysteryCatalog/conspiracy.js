/**
 * Conspiracy theories: the ones asked for first, then other major ones.
 *
 * Each has dated milestones, with what the evidence says.
 */
import { EPSTEIN_PEOPLE } from "./epsteinPeople";
import { UNDATED, being, from, wiki } from "./record";

const site = from("Publisher's website", "https://rolandveyden.com/");
const amazon = from(
  "Amazon listing",
  "https://www.amazon.com.au/Erased-Reality-Truth-Beyond-Ice/dp/B0HXXFHNS5"
);
const storygraph = from(
  "The StoryGraph listing",
  "https://app.thestorygraph.com/books/35ab0b09-ad43-40d2-b0dc-504cd11007b0"
);
const ANTARCTICA = ["Antarctica", -79.77, -82.9];

const BOOK = [
  site(
    2026,
    "In the book, no date",
    ANTARCTICA,
    "fiction",
    "Lost beyond the ice",
    "Veyden goes to Antarctica to solve one mystery and disappears beyond the ice. What happens there links things that seemed to have nothing in common."
  ),
  storygraph(
    2026,
    "In the book, no date",
    ANTARCTICA,
    "fiction",
    "A hidden civilisation",
    "People are said to live beyond Antarctica, kept secret from the rest of the world."
  ),
  storygraph(
    2026,
    "In the book, no date",
    ["Worldwide"],
    "fiction",
    "History collapses in cycles",
    "Civilisation is said to be wiped out and its past erased again and again. The book warns that the next time is near."
  ),
  site(
    2026,
    "In the book, no date",
    ["Everywhere"],
    "fiction",
    "The six laws",
    'Five laws are explained: perception, belief, attention, repetition and possibility. A sixth, "the forbidden law", is kept from him.'
  ),
  site(
    2026,
    "In the book, no date",
    ["Everywhere"],
    "fiction",
    "Thought shapes reality",
    'Consciousness, intuition and the pineal gland or "third eye" are presented as parts of one hidden system.'
  ),
  site(
    2026,
    "In the book, no date",
    ["Everywhere"],
    "fiction",
    "Entities, AI and the future",
    "Unseen beings and artificial intelligence belong to the same system. A reader also mentions Epstein and an elixir of youth in part four."
  ),
  amazon(
    2026,
    "2026",
    ["Online"],
    "proven",
    "The book goes on sale",
    "It is sold as an ebook, audiobook and paperback. Amazon lists it as speculative fiction, while a reader site has it under non-fiction."
  ),
  site(
    2026,
    "2026",
    ["Online"],
    "claim",
    "Is Roland Veyden real?",
    "The publisher, Royal Digital LLC, gives no life story, dates or photo that can be checked. No record of the author or the expedition was found outside the book's own marketing."
  )
];

const decoy = wiki("Political_decoy");
const CLONES = [
  decoy(
    1944,
    "May 1944",
    ["Gibraltar and Algiers", 36.14, -5.353],
    "proven",
    "Montgomery's double",
    "An actor, Clifton James, played the British general to mislead Germany before D-Day. Real doubles like this make later stories easier to believe."
  ),
  wiki("Paul_is_dead")(
    1969,
    "1966 to 1969",
    ["Detroit, USA", 42.331, -83.046],
    "hoax",
    "Paul is dead",
    "Paul McCartney was said to have died in 1966 and been replaced. A radio call and a joke article in October 1969 made it famous. The writer said he made up many of the clues, and McCartney told Life magazine he was alive."
  ),
  wiki("Dolly_(sheep)")(
    1996,
    "5 July 1996",
    ["Roslin Institute, Scotland", 55.866, -3.199],
    "proven",
    "Dolly the sheep",
    "The first mammal cloned from an adult cell. She was the only success in 277 attempts, and showed that cloning is real but very hard."
  ),
  decoy(
    1998,
    "1998",
    ["Moscow, Russia", 55.752, 37.617],
    "claim",
    "Yeltsin's double",
    "A member of parliament asked for an inquiry into claims that a double had replaced the president after heart surgery."
  ),
  wiki("Clonaid")(
    2002,
    "27 December 2002",
    ["Hollywood, Florida, USA", 26.011, -80.149],
    "claim",
    "Clonaid's baby Eve",
    "A company tied to the Raelian movement announced the first human clone. It never showed a child, a mother or a DNA test."
  ),
  decoy(
    2003,
    "2003",
    ["Baghdad, Iraq", 33.315, 44.366],
    "claim",
    "Saddam Hussein's doubles",
    "A television programme claimed he used several. His own doctor called it nonsense."
  ),
  wiki("Human_cloning")(
    2006,
    "2004 to 2006",
    ["Seoul, South Korea", 37.46, 126.952],
    "hoax",
    "Faked human embryo clones",
    "Hwang Woo-suk claimed stem cells from cloned human embryos. The journal Science withdrew both papers because data was made up."
  ),
  wiki("Avril_Lavigne_replacement_conspiracy_theory")(
    2011,
    "2011, again in 2017",
    ["Brazil"],
    "hoax",
    'Avril Lavigne and "Melissa"',
    "A blog said the singer died in 2003 and was replaced. Its first line said it was written to show how believable such stories can look. Lavigne has denied it."
  ),
  wiki("Human_cloning")(
    2013,
    "2013",
    ["Oregon, USA", 45.5, -122.69],
    "proven",
    "Stem cells from cloned human embryos",
    "Scientists made stem cells this way for medical research. No cloned person has ever been shown to exist."
  ),
  from(
    "Grunge",
    "https://www.grunge.com/980229/bizarre-conspiracy-theories-of-how-these-celebs-had-real-life-clones/"
  )(
    2015,
    "2010s",
    ["Online"],
    "claim",
    "Secret cloning centres",
    "A man claimed that famous people are cloned at hidden underground sites. He offered only his own story."
  ),
  wiki("Melania_Trump_replacement_conspiracy_theory")(
    2017,
    "From October 2017",
    ["Washington, USA", 38.898, -77.037],
    "claim",
    "Melania Trump's double",
    "A joking tweet grew into a claim that a stand-in appears in public. It returned in 2018, 2019, 2020 and 2024. The White House denied it."
  ),
  wiki("Human_cloning")(
    2018,
    "January 2018",
    ["Shanghai, China", 31.23, 121.474],
    "proven",
    "Cloned monkeys",
    "Two macaques, Zhong Zhong and Hua Hua, were the first primates cloned by Dolly's method."
  ),
  from(
    "PolitiFact, January 2023",
    "https://www.politifact.com/factchecks/2023/jan/24/viral-image/the-resemblance-is-purely-coincidental-these-pictu/"
  )(
    2023,
    "January 2023",
    ["Online"],
    "explained",
    "Old photos of famous faces",
    "Lookalikes in old pictures were shared as proof of cloning. Fact checkers rated it false: strangers can share enough genes to look alike."
  ),
  wiki("They_Cloned_Tyrone")(
    2023,
    "July 2023",
    ["Atlanta, USA", 33.749, -84.388],
    "fiction",
    "They Cloned Tyrone",
    "A film about a secret cloning plot in a Black neighbourhood. Critics linked its theme to the real Tuskegee study."
  ),
  from(
    "Yahoo News UK",
    "https://uk.news.yahoo.com/kanye-west-cloned-inside-internet-110312782.html"
  )(
    2024,
    "2024",
    ["Online"],
    "claim",
    "Kanye West's clone",
    "The claim that the rapper was replaced spread again after a podcast. There is no evidence."
  )
];

const reptiles = wiki("Reptilian_conspiracy_theory");
const icke = wiki("David_Icke");
const REPTILIANS = [
  reptiles(
    1888,
    "1888",
    ["London, England", 51.507, -0.128],
    "folklore",
    "Blavatsky's dragon-men",
    'The Secret Doctrine describes "dragon-men" of a lost continent. Later writers borrowed from it.'
  ),
  reptiles(
    1929,
    "1929",
    ["Texas, USA"],
    "fiction",
    "The serpent men",
    "Robert E. Howard's story The Shadow Kingdom has snake people who take human form and rule. A historian of these theories sees it as the likely origin."
  ),
  from("Los Angeles Almanac", "https://www.laalmanac.com/mysterious/my02.php")(
    1934,
    "29 January 1934",
    ["Fort Moore Hill, Los Angeles", 34.058, -118.243],
    "claim",
    "The lizard city under Los Angeles",
    'G. Warren Shufelt told the Los Angeles Times he had found tunnels and gold with a "radio X-ray". He dug a deep shaft and found nothing.'
  ),
  reptiles(
    1945,
    "1940s",
    ["Colorado, USA"],
    "fiction",
    "The Emerald Tablets",
    "Maurice Doreal wrote of an old serpent race. He probably took the idea from Howard's story, and later authors treated it as fact."
  ),
  reptiles(
    1967,
    "December 1967",
    ["Ashland, Nebraska, USA", 41.039, -96.368],
    "claim",
    "The policeman and the lizard crew",
    "Officer Herbert Schirmer said under hypnosis that slightly reptile-like beings took him aboard a craft. Sceptics do not accept it."
  ),
  reptiles(
    1999,
    "1999",
    ["England"],
    "claim",
    "The Biggest Secret",
    "David Icke wrote that shape-shifting reptiles from the constellation Draco rule the world as politicians and royals. No evidence has ever been shown."
  ),
  icke(
    2000,
    "1994 to today",
    ["Worldwide"],
    "explained",
    "The link to antisemitism",
    "Icke praised the forged Protocols of the Elders of Zion and called the Rothschild family reptiles. Critics say the story repeats old hatred of Jews in new words. He denies this."
  ),
  reptiles(
    2003,
    "12 September 2003",
    ["Ontario, Canada", 43.653, -79.383],
    "explained",
    'The "reptilian kitten-eater"',
    'A party\'s press release called its rival "an evil reptilian kitten-eater from another planet". It was a joke.'
  ),
  reptiles(
    2008,
    "2008",
    ["Minnesota, USA", 44.954, -93.09],
    "explained",
    "A vote for Lizard People",
    'A voter wrote "Lizard People" on a ballot in a very close Senate race. They later said it was a joke.'
  ),
  reptiles(
    2013,
    "March 2013",
    ["Washington, USA", 38.904, -77.017],
    "explained",
    "The shape-shifting guard",
    "A blurred video of a security guard was called proof of a reptile. The White House answered with a joke, and poor video quality explains it."
  ),
  reptiles(
    2013,
    "April 2013",
    ["United States"],
    "proven",
    "4% say they believe it",
    "A poll asked American voters whether reptilian people control the world. 4% said yes."
  ),
  icke(
    2020,
    "May to November 2020",
    ["Online"],
    "proven",
    "Icke removed from social media",
    "Facebook, YouTube and then Twitter closed his accounts over false claims about COVID-19."
  ),
  wiki("2020_Nashville_bombing")(
    2020,
    "25 December 2020",
    ["Nashville, USA", 36.164, -86.776],
    "proven",
    "The Nashville bombing",
    "The FBI found that the bomber acted alone and meant to end his own life. His writings included belief in reptilians. The FBI did not call it terrorism."
  ),
  reptiles(
    2022,
    "October 2022",
    ["The Hague, Netherlands", 52.08, 4.31],
    "claim",
    '"Governed by evil reptiles"',
    "The Dutch politician Thierry Baudet said this in an interview."
  ),
  icke(
    2022,
    "November 2022",
    ["Amsterdam, Netherlands", 52.37, 4.9],
    "proven",
    "Icke banned from much of Europe",
    "The Netherlands barred him for two years, which covered the whole Schengen area."
  )
];

const flat = wiki("Modern_flat_Earth_beliefs");
const expeditions = wiki("List_of_Antarctic_expeditions");
const ICE_WALL = [
  wiki("Flat_Earth")(
    -240,
    "About 240 BCE",
    ["Alexandria, Egypt", 31.2, 29.919],
    "proven",
    "The round Earth is measured",
    "Eratosthenes worked out the size of the globe from shadows. Aristotle had already given evidence that it is round."
  ),
  expeditions(
    1774,
    "30 January 1774",
    ["Southern Ocean", -71.17, -106.9],
    "proven",
    "Cook is stopped by ice",
    "James Cook sailed further south than anyone before and turned back at thick ice. This is often quoted as proof of a wall."
  ),
  expeditions(
    1832,
    "1830 to 1833",
    ["Around Antarctica"],
    "proven",
    "Sailing all the way round",
    "John Biscoe went around the continent. The trip is far shorter than the rim of a flat disc would be."
  ),
  wiki("Ross_Ice_Shelf")(
    1841,
    "28 January 1841",
    ["Ross Ice Shelf", -78.0, 180],
    "explained",
    "The real wall of ice",
    "James Clark Ross found an ice cliff 15 to 50 metres high and more than 600 km long. It is the edge of a floating ice shelf, and explorers have climbed and crossed it since 1908."
  ),
  flat(
    1849,
    "1849",
    ["Bedford Level, England", 52.5, 0.22],
    "claim",
    "The ice wall theory begins",
    "Samuel Rowbotham wrote that the Earth is a flat disc with the North Pole in the middle and a wall of ice around the edge."
  ),
  flat(
    1870,
    "1870",
    ["Bedford Level, England", 52.5, 0.22],
    "explained",
    "The canal test repeated",
    "Alfred Russel Wallace repeated Rowbotham's test and allowed for the bending of light. It showed a curve."
  ),
  expeditions(
    1911,
    "14 December 1911",
    ["South Pole", -90, 0],
    "proven",
    "People reach the South Pole",
    "Roald Amundsen's team got there first. On a flat map there is no such place."
  ),
  wiki("Operation_Highjump")(
    1947,
    "1946 to 1947",
    ["Little America, Antarctica", -78.57, -163.8],
    "proven",
    "Operation Highjump",
    "The US Navy sent 4,700 people, 13 ships and 33 aircraft to train and map. Theories say it fought hidden enemies or found land beyond the ice. No record supports this."
  ),
  flat(
    1956,
    "1956",
    ["Dover, England", 51.128, 1.313],
    "proven",
    "The Flat Earth Society",
    "Samuel Shenton founded it. Its later model has an ice wall about 45 metres high."
  ),
  wiki("Commonwealth_Trans-Antarctic_Expedition")(
    1958,
    "2 March 1958",
    ["Scott Base, Antarctica", -77.849, 166.768],
    "proven",
    "First crossing by land",
    "Vivian Fuchs's team crossed 3,473 km in 99 days by way of the South Pole and came out on the other side."
  ),
  wiki("Antarctic_Treaty_System")(
    1959,
    "1 December 1959",
    ["Washington, USA", 38.904, -77.017],
    "explained",
    "The Antarctic Treaty",
    "Believers say it exists to keep people away from the edge. It keeps the continent for peaceful science, and tourists visit every year."
  ),
  flat(
    2017,
    "From the 2010s",
    ["Online"],
    "claim",
    "NASA guards the wall",
    "The best known modern version says armed guards stop anyone from going near. Nobody has shown any such guards."
  ),
  flat(
    2018,
    "10 June 2018",
    ["Salton Sea, California, USA", 33.3, -115.85],
    "explained",
    "Targets across a lake",
    "Sceptics and believers watched boats and targets together. The bottoms vanished first, as on a globe."
  ),
  wiki("The_Final_Experiment_(expedition)")(
    2024,
    "14 to 17 December 2024",
    ["Union Glacier, Antarctica", -79.77, -82.9],
    "explained",
    "The Final Experiment",
    "Flat-Earth believers were flown to Antarctica and saw the sun stay up for 24 hours, which their map does not allow. Those present agreed it was real. Others said it was filmed on a set."
  ),
  from("Common online claim")(
    UNDATED,
    "Shared online, no date",
    ["Beyond Antarctica"],
    "claim",
    "More land beyond the wall",
    "Maps show secret continents outside the ice. They come from art and fiction, and satellites and flights show none."
  )
];

const illuminati = wiki("Illuminati");
const nwo = wiki("New_World_Order_conspiracy_theory");
const popular = wiki("Illuminati_in_popular_culture");
const ILLUMINATI = [
  illuminati(
    1776,
    "1 May 1776",
    ["Ingolstadt, Bavaria", 48.766, 11.426],
    "proven",
    "The real Illuminati",
    "Professor Adam Weishaupt and four students founded a secret society against superstition and church control of public life."
  ),
  illuminati(
    1781,
    "January 1781",
    ["Bavaria"],
    "proven",
    "The secret masters are invented",
    "Weishaupt admitted to a leading member that the order's ancient origin and hidden superiors were made up."
  ),
  nwo(
    1782,
    "1782 and 1935",
    ["Washington, USA", 38.904, -77.017],
    "explained",
    "The eye and the pyramid",
    'The Great Seal, later put on the dollar bill, is read as an Illuminati sign. The Latin means "new order of the ages", and the eye was a common symbol of God.'
  ),
  illuminati(
    1785,
    "1784 to 1790",
    ["Munich, Bavaria", 48.137, 11.575],
    "proven",
    "The order is banned",
    "The ruler of Bavaria outlawed it in several edicts and its papers were seized and printed. There is no evidence that it survived."
  ),
  illuminati(
    1797,
    "1797 to 1798",
    ["France", 48.857, 2.352],
    "claim",
    "Blamed for the French Revolution",
    "John Robison and Augustin Barruel wrote that the order lived on and caused the revolution. This is where the conspiracy theory starts."
  ),
  illuminati(
    1798,
    "May 1798",
    ["Massachusetts, USA", 42.376, -71.061],
    "claim",
    "The scare reaches America",
    "The preacher Jedidiah Morse warned of Illuminati plots in the new country."
  ),
  nwo(
    1960,
    "1960s",
    ["United States"],
    "claim",
    "One world government",
    "The John Birch Society said a small group controlled both the American and the Soviet governments."
  ),
  from(
    "Wikipedia, The Illuminatus! Trilogy",
    "https://en.wikipedia.org/wiki/The_Illuminatus!_Trilogy"
  )(
    1975,
    "1975",
    ["United States"],
    "fiction",
    "The Illuminatus! novels",
    "Robert Shea and Robert Anton Wilson mixed every conspiracy theory into a comic story. It made the name popular again."
  ),
  from(
    "Wikipedia, Illuminati (game)",
    "https://en.wikipedia.org/wiki/Illuminati_(game)"
  )(
    1982,
    "1982 and 1994",
    ["Austin, USA", 30.267, -97.743],
    "fiction",
    "The card game",
    "Steve Jackson Games made a comic game about secret rulers. Some cards from the 1994 version are said to have foretold 9/11 and other events."
  ),
  nwo(
    1990,
    "11 September 1990",
    ["US Congress, Washington", 38.89, -77.009],
    "explained",
    '"A new world order"',
    "President George H. W. Bush used the phrase about countries working together after the Cold War. Many took it as a confession."
  ),
  nwo(
    1991,
    "1991",
    ["United States"],
    "claim",
    "The New World Order",
    "Pat Robertson's bestseller linked the Illuminati, bankers and world government. Critics pointed out that it used antisemitic sources."
  ),
  popular(
    2009,
    "From the 2000s",
    ["United States"],
    "claim",
    "Pop stars and hand signs",
    "Triangles and covered eyes in music videos are read as signs of membership. Jay-Z, Beyoncé and others have laughed at it or denied it."
  )
];

const files = wiki("Epstein_files");
const act = wiki("Epstein_Files_Transparency_Act");
const act2 = wiki("Epstein_Files_Transparency_Act_II");
const death = wiki("Death_of_Jeffrey_Epstein");
const epstein = wiki("Jeffrey_Epstein");
const PALM_BEACH = ["Palm Beach, Florida, USA", 26.706, -80.036];
const JAIL = ["Metropolitan Correctional Center, New York", 40.713, -74.002];
const JUSTICE = ["Department of Justice, Washington", 38.893, -77.025];
const CONGRESS = ["US Congress, Washington", 38.89, -77.009];
const EPSTEIN = [
  epstein(
    2005,
    "2005",
    PALM_BEACH,
    "proven",
    "The police investigation",
    "Police began work after a complaint about a 14-year-old girl. About 35 victims were identified."
  ),
  epstein(
    2008,
    "30 June 2008",
    PALM_BEACH,
    "proven",
    "The plea deal",
    "A secret agreement in 2007 spared Epstein from federal charges. He pleaded guilty to state charges, including one involving a minor, and served 13 months."
  ),
  epstein(
    2018,
    "November 2018",
    ["Miami, USA", 25.762, -80.192],
    "proven",
    "The Miami Herald investigation",
    "Julie K. Brown's reports on the deal and its victims led New York prosecutors to look again."
  ),
  death(
    2019,
    "6 July 2019",
    ["New York, USA", 40.713, -74.001],
    "proven",
    "Arrested for sex trafficking",
    "He was held without bail on federal charges."
  ),
  death(
    2019,
    "10 August 2019",
    JAIL,
    "proven",
    "Found dead in his cell",
    "The medical examiner ruled it suicide by hanging. The federal charges ended with his death."
  ),
  death(
    2019,
    "From August 2019",
    JAIL,
    "unresolved",
    '"Epstein didn\'t kill himself"',
    "Guards missed checks and falsified records, and cameras failed. A doctor hired by the family said the injuries pointed to strangling. The medical examiner, the FBI and the department's inspector general all concluded suicide, but many people still doubt it."
  ),
  death(
    2019,
    "From August 2019",
    ["Online"],
    "claim",
    "He is still alive",
    "Posts said the body was a double, or that he was seen at his ranch. Fact checkers rejected both."
  ),
  death(
    2021,
    "29 December 2021",
    ["New York, USA", 40.713, -74.001],
    "proven",
    "Ghislaine Maxwell convicted",
    "A jury found his associate guilty on five counts linked to sex trafficking of minors."
  ),
  death(
    2023,
    "27 June 2023",
    JUSTICE,
    "proven",
    "The inspector general's report",
    "It found negligence and misconduct at the jail, and no evidence of any cause other than suicide."
  ),
  files(
    2024,
    "January 2024",
    ["New York, USA", 40.713, -74.001],
    "proven",
    "Court papers opened",
    "Documents from a 2015 lawsuit were unsealed. They held little that was new. Being named in them does not mean someone did wrong."
  ),
  files(
    2025,
    "February 2025",
    JUSTICE,
    "proven",
    "The first release",
    "The attorney general said a client list was on her desk to review. The papers published days later were mostly known already."
  ),
  files(
    2025,
    "July 2025",
    JUSTICE,
    "unresolved",
    "Is there a client list?",
    "A Justice Department and FBI memo said no such list was found and repeated that he died by suicide. Many people in both parties did not accept it."
  ),
  death(
    2025,
    "July 2025",
    JAIL,
    "unresolved",
    "The missing minute",
    "Jail video released as proof jumped by about a minute just before midnight. Officials blamed the recording system. Reporters found signs that the file had been processed."
  ),
  act(
    2025,
    "18 to 19 November 2025",
    CONGRESS,
    "proven",
    "The Epstein Files Transparency Act",
    "The House passed it 427 to 1, the Senate agreed and the president signed it. The files had to be published within 30 days."
  ),
  act(
    2025,
    "19 December 2025",
    JUSTICE,
    "proven",
    "The deadline is missed",
    "Only part of the files came out, with hundreds of pages fully blacked out. More followed over the next days."
  ),
  files(
    2025,
    "December 2025",
    ["Online"],
    "proven",
    "Blacked-out text could be read",
    "In some files the hidden words could be copied and pasted into another document."
  ),
  files(
    2026,
    "30 January 2026",
    JUSTICE,
    "proven",
    "More than three million pages",
    "The largest release included about 2,000 videos and 180,000 images. The department said it had now obeyed the law. The bill's sponsors disagreed."
  ),
  files(
    2026,
    "January and February 2026",
    ["Online"],
    "proven",
    "Victims' names exposed",
    "Names and details of victims were left visible. Thousands of documents were taken down to be fixed."
  ),
  files(
    2026,
    "2026",
    ["Online"],
    "hoax",
    "Fakes around the files",
    "The department warned that papers sent in by the public may be false. AI-made pictures were also shared as if they came from the files."
  ),
  act(
    2026,
    "5 March 2026",
    JUSTICE,
    "proven",
    "Removed files return",
    "About 50,000 files were put back after review."
  ),
  act(
    2026,
    "April 2026",
    JUSTICE,
    "unresolved",
    "Was the law followed?",
    "The inspector general opened a review. No result was found when this was written in January 2027."
  ),
  act2(
    2026,
    "1 to 17 December 2026",
    CONGRESS,
    "proven",
    "A second act becomes law",
    "Congress passed a stronger law. The president vetoed it on 16 December, and both houses overrode the veto the next day."
  )
];

const topic = (id, name, emoji, look, about, page, rows, aka) =>
  being(
    id,
    name,
    emoji,
    look,
    about,
    rows.map((row) => wiki(page)(...row)),
    aka
  );

const OTHERS = [
  // Shown to be true
  topic(
    "mkultra",
    "MKUltra",
    "🧠",
    "Secret CIA experiments in mind control.",
    "Once dismissed as a wild story, it was confirmed by official inquiries.",
    "MKUltra",
    [
      [
        1953,
        "13 April 1953",
        ["CIA, Washington", 38.895, -77.05],
        "proven",
        "The programme is approved",
        "The CIA tested drugs such as LSD, hypnosis and other methods, often on people who had not agreed."
      ],
      [
        1953,
        "28 November 1953",
        ["New York, USA", 40.75, -73.992],
        "unresolved",
        "The death of Frank Olson",
        "A scientist fell from a hotel window days after being secretly given LSD. His family believes he was killed."
      ],
      [
        1973,
        "1973",
        ["CIA, Langley", 38.952, -77.147],
        "proven",
        "The files are destroyed",
        "The CIA's director ordered it, so the full story will never be known."
      ],
      [
        1977,
        "1975 to 1977",
        ["US Senate, Washington", 38.89, -77.009],
        "proven",
        "The inquiry",
        "Senate hearings and about 20,000 surviving pages confirmed the programme."
      ]
    ]
  ),
  topic(
    "cointelpro",
    "COINTELPRO",
    "🕵️",
    "The FBI's secret work against political groups.",
    "The FBI spied on, smeared and disrupted legal groups, including civil rights leaders.",
    "COINTELPRO",
    [
      [
        1956,
        "1956 to 1971",
        ["FBI, Washington", 38.895, -77.025],
        "proven",
        "The programme",
        "Targets included communists, Martin Luther King Jr. and the Black Panthers."
      ],
      [
        1969,
        "4 December 1969",
        ["Chicago, USA", 41.88, -87.69],
        "unresolved",
        "The death of Fred Hampton",
        "Police killed the Black Panther leader in a raid that used an FBI informant's plan of the flat. Whether the FBI wanted him dead is disputed."
      ],
      [
        1971,
        "8 March 1971",
        ["Media, Pennsylvania, USA", 39.917, -75.388],
        "proven",
        "Burglars reveal it",
        "Activists broke into an FBI office and sent the papers to newspapers."
      ],
      [
        1976,
        "April 1976",
        ["US Senate, Washington", 38.89, -77.009],
        "proven",
        "The Church Committee",
        "The Senate condemned the programme."
      ]
    ]
  ),
  topic(
    "northwoods",
    "Operation Northwoods",
    "✈️",
    "A plan to fake attacks and blame Cuba.",
    "The plan was real, but it was never carried out.",
    "Operation_Northwoods",
    [
      [
        1962,
        "13 March 1962",
        ["The Pentagon, USA", 38.871, -77.056],
        "proven",
        "The plan is written",
        "US military chiefs proposed staged attacks to justify invading Cuba. President Kennedy said no."
      ],
      [
        1997,
        "18 November 1997",
        ["Washington, USA", 38.904, -77.017],
        "proven",
        "The papers are released",
        "They are often quoted in later theories about staged attacks."
      ]
    ]
  ),
  topic(
    "tuskegee",
    "Tuskegee Syphilis Study",
    "⚕️",
    "Doctors left sick men untreated for 40 years.",
    "One reason many people distrust official health advice.",
    "Tuskegee_Syphilis_Study",
    [
      [
        1932,
        "1932",
        ["Tuskegee, Alabama, USA", 32.43, -85.707],
        "proven",
        "The study begins",
        "The US health service watched 399 Black men with syphilis and did not tell them the truth. They were not given penicillin when it became the standard cure."
      ],
      [
        1972,
        "25 July 1972",
        ["Washington, USA", 38.904, -77.017],
        "proven",
        "A whistleblower ends it",
        "A news report caused outrage and the study was stopped."
      ],
      [
        1997,
        "16 May 1997",
        ["White House, Washington", 38.898, -77.037],
        "proven",
        "The apology",
        "President Clinton apologised for the government."
      ]
    ]
  ),
  topic(
    "tonkin",
    "Gulf of Tonkin",
    "🚢",
    "The attack that led to war and never took place.",
    "The first clash was real. The second, used to justify the Vietnam War, was not.",
    "Gulf_of_Tonkin_incident",
    [
      [
        1964,
        "2 August 1964",
        ["Gulf of Tonkin", 19.7, 106.77],
        "proven",
        "The first clash",
        "North Vietnamese boats and the USS Maddox fought."
      ],
      [
        1964,
        "4 August 1964",
        ["Gulf of Tonkin", 19.5, 107.5],
        "proven",
        "The attack that did not happen",
        "A second attack was reported, and Congress allowed the use of force."
      ],
      [
        2005,
        "2005",
        ["Maryland, USA", 39.109, -76.771],
        "proven",
        "The secret study",
        "A declassified history by the National Security Agency showed there was no second attack."
      ]
    ]
  ),
  topic(
    "watergate",
    "Watergate",
    "📼",
    "A break-in and a cover-up led by a president.",
    "The best known political conspiracy that turned out to be true.",
    "Watergate_scandal",
    [
      [
        1972,
        "17 June 1972",
        ["Watergate, Washington", 38.9, -77.055],
        "proven",
        "The break-in",
        "Five men were caught inside the offices of the Democratic Party."
      ],
      [
        1973,
        "20 October 1973",
        ["Washington, USA", 38.904, -77.017],
        "proven",
        "The Saturday Night Massacre",
        "President Nixon had the prosecutor who wanted his tapes removed."
      ],
      [
        1974,
        "9 August 1974",
        ["White House, Washington", 38.898, -77.037],
        "proven",
        "Nixon resigns",
        "The tapes showed he had joined in the cover-up."
      ]
    ]
  ),
  topic(
    "paperclip",
    "Operation Paperclip",
    "📎",
    "Germany's scientists quietly moved to America.",
    "More than 1,600 specialists came after the war, some with a Nazi past that was hidden.",
    "Operation_Paperclip",
    [
      [
        1946,
        "September 1946",
        ["White House, Washington", 38.898, -77.037],
        "proven",
        "The programme is approved",
        "President Truman agreed to it. Records were changed to let some former Nazis in."
      ],
      [
        1959,
        "1945 to 1959",
        ["Huntsville, Alabama, USA", 34.73, -86.586],
        "proven",
        "Rockets for America",
        "Wernher von Braun and others went on to build the rockets that reached the Moon."
      ]
    ]
  ),
  topic(
    "business-plot",
    "The Business Plot",
    "🎩",
    "An alleged plan by rich men to overthrow Roosevelt.",
    "A general swore it was real. Nobody was ever charged.",
    "Business_Plot",
    [
      [
        1934,
        "20 November 1934",
        ["New York, USA", 40.713, -74.006],
        "unresolved",
        "General Butler's testimony",
        "Smedley Butler said he was asked to lead an army of veterans against the president. Newspapers laughed at it."
      ],
      [
        1935,
        "15 February 1935",
        CONGRESS,
        "unresolved",
        "The committee reports",
        "It said such plans had been discussed. Historians disagree about how serious they were."
      ]
    ]
  ),

  // Politics and tragedies
  topic(
    "jfk",
    "The Kennedy assassination",
    "🚗",
    "Did Lee Harvey Oswald act alone?",
    "The most discussed conspiracy theory of all. Suspects include the CIA, the Mafia and Cuba.",
    "John_F._Kennedy_assassination_conspiracy_theories",
    [
      [
        1963,
        "22 November 1963",
        ["Dallas, USA", 32.779, -96.808],
        "unresolved",
        "Shot in Dallas",
        "Oswald was arrested, then killed two days later before he could be tried."
      ],
      [
        1964,
        "September 1964",
        ["Washington, USA", 38.904, -77.017],
        "explained",
        "The Warren Commission",
        "The official inquiry found that Oswald acted alone."
      ],
      [
        1979,
        "1979",
        CONGRESS,
        "unresolved",
        '"Probably" a conspiracy',
        "A House committee said so because of a sound recording. Scientists later found that evidence badly flawed."
      ],
      [
        2022,
        "15 December 2022",
        ["National Archives, USA", 39.0, -76.96],
        "proven",
        "Thousands of files released",
        "More than 13,000 documents came out. They did not prove a plot."
      ]
    ],
    "JFK"
  ),
  topic(
    "moon-landing",
    "Moon landing hoax",
    "🌕",
    "The claim that NASA filmed the landings in a studio.",
    "Rocks, mirrors left on the Moon and photos from orbit show that people really went.",
    "Moon_landing_conspiracy_theories",
    [
      [
        1969,
        "20 July 1969",
        ["Sea of Tranquility, the Moon"],
        "proven",
        "Apollo 11 lands",
        "Neil Armstrong and Buzz Aldrin walked on the Moon."
      ],
      [
        1976,
        "1976",
        ["United States"],
        "claim",
        "The book that started it",
        "Bill Kaysing published We Never Went to the Moon himself."
      ],
      [
        2001,
        "February 2001",
        ["United States"],
        "claim",
        "A television special",
        "Fox asked whether we had landed at all. The waving flag and missing stars have simple explanations."
      ],
      [
        2009,
        "From 2009",
        ["Lunar orbit"],
        "explained",
        "The sites seen from orbit",
        "NASA's lunar orbiter photographed the equipment and footpaths left behind."
      ]
    ]
  ),
  topic(
    "nine-eleven",
    "9/11 theories",
    "🏙️",
    "Claims that the US government planned or allowed the attacks.",
    "Engineers and investigators have tested the main claims and rejected them.",
    "9/11_conspiracy_theories",
    [
      [
        2001,
        "11 September 2001",
        ["New York, USA", 40.712, -74.013],
        "proven",
        "The attacks",
        "Al-Qaeda hijackers killed nearly 3,000 people."
      ],
      [
        2005,
        "From 2001",
        ["Online"],
        "claim",
        '"An inside job"',
        "Believers say explosives brought the towers down and a missile hit the Pentagon."
      ],
      [
        2008,
        "2005 to 2008",
        ["Gaithersburg, USA", 39.143, -77.217],
        "explained",
        "The engineers' reports",
        "The national standards institute found that impact damage and fire caused the collapses, including Building 7."
      ]
    ]
  ),
  topic(
    "qanon",
    "QAnon and Pizzagate",
    "🍕",
    "A false tale of a secret ring of child abusers in power.",
    "None of its predictions came true, but it led to real violence.",
    "QAnon",
    [
      [
        2016,
        "4 December 2016",
        ["Comet Ping Pong, Washington", 38.956, -77.07],
        "hoax",
        "Pizzagate",
        "A man fired a rifle in a pizza restaurant, looking for children who were not there. He was sentenced to four years in prison."
      ],
      [
        2017,
        "28 October 2017",
        ["Online"],
        "hoax",
        "The first post by Q",
        "An unknown person claimed secret knowledge and said arrests were about to happen. They did not."
      ],
      [
        2021,
        "6 January 2021",
        ["US Capitol, Washington", 38.89, -77.009],
        "proven",
        "Followers at the Capitol",
        "Many of the rioters believed in QAnon."
      ],
      [
        2021,
        "November 2021",
        ["Dallas, USA", 32.779, -96.808],
        "missed",
        "Waiting for a dead Kennedy",
        "Hundreds gathered to see John F. Kennedy Jr. return. He died in 1999."
      ]
    ]
  ),
  topic(
    "protocols",
    "The Protocols of the Elders of Zion",
    "📕",
    "A forged book that claims a Jewish plan to rule the world.",
    "A proven fake that fed hatred and murder. Many later theories copy it.",
    "The_Protocols_of_the_Elders_of_Zion",
    [
      [
        1903,
        "August 1903",
        ["Saint Petersburg, Russia", 59.934, 30.335],
        "hoax",
        "The forgery appears",
        "A Russian newspaper printed it as if it were a real document."
      ],
      [
        1921,
        "August 1921",
        ["London, England", 51.512, -0.1],
        "proven",
        "Exposed as a fake",
        "The Times showed that it was copied from an old French satire that had nothing to do with Jews."
      ]
    ]
  ),

  // Secret places and projects
  topic(
    "area-51",
    "Area 51",
    "🛸",
    "A secret base said to hide alien craft.",
    "The base is real and tested spy planes. No evidence of aliens has been shown.",
    "Area_51",
    [
      [
        1955,
        "April 1955",
        ["Groom Lake, Nevada, USA", 37.235, -115.811],
        "proven",
        "The base is chosen",
        "The CIA picked it to test the U-2 spy plane, whose flights explain many UFO reports."
      ],
      [
        1989,
        "1989",
        ["Las Vegas, USA", 36.17, -115.14],
        "claim",
        "Bob Lazar's story",
        "He said he worked on alien craft nearby. His claimed education could not be confirmed."
      ],
      [
        2013,
        "August 2013",
        ["Groom Lake, Nevada, USA", 37.235, -115.811],
        "proven",
        "The CIA names it",
        "Released papers confirmed the base and its spy planes."
      ],
      [
        2019,
        "20 September 2019",
        ["Rachel, Nevada, USA", 37.645, -115.744],
        "explained",
        '"Storm Area 51"',
        "Two million people said online they would rush the base. It was a joke, and only a small crowd came."
      ]
    ]
  ),
  topic(
    "majestic-12",
    "Majestic 12",
    "🗂️",
    "A supposed secret committee on aliens.",
    "The papers are fakes.",
    "Majestic_12",
    [
      [
        1984,
        "December 1984",
        ["Burbank, USA", 34.181, -118.309],
        "hoax",
        "The film in the post",
        "A UFO researcher was sent photos of papers about a crashed alien ship."
      ],
      [
        1988,
        "1988",
        ["FBI, Washington", 38.895, -77.025],
        "proven",
        '"Completely bogus"',
        "The FBI gave this verdict after the Air Force said the papers were false."
      ]
    ],
    "MJ-12"
  ),
  topic(
    "philadelphia",
    "The Philadelphia Experiment",
    "⚓",
    "A warship said to have turned invisible and teleported.",
    "One man's letters are the only source.",
    "Philadelphia_Experiment",
    [
      [
        1943,
        "October 1943",
        ["Philadelphia, USA", 39.891, -75.179],
        "hoax",
        "The ship vanishes",
        "The USS Eldridge is said to have jumped to Norfolk and back. The Navy says no such test took place."
      ],
      [
        1955,
        "1955 to 1956",
        ["Washington, USA", 38.904, -77.017],
        "hoax",
        "The letters",
        "Carl Allen wrote to an author about what he had seen. No one has confirmed any of it."
      ]
    ]
  ),
  topic(
    "montauk",
    "The Montauk Project",
    "📡",
    "Time travel and mind control at an old radar base.",
    "It inspired the series Stranger Things.",
    "Montauk_Project",
    [
      [
        1971,
        "Set in the 1970s and 1980s",
        ["Montauk, New York, USA", 41.063, -71.874],
        "claim",
        "The Montauk chair",
        "Children are said to have been used in experiments under the base."
      ],
      [
        1992,
        "1992",
        ["New York, USA"],
        "fiction",
        "The book",
        "Preston Nichols said he had recovered hidden memories. The work is generally described as fiction."
      ]
    ]
  ),
  topic(
    "haarp",
    "HAARP",
    "📶",
    "An antenna field blamed for storms and earthquakes.",
    "It studies the upper air. It has no power over the weather.",
    "High-frequency_Active_Auroral_Research_Program",
    [
      [
        1993,
        "1993",
        ["Gakona, Alaska, USA", 62.39, -145.15],
        "proven",
        "The station is built",
        "It sends radio waves into the ionosphere, far above any weather."
      ],
      [
        2010,
        "From the 1990s",
        ["Worldwide"],
        "claim",
        "The weather weapon",
        "It has been blamed for earthquakes, floods and mind control, without evidence."
      ],
      [
        2016,
        "November 2016",
        ["Georgia, USA", 31.51, -82.85],
        "proven",
        "An armed plot",
        "Two men were arrested for planning to attack the site."
      ]
    ]
  ),
  topic(
    "chemtrails",
    "Chemtrails",
    "☁️",
    "The claim that aircraft trails are secret chemicals.",
    "The trails are frozen water vapour from hot engines.",
    "Chemtrail_conspiracy_theory",
    [
      [
        1999,
        "From 1999",
        ["United States"],
        "claim",
        "The theory spreads",
        "Radio host Art Bell made it popular."
      ],
      [
        2000,
        "September 2000",
        ["Washington, USA", 38.904, -77.017],
        "explained",
        "The official answer",
        "Four US agencies explained how trails form and why some last longer."
      ],
      [
        2016,
        "2016",
        ["California, USA", 37.43, -122.17],
        "explained",
        "Scientists are asked",
        "76 of 77 experts had seen no evidence of secret spraying."
      ],
      [
        2024,
        "April 2024",
        ["Nashville, USA", 36.166, -86.784],
        "proven",
        "A law against it",
        "Tennessee banned releasing chemicals to change the weather."
      ]
    ]
  ),
  topic(
    "bohemian-grove",
    "Bohemian Grove",
    "🦉",
    "Powerful men meet in the forest before a giant owl.",
    "The club and its ceremony are real. Claims of sacrifice are not supported.",
    "Bohemian_Grove",
    [
      [
        1878,
        "From 1878",
        ["Monte Rio, California, USA", 38.47, -123.0],
        "proven",
        "The summer camp",
        "Leaders in business, politics and art meet in private every July."
      ],
      [
        1942,
        "September 1942",
        ["Monte Rio, California, USA", 38.47, -123.0],
        "proven",
        "A meeting about the bomb",
        "Planning for the atomic bomb took place there."
      ],
      [
        2000,
        "15 July 2000",
        ["Monte Rio, California, USA", 38.47, -123.0],
        "explained",
        "The filmed ceremony",
        'Alex Jones secretly filmed the "Cremation of Care". It burns a figure that stands for worries, as theatre.'
      ]
    ]
  ),
  topic(
    "denver-airport",
    "Denver Airport",
    "🐴",
    "Bunkers and secret messages under an airport.",
    "Strange art and a late opening started it. The airport now jokes about it.",
    "Denver_International_Airport",
    [
      [
        1995,
        "28 February 1995",
        ["Denver, USA", 39.856, -104.674],
        "claim",
        "The hidden bunker",
        'It opened late and far over budget, with odd murals and a stone that names a "New World Airport Commission".'
      ],
      [
        2008,
        "February 2008",
        ["Denver, USA", 39.83, -104.67],
        "explained",
        "The blue horse",
        "The statue with red eyes killed its maker when a part fell on him in 2006. The eyes honour his father's neon workshop."
      ],
      [
        2019,
        "2019",
        ["Denver, USA", 39.856, -104.674],
        "explained",
        "The talking gargoyle",
        'The airport put up a joke gargoyle that welcomes visitors to "Illuminati headquarters".'
      ]
    ]
  ),
  topic(
    "guidestones",
    "Georgia Guidestones",
    "🗿",
    "Granite slabs with ten rules for a new age.",
    "Called satanic by some. Who paid for them was kept secret.",
    "Georgia_Guidestones",
    [
      [
        1980,
        "22 March 1980",
        ["Elberton, Georgia, USA", 34.232, -82.894],
        "unresolved",
        "The stones are unveiled",
        "A man calling himself R. C. Christian ordered them. One rule asks for fewer than 500 million people."
      ],
      [
        2022,
        "6 July 2022",
        ["Elberton, Georgia, USA", 34.232, -82.894],
        "unresolved",
        "Blown up",
        "A bomb destroyed one slab, and the rest was taken down that day."
      ]
    ]
  ),

  // Hidden history and reality
  topic(
    "hollow-earth",
    "Hollow Earth",
    "🌐",
    "A world inside our world.",
    "Earthquake waves and gravity show a solid and liquid inside.",
    "Hollow_Earth",
    [
      [
        1692,
        "1692",
        ["London, England", 51.507, -0.128],
        "explained",
        "Halley's shells",
        "The astronomer Edmond Halley suggested nested spheres to explain the moving magnetic poles."
      ],
      [
        1774,
        "1774",
        ["Schiehallion, Scotland", 56.667, -4.1],
        "explained",
        "A mountain weighs the Earth",
        "An experiment showed the planet is denser inside than its surface rock."
      ],
      [
        1818,
        "1818",
        ["Ohio, USA", 39.4, -84.56],
        "claim",
        "Holes at the poles",
        "John Cleves Symmes asked for volunteers to enter the Earth at the poles."
      ]
    ]
  ),
  topic(
    "tartaria",
    "Tartarian Empire",
    "🏛️",
    "A great lost empire said to have been wiped from history.",
    '"Tartary" was an old map name for north and central Asia, not one empire.',
    "Tartarian_Empire",
    [
      [
        1980,
        "1970s and 1980s",
        ["Moscow, Russia", 55.752, 37.617],
        "claim",
        "Rewriting Russian history",
        "Anatoly Fomenko's false timeline gave the idea its start."
      ],
      [
        2016,
        "From about 2016",
        ["Online"],
        "claim",
        "The mud flood",
        "Grand old buildings are said to be Tartarian, buried by a flood of mud. Their real builders and plans are known."
      ]
    ],
    "Mud flood"
  ),
  topic(
    "phantom-time",
    "Phantom time",
    "⏳",
    "The claim that 297 years were invented.",
    "It would mean that today is really the 1700s.",
    "Phantom_time_conspiracy_theory",
    [
      [
        1991,
        "1991",
        ["Germany"],
        "claim",
        "The missing centuries",
        "Heribert Illig said the years 614 to 911, with Charlemagne, were made up."
      ],
      [
        1992,
        "Always",
        ["Worldwide"],
        "explained",
        "The sky keeps the date",
        "Old records of eclipses, tree rings and the histories of Islam and China all fit the normal calendar."
      ]
    ]
  ),
  topic(
    "mandela-effect",
    "The Mandela effect",
    "🌀",
    "Many people remember the same thing wrongly.",
    "Some take it as proof of parallel worlds. Memory research explains it.",
    "False_memory",
    [
      [
        1974,
        "1974",
        ["United States"],
        "proven",
        "Memory can be changed",
        "Elizabeth Loftus showed that the words in a question change what witnesses remember."
      ],
      [
        2010,
        "About 2010",
        ["Online"],
        "explained",
        "Mandela's false death",
        "Fiona Broome found that others also remembered Nelson Mandela dying in prison in the 1980s. He died in 2013."
      ]
    ]
  ),
  topic(
    "dead-internet",
    "Dead Internet theory",
    "🤖",
    "Most of what you see online is said to be made by machines.",
    "Bots and AI text really have grown. A secret plan behind them has not been shown.",
    "Dead_Internet_theory",
    [
      [
        2016,
        "2016",
        ["Online"],
        "proven",
        "More bots than people",
        "One security company counted 52% of web traffic as automated."
      ],
      [
        2021,
        "2021",
        ["Online"],
        "claim",
        "The theory gets its name",
        'A forum post said the internet "died" about 2016 and is now run to control people.'
      ],
      [
        2022,
        "From late 2022",
        ["Online"],
        "unresolved",
        "AI writing everywhere",
        "Chatbots made part of the idea look more likely."
      ]
    ]
  ),
  topic(
    "birds",
    "Birds Aren't Real",
    "🐦",
    "All birds are government drones.",
    "A joke that was made to laugh at conspiracy theories.",
    "Birds_Aren%27t_Real",
    [
      [
        2017,
        "January 2017",
        ["Memphis, USA", 35.149, -90.049],
        "fiction",
        "The joke begins",
        "Peter McIndoe wrote it on a sign at a march."
      ],
      [
        2022,
        "May 2022",
        ["United States"],
        "proven",
        "The joke explained",
        "He told the programme 60 Minutes about it out of character."
      ]
    ]
  ),
  topic(
    "bermuda",
    "The Bermuda Triangle",
    "🔺",
    "Ships and planes vanish in one part of the sea.",
    "No more are lost here than in other busy waters.",
    "Bermuda_Triangle",
    [
      [
        1945,
        "5 December 1945",
        ["Off Florida", 28.5, -79.0],
        "unresolved",
        "Flight 19",
        "Five Navy aircraft got lost on a training flight. A search plane was lost too, probably in an explosion."
      ],
      [
        1964,
        "February 1964",
        ["Atlantic Ocean", 25.0, -71.0],
        "claim",
        "The name is born",
        "Vincent Gaddis used it in a magazine story."
      ],
      [
        1975,
        "1975",
        ["Arizona, USA", 33.42, -111.93],
        "explained",
        "The mystery is solved",
        "Larry Kusche checked the original reports. Many cases were exaggerated, happened elsewhere or never took place."
      ]
    ]
  ),
  topic(
    "titanic",
    "Titanic switch",
    "🧊",
    "Did another ship sink in her place?",
    "Parts of the wreck carry Titanic's own building number, 401.",
    "Titanic_conspiracy_theories",
    [
      [
        1912,
        "15 April 1912",
        ["North Atlantic", 41.73, -49.95],
        "proven",
        "The sinking",
        "The ship hit an iceberg and about 1,500 people died."
      ],
      [
        1998,
        "1998",
        ["England"],
        "claim",
        "The insurance plot",
        "Robin Gardiner wrote that the damaged sister ship Olympic was sunk on purpose."
      ],
      [
        2004,
        "2004",
        ["North Atlantic", 41.73, -49.95],
        "explained",
        "The experts answer",
        "Ship historians compared the two vessels in detail and rejected the swap."
      ]
    ]
  ),

  // India
  topic(
    "netaji",
    "Netaji's disappearance",
    "🪖",
    "Did Subhas Chandra Bose survive the crash of 1945?",
    "India's most debated mystery.",
    "Death_of_Subhas_Chandra_Bose",
    [
      [
        1945,
        "18 August 1945",
        ["Taipei, Taiwan", 25.069, 121.552],
        "unresolved",
        "The plane crash",
        "He is reported to have died of burns in a hospital that evening. Most historians accept this."
      ],
      [
        1985,
        "1970s to 1985",
        ["Faizabad, Uttar Pradesh", 26.773, 82.146],
        "claim",
        "Gumnami Baba",
        "Many believed that a holy man living in hiding was Bose. Tests and inquiries did not prove it."
      ],
      [
        2005,
        "November 2005",
        ["New Delhi", 28.614, 77.209],
        "unresolved",
        "The Mukherjee Commission",
        "It reported that he did not die in the crash. The government did not accept this, while two earlier inquiries had said he did."
      ]
    ],
    "Subhas Chandra Bose"
  ),
  topic(
    "shastri",
    "The death of Lal Bahadur Shastri",
    "🕊️",
    "A prime minister dies hours after signing peace.",
    "The official cause is a heart attack. His family has asked for answers ever since.",
    "Lal_Bahadur_Shastri",
    [
      [
        1966,
        "11 January 1966",
        ["Tashkent, Uzbekistan", 41.311, 69.24],
        "unresolved",
        "Death in Tashkent",
        "He died the night after the peace agreement with Pakistan. Some suspect poison. No post-mortem was made public."
      ],
      [
        2009,
        "2009",
        ["New Delhi", 28.614, 77.209],
        "unresolved",
        "The secret file",
        "The prime minister's office said it held one file on his death and would not release it."
      ]
    ]
  ),
  topic(
    "tejo-mahalaya",
    "Taj Mahal as Tejo Mahalaya",
    "🕌",
    "The claim that the Taj was first a Hindu temple or palace.",
    "Historians, courts and archaeologists have all rejected it.",
    "P._N._Oak",
    [
      [
        1653,
        "1632 to 1653",
        ["Agra, Uttar Pradesh", 27.175, 78.042],
        "proven",
        "The Taj is built",
        "Shah Jahan's court records describe its building as a tomb for Mumtaz Mahal."
      ],
      [
        1965,
        "1965",
        ["India"],
        "claim",
        "P. N. Oak's book",
        "He claimed it was an older Rajput building."
      ],
      [
        2000,
        "July 2000",
        ["Supreme Court, New Delhi", 28.622, 77.239],
        "proven",
        "The court refuses",
        "His petition was dismissed."
      ],
      [
        2017,
        "August 2017",
        ["Agra, Uttar Pradesh", 27.175, 78.042],
        "explained",
        "The archaeologists answer",
        "The Archaeological Survey of India said there was no evidence of a temple."
      ]
    ]
  ),
  topic(
    "nine-unknown",
    "The Nine Unknown Men",
    "🔱",
    "Nine keepers of secret knowledge, chosen by Ashoka.",
    "It comes from a novel, not from Indian records.",
    "The_Nine_Unknown",
    [
      [
        -250,
        "Set about 250 BCE",
        ["Pataliputra (Patna)", 25.611, 85.144],
        "fiction",
        "Ashoka's secret society",
        "After the Kalinga war he is said to have hidden dangerous science in nine books."
      ],
      [
        1923,
        "1923",
        ["United States"],
        "fiction",
        "The novel",
        "Talbot Mundy wrote The Nine Unknown for a magazine."
      ],
      [
        1960,
        "1960",
        ["Paris, France", 48.857, 2.352],
        "claim",
        "Presented as fact",
        "The Morning of the Magicians said the group was real, without evidence."
      ]
    ]
  )
];

export const CONSPIRACY = [
  being(
    "erased-reality",
    "The Erased Reality",
    "📖",
    "A book by Roland Veyden about what lies beyond the ice.",
    "It is told as a true journal. The story is listed here as fiction because its seller lists it that way, and only its publisher's pages and shop listings could be read, not the book.",
    BOOK,
    "Roland Veyden"
  ),
  being(
    "clones",
    "Clone Conspiracy",
    "👥",
    "Famous people are said to be copies or doubles.",
    "Animals have been cloned since 1996, but there is no evidence of a cloned human. A clone would also start life as a baby, not as an adult copy.",
    CLONES,
    "Body doubles, celebrity clones"
  ),
  being(
    "reptilians",
    "Reptilian Conspiracy",
    "🦎",
    "Shape-shifting lizards said to rule the world.",
    "The idea grew from pulp fiction into a modern belief. For sightings of lizard creatures, see Lizard-Men.",
    REPTILIANS,
    "Lizard people, reptoids"
  ),
  being(
    "ice-wall",
    "Antarctica Ice Wall",
    "🧊",
    "A wall of ice said to ring a flat Earth.",
    "Real ice cliffs exist, but people have crossed Antarctica, sailed around it and flown over it.",
    ICE_WALL,
    "Flat Earth"
  ),
  being(
    "illuminati",
    "Illuminati",
    "👁️",
    "A real secret society that became a myth of hidden rulers.",
    "The order lasted about ten years in Bavaria. Everything after that is claim or fiction.",
    ILLUMINATI,
    "New World Order"
  ),
  being(
    "epstein-files",
    "Epstein files",
    "📁",
    "The records on Jeffrey Epstein and the fight to publish them.",
    "The crimes and the failures of officials are on record. Other claims are not proven. For the people named in them, see Epstein files: people named.",
    EPSTEIN,
    "Jeffrey Epstein"
  ),
  being(
    "epstein-people",
    "Epstein files: people named",
    "📇",
    "Public figures with a documented link to Jeffrey Epstein.",
    "Being named is not proof of a crime. Only Ghislaine Maxwell was convicted of helping him, and many people here deny any wrongdoing. Those convicted, charged or arrested come first. Victims and private individuals are not named. Court cases are as known in January 2027.",
    EPSTEIN_PEOPLE,
    "Epstein list, client list, associates"
  ),
  ...OTHERS
];
