/**
 * Predictions: the Kalagnanam of Veera Brahmam Swamy, and The Simpsons.
 * The three Puranas have a file each.
 *
 * Kalagnanam texts differ and few predictions carry a date. "matched" and
 * "awaited" follow what the cited page says; "missed" means the page gives a
 * date that has passed. Nothing is left out on purpose: lines that are hostile
 * to a religion or caste are listed as the source's words, with a note.
 */
import { UNDATED, being, from, wiki } from "./record";

const telugu = from(
  "Telugu Wikipedia, Brahmamgari Kalagnanam",
  "https://te.wikipedia.org/wiki/%E0%B0%AC%E0%B1%8D%E0%B0%B0%E0%B0%B9%E0%B1%8D%E0%B0%AE%E0%B0%82%E0%B0%97%E0%B0%BE%E0%B0%B0%E0%B0%BF_%E0%B0%95%E0%B0%BE%E0%B0%B2%E0%B0%9C%E0%B1%8D%E0%B0%9E%E0%B0%BE%E0%B0%A8%E0%B0%82"
);
const life = from(
  "Telugu Wikipedia, Pothuluri Veerabrahmendra Swamy",
  "https://te.wikipedia.org/wiki/%E0%B0%AA%E0%B1%8B%E0%B0%A4%E0%B1%81%E0%B0%B2%E0%B1%82%E0%B0%B0%E0%B0%BF_%E0%B0%B5%E0%B1%80%E0%B0%B0%E0%B0%AC%E0%B1%8D%E0%B0%B0%E0%B0%B9%E0%B1%8D%E0%B0%AE%E0%B1%87%E0%B0%82%E0%B0%A6%E0%B1%8D%E0%B0%B0%E0%B0%B8%E0%B1%8D%E0%B0%B5%E0%B0%BE%E0%B0%AE%E0%B0%BF"
);
const temples = from(
  "Hindu Temples Guide, Brahmam Gari Kalagnanam",
  "https://www.hindutemplesguide.com/2023/10/brahmam-gari-kalagnanam.html"
);
const webdunia = from(
  "Webdunia Telugu, 2017",
  "https://telugu.webdunia.com/religion-articles/potuluri-veera-brahmendra-swamy-kalagnanam-117020100073_1.html"
);
const prophecyBlog = from(
  "India Prophecy blog, 2015 (the blogger's own matching)",
  "https://indiaprophecy.blogspot.com/2015/11/fulfilled-prophecies-from-kalagnanam-of.html"
);
const devotee = from(
  "Devotional blog, 2012 (dates are the author's own calculation)",
  "https://sripothuluriveerabrahmendraswami.blogspot.com"
);
const templesIndia = from(
  "Temples in India Info",
  "https://templesinindiainfo.com/?p=129721"
);
const hansIndia = from(
  "The Hans India, 2013",
  "https://thehansindia.com/posts/index/Hyderabad-Tab/2013-10-02/Veera-Brahmendra-Swamy-an-oracle/72956"
);
const telugu360 = from(
  "Telugu360, May 2020",
  "https://www.telugu360.com/?p=232703"
);

const MATHAM = ["Kandimallayapalle (Brahmamgari Matham)", 14.84, 78.88];
const BANAGANAPALLE = ["Banaganapalle, Andhra Pradesh", 15.32, 78.23];
const VIJAYAWADA = ["Kanaka Durga temple, Vijayawada", 16.515, 80.605];
const YAGANTI = ["Yaganti temple, Andhra Pradesh", 15.35, 78.14];
const SRISAILAM = ["Srisailam, Andhra Pradesh", 16.074, 78.868];
const TIRUMALA = ["Tirumala, Tirupati", 13.683, 79.347];
const KASHI = ["Kashi (Varanasi)", 25.318, 83.01];
const KANCHI = ["Kanchipuram, Tamil Nadu", 12.841, 79.703];
const AHOBILAM = ["Ahobilam, Andhra Pradesh", 15.133, 78.718];
const HYDERABAD = ["Hyderabad", 17.385, 78.487];
const MAHANANDI = ["Mahanandi, Andhra Pradesh", 15.47, 78.627];
const NELLORE = ["Nellore region, Andhra Pradesh", 14.443, 79.987];
const INDIA = ["India"];
const NOWHERE = ["No place given"];

const MATCHED = "Said to have happened";
const AWAITED = "No date given";

const KALAGNANAM = [
  // His life and the text
  life(
    1608,
    "1608 (other sources: 1610, or the 1500s)",
    ["Near the Sarasvati river, by tradition"],
    "folklore",
    "Birth of Veera Brahmam",
    "By tradition he was born to Paripurnayacharya and Prakrutamba, and raised by the heads of the Papagni Mutt. His dates differ widely between sources."
  ),
  life(
    1625,
    "17th century",
    ["Ravvalakonda cave, Banaganapalle", 15.33, 78.24],
    "folklore",
    "Writing the Kalagnanam",
    'While working as a cattle herder for Garimireddy Achchamma, he is said to have written his "knowledge of time" on palm leaves in a cave.'
  ),
  life(
    1630,
    "17th century",
    BANAGANAPALLE,
    "folklore",
    "14,000 palm leaves buried",
    "He is said to have buried most of the predictions at Achchamma's home and planted a tamarind tree over them. They have not been read, so most of the text is unknown."
  ),
  life(
    1640,
    "17th century",
    BANAGANAPALLE,
    "folklore",
    "The Nawab's test",
    "The Nawab served him meat on a covered plate. It is said to have turned into flowers, and the Nawab gave him 70 acres of land."
  ),
  life(
    1693,
    "1693",
    MATHAM,
    "folklore",
    "Entering samadhi alive",
    "He is said to have entered his tomb alive in meditation, promising to return as Veera Bhoga Vasantha Rayalu. The Matham still holds worship there."
  ),
  wiki("Kalagnanam")(
    1970,
    "1970",
    MATHAM,
    "proven",
    "First printed edition",
    "The Matham printed a short part of the text in Telugu for the first time. Other saints also added to the Kalagnanam, so it is hard to show which lines are his, or that they were written before the events."
  ),

  // Said to have happened, with the event named by the page
  telugu(
    1858,
    "Matched to British rule, 1858 to 1947",
    INDIA,
    "matched",
    "White-faced rulers",
    "Foreigners with white faces will govern India."
  ),
  prophecyBlog(
    1854,
    "Matched to 1854",
    ["Palakonda, Srikakulam district", 18.6, 83.75],
    "matched",
    "Ramalingayya shows his true form",
    "Matched to a holy man who is said to have appeared as Shiva with a third eye."
  ),
  prophecyBlog(
    1876,
    "Matched to the famine of 1876 to 1878",
    ["South India"],
    "matched",
    "A rupee for a pinch of rice",
    "In the Dhata year after Kali year 5097, a rupee will buy only a little rice and people will die crying out. Kali year 5097 is about 1995 to 1996, so the match to 1876 does not fit the text's own date."
  ),
  prophecyBlog(
    1906,
    "Matched to 1906",
    ["San Francisco, USA", 37.775, -122.419],
    "matched",
    "Great earthquakes in America",
    "Placed in a Prabhava year and matched to the San Francisco earthquake."
  ),
  prophecyBlog(
    1912,
    "Matched to 1912",
    KASHI,
    "matched",
    "Kashi deserted for 40 days",
    "Matched to floods and cholera in Varanasi."
  ),
  prophecyBlog(
    1917,
    "Matched to 1917 and 1918",
    ["Europe"],
    "matched",
    "A war from Pingala to Kalayukthi",
    "A war will start in the north in one named year and end in another. Matched to America entering the First World War and its end."
  ),
  prophecyBlog(
    1940,
    "Matched to 1940",
    ["Worldwide"],
    "matched",
    "The world shakes with fear",
    "In the Vikrama year the rich become poor. Matched to the Second World War."
  ),
  temples(
    1947,
    "Matched to Gandhi, 1915 to 1947",
    ["Porbandar, Gujarat", 21.642, 69.609],
    "matched",
    "A great soul from the north",
    "A man born in the north will teach truth and non-violence. Some modern versions even name Gandhi and his caste, which suggests later editing."
  ),
  telugu(
    1950,
    "Matched to 1947 to 1950",
    INDIA,
    "matched",
    "The end of kings",
    "Royal rule will end and the people will govern themselves."
  ),
  telugu(
    1964,
    "Matched to 1964",
    ["New Delhi", 28.614, 77.209],
    "matched",
    "A short but strong man rules",
    "Matched to Prime Minister Lal Bahadur Shastri."
  ),
  telugu(
    1966,
    "Matched to 1966 to 1984",
    ["New Delhi", 28.614, 77.209],
    "matched",
    "A widow rules for 16 years",
    "Matched to Prime Minister Indira Gandhi, who governed for almost 16 years in two periods."
  ),
  prophecyBlog(
    1976,
    "Matched to 1976",
    ["Isakapalle, Andhra Pradesh"],
    "matched",
    "The palm that sleeps at night",
    "A strange palm will lie down at night and stand up by day, then die, and drought will follow."
  ),
  prophecyBlog(
    1977,
    "Matched to November 1977",
    ["Krishna and Godavari delta", 16.0, 80.9],
    "matched",
    "Deaths between two rivers",
    "People and cattle between the Krishna and the Godavari will die together. Matched to the cyclone and floods of 19 November 1977."
  ),
  prophecyBlog(
    1979,
    "Matched to 1979 and 1982",
    ["Kodada and Narasaraopet"],
    "matched",
    "A pig gives birth to an elephant",
    "Matched to local news of deformed piglets that looked like elephants."
  ),
  prophecyBlog(
    1980,
    "Matched to 16 February 1980",
    ["Konark, Odisha", 19.887, 86.094],
    "matched",
    "The sun shivers and stars show by day",
    "Matched to a total solar eclipse, when stars can always be seen by day."
  ),
  prophecyBlog(
    1980,
    "Matched to 1980 to 1988",
    ["Iran and Iraq"],
    "matched",
    "A seven-year war",
    "Matched to the Iran and Iraq war, which lasted almost eight years."
  ),
  prophecyBlog(
    1983,
    "Matched to the 1980s",
    ["South India"],
    "matched",
    "The Ram mantra rules the south",
    "Matched to three leaders in office at once: N. T. Rama Rao, M. G. Ramachandran and Ramakrishna Hegde."
  ),
  telugu(
    1983,
    "Matched to film stars in office, from 1977",
    ["Hyderabad and Chennai"],
    "matched",
    "Figures on a screen take the throne",
    "People will be charmed by colours and moving pictures. Matched to N. T. Rama Rao, Jayalalithaa and other actors who led states."
  ),
  telugu(
    1983,
    "Matched to 1983 to 2009",
    ["Sri Lanka", 7.873, 80.772],
    "matched",
    "Ravana's pyre flares",
    "The fire of Ravana will disturb the country. Matched to the civil war in Sri Lanka."
  ),
  prophecyBlog(
    1984,
    "Matched to 3 December 1984",
    ["Bhopal, Madhya Pradesh", 23.26, 77.413],
    "matched",
    "Poison gas takes many lives",
    "Matched to the Bhopal gas leak. The text says north-east, and Bhopal is not in the north-east."
  ),
  prophecyBlog(
    1987,
    "Matched to March 1987",
    TIRUMALA,
    "matched",
    "A comet east of Tirupati",
    "A comet will warn of disasters."
  ),
  prophecyBlog(
    1989,
    "Matched to 1989 and 2010",
    ["Solasa, Guntur district"],
    "matched",
    "Milk drips from neem trees",
    "Neem trees sometimes leak a white sap, which explains the reports."
  ),
  telugu(
    1990,
    "Matched to riots in the city",
    HYDERABAD,
    "matched",
    "Neighbours kill each other in Hyderabad",
    "Matched to fighting between religious communities."
  ),
  prophecyBlog(
    1991,
    "Matched to 1984 to 1996",
    INDIA,
    "matched",
    "A pilot, then Narasimha",
    "After the widow, a pilot and then a Narasimha will rule. Matched to Rajiv Gandhi and P. V. Narasimha Rao. Names this exact are a sign of later additions."
  ),
  devotee(
    2002,
    "Matched to 2002",
    ["Nuclear Fuel Complex, Hyderabad", 17.47, 78.57],
    "matched",
    "Explosions at defence sites",
    "Matched to a blast inside the complex. The blog calls it partly fulfilled."
  ),
  prophecyBlog(
    2004,
    "Matched to December 2004",
    ["Indian Ocean", 3.3, 95.9],
    "matched",
    "Disasters up to the Parthiva year",
    "Matched to the tsunami that came shortly before the Parthiva year of 2005."
  ),
  prophecyBlog(
    2006,
    "Matched to August 2006",
    ["Godavari river", 17.0, 81.8],
    "matched",
    "The Godavari dries, then floods",
    "The river will be dry for 12 days and flood on the 13th. Another blog lists this as still to come."
  ),
  telugu(
    2015,
    "Matched to 2015",
    ["Gandaki river, Nepal", 27.7, 84.4],
    "matched",
    "Rocks dance at the Gandaki",
    "Matched to the Nepal earthquake."
  ),
  telugu360(
    2020,
    "Matched to 2020",
    ["Worldwide"],
    "matched",
    "Koranki, a poison from the east",
    "A verse says a disease called Koranki will strike crores. It spread online as a prediction of the coronavirus and a politician repeated it. Nobody has shown that the verse is in an old copy."
  ),
  from(
    "Factly, fact check",
    "https://factly.in/telugu-there-is-no-evidence-that-brahmam-gari-kaalagnanam-predicted-pawan-kalyan-government-in-telugu-state/"
  )(
    2023,
    "Recent social media claim",
    ["Andhra Pradesh"],
    "hoax",
    "A named modern politician",
    "Posts said the Kalagnanam foretold a government led by Pawan Kalyan. Fact checkers found no evidence of this in the text."
  ),

  // Said to have happened, without one event
  telugu(
    1882,
    "Matched to electric power",
    INDIA,
    "matched",
    "Lamps lit with water",
    "Matched to electricity from hydroelectric dams."
  ),
  telugu(
    1900,
    "Matched to motor vehicles",
    INDIA,
    "matched",
    "Carts run without oxen",
    "Matched to cars, buses and trains."
  ),
  temples(
    1911,
    "Matched to air travel",
    INDIA,
    "matched",
    "People fly like birds",
    "Matched to aeroplanes."
  ),
  telugu(
    1950,
    "Matched to air crashes",
    INDIA,
    "matched",
    "Bird vehicles fall from the sky",
    "Flying vehicles will crash and many will die."
  ),
  temples(
    2000,
    MATCHED,
    INDIA,
    "matched",
    "People buy water",
    "Matched to bottled water."
  ),
  temples(
    2000,
    MATCHED,
    INDIA,
    "matched",
    "All goods are adulterated",
    "Nothing sold will be pure."
  ),
  temples(
    2000,
    MATCHED,
    INDIA,
    "matched",
    "Toddy before buttermilk",
    "People will prefer alcohol."
  ),
  temples(
    2000,
    MATCHED,
    TIRUMALA,
    "matched",
    "Tirupati becomes a large town",
    "The small temple town will grow into a city."
  ),
  temples(
    2000,
    MATCHED,
    ["Vijayawada and Chimakurthi", 16.506, 80.648],
    "matched",
    "Bezawada becomes a great city",
    "Vijayawada and Chimakurthi will grow into major cities."
  ),
  temples(
    2000,
    MATCHED,
    ["Macherla, Andhra Pradesh", 16.48, 79.43],
    "matched",
    "The kings of Macherla fall over a woman",
    "Kings will destroy each other. The battle of Palnadu, which this describes, took place in the 12th century, long before he lived."
  ),
  temples(
    2000,
    MATCHED,
    INDIA,
    "matched",
    "The learned go hungry",
    "People with great learning will starve for lack of work."
  ),
  temples(
    2000,
    MATCHED,
    INDIA,
    "matched",
    "The old caste order ends",
    "The varna system will break down."
  ),
  temples(
    2000,
    MATCHED,
    INDIA,
    "matched",
    "Widows marry again",
    "Matched to the acceptance of widow remarriage."
  ),
  temples(
    2000,
    MATCHED,
    INDIA,
    "matched",
    "Family ties forgotten",
    "People will ignore kinship, and husbands and wives will fight over money."
  ),
  templesIndia(
    2000,
    MATCHED,
    INDIA,
    "matched",
    "Marriage between castes is normal",
    "Marriages between castes will become common."
  ),
  templesIndia(
    2000,
    MATCHED,
    INDIA,
    "matched",
    "Women become more powerful than men",
    "Matched to women in leading roles."
  ),
  telugu(
    2000,
    MATCHED,
    INDIA,
    "matched",
    "The population grows enormously",
    "There will be more people than ever before."
  ),
  telugu(
    2000,
    MATCHED,
    INDIA,
    "matched",
    "Strange machines change creation",
    "Machines will appear, and people will try to control birth and death and alter creation."
  ),
  telugu(
    2000,
    MATCHED,
    INDIA,
    "matched",
    "Fake yogis multiply",
    "False holy men will deceive the people."
  ),
  telugu(
    2000,
    MATCHED,
    INDIA,
    "matched",
    "Idols stolen from temples",
    "Temples will be broken into and idols taken."
  ),
  telugu(
    2000,
    MATCHED,
    INDIA,
    "matched",
    "Wild animals enter towns",
    "They will come into villages and towns and kill people."
  ),
  telugu(
    2000,
    MATCHED,
    INDIA,
    "matched",
    "The Brahmin villages disappear",
    "The traditional agraharams will be lost."
  ),
  devotee(
    UNDATED,
    AWAITED,
    INDIA,
    "awaited",
    "Learning sold in shops",
    "Education will become something to buy."
  ),
  devotee(
    UNDATED,
    AWAITED,
    ["Worldwide"],
    "awaited",
    "Polluted seas and lost species",
    "The seas will be spoiled and many creatures will die out."
  ),

  // The date has passed
  telugu(
    1898,
    "About 1898",
    ["South India"],
    "missed",
    "First date for his return",
    "One passage puts his return as Veera Bhoga Vasantha Rayalu about 1898. Other texts and followers give later dates."
  ),
  life(
    1899,
    "By Kali year 5000 (about 1899)",
    BANAGANAPALLE,
    "claim",
    "The end of Achchamma's line",
    "None of her family or its cows will remain. The page does not say whether this happened."
  ),
  devotee(
    2011,
    "26 December 2011",
    ["Andhra Pradesh"],
    "claim",
    "He is crowned in secret",
    "The blog says the returned saint was born in 1965 or 1966 and crowned at noon on this day. It gives no evidence."
  ),
  hansIndia(
    2012,
    "2012 to 2013 (Nandana year)",
    ["Worldwide"],
    "missed",
    "Millions die in earthquakes",
    "Earthquakes and disasters were to kill millions, though the world would not end in 2012."
  ),
  devotee(
    2013,
    "2013 to 2014 (Vijaya year)",
    ["Worldwide"],
    "missed",
    "Crores die in one year",
    "No disaster of that size took place."
  ),
  devotee(
    2024,
    "2024 to 2025 (Krodhi year)",
    ["New Delhi", 28.614, 77.209],
    "missed",
    "Delhi bombed and the capital moved",
    "New Delhi was to be bombed in a great war and the capital moved to Anegondi, near Hampi."
  ),
  devotee(
    2024,
    "2024 to 2025 (Krodhi year)",
    NELLORE,
    "missed",
    "Nellore goes under water",
    "This blog dates it to the Krodhi year. Other lists give no date and still expect it."
  ),

  // Still to come, with a date
  devotee(
    2027,
    "2 August 2027",
    ["Path of the solar eclipse"],
    "awaited",
    "A man's shadow in the sun",
    "A figure will be seen in the sun during the eclipse. The eclipse itself is certain, as astronomers have calculated it."
  ),
  hansIndia(
    2034,
    "From 2034",
    ["The sky"],
    "awaited",
    "Jupiter speeds up",
    "Jupiter will cross three signs of the zodiac each year instead of one. Nothing known to astronomy could cause this."
  ),
  devotee(
    2035,
    "March 2035",
    ["Worldwide"],
    "awaited",
    "Kalki shows his cosmic form",
    "He then marches to war, and the Kali Yuga ends."
  ),
  devotee(
    2036,
    "7 to 8 June 2036",
    BANAGANAPALLE,
    "awaited",
    "The buried palm leaves come out",
    "The returned saint takes the original Kalagnanam out of its pit. This would also let the text be checked."
  ),
  devotee(
    2037,
    "2037 to 2041",
    INDIA,
    "awaited",
    "Religious clashes",
    "Fighting between communities kills crores."
  ),
  devotee(
    2039,
    "24 May to 21 June 2039",
    ["Addanki, Andhra Pradesh", 15.811, 79.973],
    "awaited",
    "Earthquake at Addanki",
    "A great earthquake is centred on the town."
  ),
  devotee(
    2040,
    "By 2040",
    KASHI,
    "awaited",
    "The Ganga runs dry for 40 days",
    "No water will flow at Kashi."
  ),
  from(
    "Tupaki",
    "https://www.tupaki.com/politicalnews/article/brahmangari-prophecies-terrible-facts-to-be-revealed/241166"
  )(
    2041,
    "2040 to 2042",
    INDIA,
    "awaited",
    "War between India and Pakistan",
    "A great war takes place and India's territory shrinks."
  ),
  devotee(
    2041,
    "15 to 16 February 2041",
    ["Worldwide"],
    "awaited",
    "Seven crore deaths",
    "They die within two days."
  ),
  devotee(
    2044,
    "26 to 27 November 2044",
    ["Chennai", 13.083, 80.27],
    "awaited",
    "The child who announces the war",
    "A boy with four hands and three legs is born, announces Kalki's war and dies."
  ),
  hansIndia(
    2046,
    "By 2046 or later",
    ["Worldwide"],
    "awaited",
    "The Third World War ends",
    "It ends on a Makara Sankranti day. The devotional blog adds that only one person in seven survives."
  ),
  devotee(
    2054,
    "26 August 2054",
    ["Worldwide"],
    "awaited",
    "Cities under flash floods",
    "Many cities are submerged."
  ),
  devotee(
    2055,
    "July or August 2055",
    ["Tirunelveli, Tamil Nadu", 8.714, 77.757],
    "awaited",
    "Drowned at a festival",
    "Lakhs of people drown on a Sunday."
  ),
  devotee(
    2056,
    "By 2056 to 2057",
    INDIA,
    "awaited",
    "25 Vysya family lines remain",
    "Only 25 of the clans survive."
  ),
  devotee(
    2058,
    "3 February 2058",
    ["Worldwide"],
    "awaited",
    "All nations accept one ruler",
    "Every country hands its power to Kalki, who rules for 108 years. Other texts say 1,008 years."
  ),
  devotee(
    2065,
    "2065 to 2066",
    ["Kurnool, Andhra Pradesh", 15.828, 78.037],
    "awaited",
    "A poison tree at Kurnool",
    "Gas from a neem tree kills thousands."
  ),

  // Still to come, no date
  telugu(
    UNDATED,
    AWAITED,
    MATHAM,
    "awaited",
    "His return as Veera Bhoga Vasantha Rayalu",
    "The central prediction: he comes back to punish the wicked and protect the good."
  ),
  telugu(
    UNDATED,
    AWAITED,
    MATHAM,
    "awaited",
    "False claimants",
    "Before he comes, many will say that they are him. True devotees will not believe them."
  ),
  telugu(
    UNDATED,
    AWAITED,
    MATHAM,
    "awaited",
    "A hall of nine gems",
    "A jewelled pavilion is built at Kandimallayapalle, which grows into a great city. It is the sign that he has come."
  ),
  devotee(
    UNDATED,
    AWAITED,
    MATHAM,
    "awaited",
    "India's economic capital",
    "Kandimallayapalle becomes the richest city in the country."
  ),
  telugu(
    UNDATED,
    AWAITED,
    MATHAM,
    "awaited",
    "His Matham robbed seven times",
    "Thieves come to the monastery seven times."
  ),
  telugu(
    UNDATED,
    AWAITED,
    MATHAM,
    "awaited",
    "Worship lasts as long as the sun and moon",
    "Prayers at his Matham will never stop."
  ),
  telugu360(
    UNDATED,
    AWAITED,
    VIJAYAWADA,
    "awaited",
    "The Krishna touches Durga's nose ring",
    "The river will rise to the face of the goddess on Indrakeeladri hill. This is one of the best known predictions."
  ),
  telugu(
    UNDATED,
    AWAITED,
    VIJAYAWADA,
    "awaited",
    "Kanaka Durga speaks",
    "The goddess talks with her devotees."
  ),
  devotee(
    UNDATED,
    AWAITED,
    VIJAYAWADA,
    "awaited",
    "The hill splits",
    "The idol of Durga moves to Kandimallayapalle."
  ),
  devotee(
    UNDATED,
    AWAITED,
    ["Krishna river dams", 16.575, 79.313],
    "awaited",
    "The Krishna dams break",
    "The dams are washed away and 14 cities are flooded."
  ),
  temples(
    UNDATED,
    AWAITED,
    ["Krishna river", 16.3, 80.7],
    "awaited",
    "A golden chariot in the river",
    "It rises from the water, and those who look at it lose their sight."
  ),
  telugu360(
    UNDATED,
    AWAITED,
    YAGANTI,
    "awaited",
    "The stone bull of Yaganti roars",
    "The Nandi comes alive and bellows when the Kali Yuga ends. Local people say the statue is still growing."
  ),
  devotee(
    UNDATED,
    AWAITED,
    YAGANTI,
    "awaited",
    "Horses from the caves",
    "Millions of horses come out to serve Kalki."
  ),
  temples(
    UNDATED,
    AWAITED,
    SRISAILAM,
    "awaited",
    "Mallikarjuna speaks",
    "The god of Srisailam talks with his devotees."
  ),
  temples(
    UNDATED,
    AWAITED,
    SRISAILAM,
    "awaited",
    "Mallikarjuna leaves for the Vindhyas",
    "The god moves away to the northern mountains."
  ),
  telugu(
    UNDATED,
    AWAITED,
    SRISAILAM,
    "awaited",
    "The old woman at the temple",
    "She stays for about a week in the Bhramaramba temple, bleats like a goat and vanishes."
  ),
  devotee(
    UNDATED,
    AWAITED,
    SRISAILAM,
    "awaited",
    "A crocodile in the temple",
    "It stays in the Bhramaramba temple for eight days."
  ),
  telugu(
    UNDATED,
    AWAITED,
    SRISAILAM,
    "awaited",
    "Fire, smoke and bells",
    "Fire rains on Srisailam, and bells are heard as the stone bull dances."
  ),
  telugu(
    UNDATED,
    AWAITED,
    SRISAILAM,
    "awaited",
    "The wealth of Srisailam shared out",
    "He arrives with a great sword and gives the treasure to good people."
  ),
  temples(
    UNDATED,
    AWAITED,
    TIRUMALA,
    "awaited",
    "All roads to Tirupati close",
    "Nobody can reach the temple. Blogs point to rockfalls on the road in 2015, but say it has not happened yet."
  ),
  temples(
    UNDATED,
    AWAITED,
    TIRUMALA,
    "awaited",
    "Six thieves rob Venkateswara",
    "They take the wealth of the temple."
  ),
  templesIndia(
    UNDATED,
    AWAITED,
    TIRUMALA,
    "awaited",
    "The Tirumala temple closes",
    "It closes for three days in one list and a week in another. Closures during eclipses or in 2020 are sometimes offered as a match."
  ),
  devotee(
    UNDATED,
    AWAITED,
    TIRUMALA,
    "awaited",
    "The right shoulder cracks",
    "The idol of Venkateswara is damaged and an earthquake strikes the hills."
  ),
  devotee(
    UNDATED,
    AWAITED,
    ["Srikalahasti, Andhra Pradesh", 13.75, 79.698],
    "awaited",
    "Srikalahasti closes",
    "The temple shuts for a week. Another list says it will be robbed."
  ),
  temples(
    UNDATED,
    AWAITED,
    ["Sri Kumaraswamy temple"],
    "awaited",
    "The Kumaraswamy temple closes",
    "It stays shut for a week."
  ),
  devotee(
    UNDATED,
    AWAITED,
    INDIA,
    "awaited",
    "120 temples lost",
    "They are taken down or ruined."
  ),
  temples(
    UNDATED,
    AWAITED,
    KANCHI,
    "awaited",
    "Kamakshi's eyes turn red",
    "Her heat kills people in the south."
  ),
  telugu(
    UNDATED,
    AWAITED,
    KANCHI,
    "awaited",
    "Kamakshi weeps",
    "Tears fall from the eyes of the goddess, and hundreds die afterwards."
  ),
  devotee(
    UNDATED,
    AWAITED,
    KANCHI,
    "awaited",
    "A Kamadhenu is born",
    "The wish-giving cow is born to the west of Kanchi."
  ),
  devotee(
    UNDATED,
    AWAITED,
    ["Bengaluru", 12.972, 77.594],
    "awaited",
    "A statue bleeds",
    "The image of Kamakshi in Bengaluru bleeds."
  ),
  temples(
    UNDATED,
    AWAITED,
    ["Bengaluru", 12.972, 77.594],
    "awaited",
    "Mahalakshmi is born",
    "The goddess is born into a merchant family."
  ),
  temples(
    UNDATED,
    AWAITED,
    ["Madurai, Tamil Nadu", 9.92, 78.119],
    "awaited",
    "Meenakshi speaks",
    "The goddess of Madurai talks with people."
  ),
  devotee(
    UNDATED,
    AWAITED,
    ["Kumbakonam, Tamil Nadu", 10.96, 79.384],
    "awaited",
    "The Kumbakonam tower falls",
    "The temple gateway collapses."
  ),
  devotee(
    UNDATED,
    AWAITED,
    ["Rameswaram, Tamil Nadu", 9.288, 79.313],
    "awaited",
    "War at Rameswaram",
    "A battle is fought there."
  ),
  devotee(
    UNDATED,
    AWAITED,
    ["Kaveri river", 10.9, 78.7],
    "awaited",
    "Blood on the banks of the Kaveri",
    "Many die in fighting beside the river."
  ),
  templesIndia(
    UNDATED,
    AWAITED,
    AHOBILAM,
    "awaited",
    "Jasmine on an iron pillar",
    "The pillar sprouts branches and flowers."
  ),
  devotee(
    UNDATED,
    AWAITED,
    AHOBILAM,
    "awaited",
    "Hidden treasure of nine temples",
    "Gold is found at the Narasimha temples around Ahobilam and elsewhere."
  ),
  telugu(
    UNDATED,
    AWAITED,
    MAHANANDI,
    "awaited",
    "Wonders at Mahanandi",
    "The image of Shiva moves, and two snakes live in the temple until one vanishes."
  ),
  devotee(
    UNDATED,
    AWAITED,
    ["Suryanandi, near Nandyal"],
    "awaited",
    "Earthquake at Suryanandi",
    "It destroys the area."
  ),
  telugu(
    UNDATED,
    AWAITED,
    ["Suryanandi, near Nandyal"],
    "awaited",
    "The tree of one moment",
    "A jackfruit tree grows in front of the temple, bears fruit and vanishes at once."
  ),
  telugu(
    UNDATED,
    AWAITED,
    ["Haridwar, Uttarakhand", 29.946, 78.164],
    "awaited",
    "The banyan of Haridwar",
    "The tree shows miracles and the temple doors close."
  ),
  telugu(
    UNDATED,
    AWAITED,
    BANAGANAPALLE,
    "awaited",
    "Flowers above the buried text",
    "A tree over the pit flowers with jasmine or chrysanthemums."
  ),
  webdunia(
    UNDATED,
    AWAITED,
    NELLORE,
    "awaited",
    "The Nellore region sinks",
    "All of it goes under water."
  ),
  temples(
    UNDATED,
    AWAITED,
    ["Rayadurgam, Andhra Pradesh", 14.7, 76.852],
    "awaited",
    "A parrot teaches courage",
    "It recites the duties of heroes."
  ),
  temples(
    UNDATED,
    AWAITED,
    ["Penukonda, Andhra Pradesh", 14.085, 77.596],
    "awaited",
    "Tigers in Penukonda",
    "They roam the town."
  ),
  webdunia(
    UNDATED,
    AWAITED,
    ["Addanki, Andhra Pradesh", 15.811, 79.973],
    "awaited",
    "Nancharamma speaks first",
    "The goddess of Addanki speaks, and many people are lost."
  ),
  webdunia(
    UNDATED,
    AWAITED,
    ["Uppukodur village"],
    "awaited",
    "Signs in the village tank",
    "Omens appear in the water, and honest merchants become few."
  ),
  telugu(
    UNDATED,
    AWAITED,
    ["Kocharlakota"],
    "awaited",
    "A hen speaks",
    "After that, most people borrow money and do not pay it back."
  ),
  telugu(
    UNDATED,
    AWAITED,
    ["Golconda, Hyderabad", 17.383, 78.401],
    "awaited",
    "Two children rule",
    "Two children from Golconda govern the city."
  ),
  devotee(
    UNDATED,
    AWAITED,
    ["Golconda, Hyderabad", 17.383, 78.401],
    "awaited",
    "A cow gives birth to a man",
    "It starts the countdown to a nuclear attack on Hyderabad."
  ),
  devotee(
    UNDATED,
    AWAITED,
    ["Hampi, Karnataka", 15.335, 76.46],
    "awaited",
    "Hampi destroyed",
    "The ruins are hit in a nuclear attack."
  ),
  devotee(
    UNDATED,
    AWAITED,
    ["Udayagiri, Andhra Pradesh", 14.87, 79.31],
    "awaited",
    "The herb of life",
    "The Sanjivini plant is found on the hill."
  ),
  devotee(
    UNDATED,
    AWAITED,
    ["Udayagiri, Andhra Pradesh", 14.87, 79.31],
    "awaited",
    "Vishnu at midnight",
    "He is seen on a night with no moon, and people take it for an eclipse."
  ),
  devotee(
    UNDATED,
    AWAITED,
    ["Bay of Bengal coast", 17.69, 83.22],
    "awaited",
    "The east coast moves 80 miles",
    "An earthquake and tsunami shift the sea and uncover lost temples."
  ),
  devotee(
    UNDATED,
    AWAITED,
    ["Bangladesh and Bengal", 22.0, 89.5],
    "awaited",
    "Giant cyclones",
    "Storms kill crores of people."
  ),
  devotee(
    UNDATED,
    AWAITED,
    ["United States"],
    "awaited",
    "An American city is lost",
    "An earthquake destroys it and only five families survive."
  ),
  hansIndia(
    UNDATED,
    AWAITED,
    ["Central America", 17.22, -89.62],
    "awaited",
    "The Maya return",
    "Their civilisation is revived."
  ),
  devotee(
    UNDATED,
    AWAITED,
    INDIA,
    "awaited",
    "India divided",
    "The land south of the Vindhyas is ruled by a commander of Kalki."
  ),
  devotee(
    UNDATED,
    AWAITED,
    INDIA,
    "awaited",
    "North and south at war",
    "Fighting between the regions kills millions."
  ),
  devotee(
    UNDATED,
    AWAITED,
    ["Telangana and Andhra Pradesh"],
    "awaited",
    "Bloodshed over water and land",
    "The Krishna and Godavari regions fight. The state was divided in 2014, without a war."
  ),
  templesIndia(
    UNDATED,
    AWAITED,
    INDIA,
    "awaited",
    "A leader in saffron",
    "A man in saffron robes takes control and the country sees hope. Supporters of several politicians claim it for them."
  ),
  devotee(
    UNDATED,
    AWAITED,
    INDIA,
    "awaited",
    "Debts paid with gold",
    "A master of alchemy clears the national debt and joins the rivers together."
  ),
  devotee(
    UNDATED,
    AWAITED,
    INDIA,
    "awaited",
    "The freedom fighter who lived on",
    "Alluri Sitarama Raju is said to live on unknown. History records that he was killed in 1924."
  ),
  devotee(
    UNDATED,
    AWAITED,
    INDIA,
    "awaited",
    "Treasures of Vali and Sugriva",
    "They are found, along with a Ramayana written by Hanuman."
  ),
  devotee(
    UNDATED,
    AWAITED,
    INDIA,
    "awaited",
    "Idols show signs",
    "Statues turn, sweat or weep, and Ganesha visits every village."
  ),
  templesIndia(
    UNDATED,
    AWAITED,
    NOWHERE,
    "awaited",
    "Nine-foot clones fight wars",
    "Cloned men or robots become soldiers."
  ),
  templesIndia(
    UNDATED,
    AWAITED,
    NOWHERE,
    "awaited",
    "Small children teach",
    "A child of three foretells the future, and one of five reads the Vedas."
  ),
  templesIndia(
    UNDATED,
    AWAITED,
    NOWHERE,
    "awaited",
    "People need ladders for a small herb",
    "Humans become so small that they climb a niruri plant."
  ),
  templesIndia(
    UNDATED,
    AWAITED,
    NOWHERE,
    "awaited",
    "Very young grandmothers",
    "People marry and have children far too early."
  ),
  devotee(
    UNDATED,
    AWAITED,
    NOWHERE,
    "awaited",
    "Six new diseases",
    "They kill thousands."
  ),
  telugu(
    UNDATED,
    AWAITED,
    NOWHERE,
    "awaited",
    "A sickness of fire",
    "People feel fire in the belly, blisters form in the mouth, and they die where they stand."
  ),
  telugu(
    UNDATED,
    AWAITED,
    NOWHERE,
    "awaited",
    "A cloud of smoke covers the land",
    "People die inside it."
  ),
  webdunia(
    UNDATED,
    AWAITED,
    NOWHERE,
    "awaited",
    "A voice from the sun",
    "Words are heard from the disc of the sun."
  ),
  temples(
    UNDATED,
    AWAITED,
    NOWHERE,
    "awaited",
    "Sunrise at midnight",
    "The sun comes up in the middle of the night."
  ),
  webdunia(
    UNDATED,
    AWAITED,
    NOWHERE,
    "awaited",
    "Blood rains",
    "Red rain falls on villages and towns. Red rain is real and comes from dust or algae, as in Kerala in 2001."
  ),
  webdunia(
    UNDATED,
    AWAITED,
    NOWHERE,
    "awaited",
    "Shiva weeps at poison gas",
    "Tears fall from his eye when it strikes."
  ),
  webdunia(
    UNDATED,
    AWAITED,
    NOWHERE,
    "awaited",
    "Vultures cry and fish speak",
    "Vultures gather day and night, and fish come out of the water to say they will die."
  ),
  webdunia(
    UNDATED,
    AWAITED,
    NOWHERE,
    "awaited",
    "Thunderbolts from a clear sky",
    "Fire rains in daylight and people die."
  ),
  webdunia(
    UNDATED,
    AWAITED,
    NOWHERE,
    "awaited",
    "18 towns looted by day",
    "Set on a Wednesday in a Dhatu year."
  ),
  telugu(
    UNDATED,
    AWAITED,
    NOWHERE,
    "awaited",
    "A comet for thirty days",
    "It points from east to west and the sky turns red."
  ),
  telugu(
    UNDATED,
    AWAITED,
    NOWHERE,
    "awaited",
    "A crimson cloth across the sky",
    "It stretches from east to west."
  ),
  telugu(
    UNDATED,
    AWAITED,
    NOWHERE,
    "awaited",
    "A five-headed goat",
    "It is born to an ordinary goat, and a calf shows outside its mother."
  ),
  telugu(
    UNDATED,
    AWAITED,
    NOWHERE,
    "awaited",
    "Sea life dies",
    "Everything in the sea is lost before he comes."
  ),
  telugu(
    UNDATED,
    AWAITED,
    NOWHERE,
    "awaited",
    "Stones float and wood sinks",
    "Nature works in reverse."
  ),
  telugu(
    UNDATED,
    AWAITED,
    NOWHERE,
    "awaited",
    "Groundwater vanishes",
    "Wells run dry, crops fail and cows give no milk."
  ),
  devotee(
    UNDATED,
    AWAITED,
    NOWHERE,
    "awaited",
    "White crows cry at the village edge",
    "A sign of death."
  ),
  devotee(
    UNDATED,
    AWAITED,
    NOWHERE,
    "awaited",
    "Two golden swans",
    "Those who try to catch them go blind."
  ),
  devotee(
    UNDATED,
    AWAITED,
    NOWHERE,
    "awaited",
    "Giant red ants",
    "They crawl over the earth."
  ),

  // Lines about religion, caste and morals. Some are hostile. They are here
  // because the cited page lists them, not because they are true or fair.
  devotee(
    1999,
    "1999 to 2000 (Pramadhi year)",
    INDIA,
    "claim",
    "Drought and strange rain",
    "Irregular rain and disease begin. The blog gives no event."
  ),
  devotee(
    2000,
    "13 April 2000",
    VIJAYAWADA,
    "claim",
    "A secret visit to Kanaka Durga",
    "The blog says the returned saint came to the temple and married soon after. It gives no evidence."
  ),
  devotee(
    2005,
    "9 April 2005",
    ["Worldwide"],
    "claim",
    "The Final Judgement begins",
    "The blog counts it from this Telugu new year."
  ),
  devotee(
    2009,
    "2005 to 2009",
    MAHANANDI,
    "claim",
    "He visits the temples daily",
    "He is said to have appeared at several temples three times a day until 9 September 2009."
  ),
  devotee(
    2012,
    "2009 to 2013",
    INDIA,
    "claim",
    "Drought and floods under Saturn",
    "Linked to the movement of Saturn. The blog gives no event."
  ),
  devotee(
    2058,
    "2058 to 2059 (Bahudhanya year)",
    ["25 cities"],
    "awaited",
    "Bloodshed in 25 cities",
    "Many die in fighting."
  ),
  prophecyBlog(
    1700,
    "After the Muslim kings",
    INDIA,
    "matched",
    "The Nawabs rule briefly",
    "Muslim rulers take India's hidden treasure, and others then rule in their place. This describes events close to his own time."
  ),
  prophecyBlog(
    1704,
    "From Kali year 4808 (about 1704)",
    INDIA,
    "matched",
    "Dharma only in holy places",
    "Right conduct is left only at pilgrimage centres."
  ),
  prophecyBlog(
    1750,
    MATCHED,
    ["Vijayanagaram"],
    "matched",
    "Vijayanagaram loses its glory",
    "It shines for a time and then fades."
  ),
  prophecyBlog(
    1876,
    "Matched to 1876",
    ["Bangladesh", 22.5, 90.7],
    "matched",
    "Sorrow and deaths in Dhata",
    "Matched to a great cyclone that year."
  ),
  prophecyBlog(
    1913,
    "Matched to 1913, 1943, 1973 and 2003",
    ["Worldwide"],
    "matched",
    "Saturn in Gemini punishes sinners",
    "Matched to wars, famines and earthquakes. Saturn returns to Gemini about every 30 years, and some disaster can always be found."
  ),
  prophecyBlog(
    1980,
    "Matched to November 1980",
    ["Iran and Zimbabwe"],
    "matched",
    "November wars in Raudri",
    "Matched to fighting in two countries."
  ),
  prophecyBlog(
    2000,
    MATCHED,
    INDIA,
    "matched",
    "A foreign way of life becomes one's own",
    "People take up the customs or faith of others."
  ),
  prophecyBlog(
    2000,
    MATCHED,
    ["Gramalapadu, near Dachepalle"],
    "matched",
    "Tamarind on a bitter gourd plant",
    "A plant in a house bears the fruit of another."
  ),
  life(
    1740,
    "In or near his lifetime",
    BANAGANAPALLE,
    "folklore",
    "The Nawab's power declines",
    "The Nawab of Banaganapalle loses income and influence."
  ),
  telugu(
    1619,
    "Shalivahana 1541 to 1555 (about 1619 to 1633)",
    ["South India"],
    "folklore",
    "A comet and deaths in many lands",
    "The date falls in his own lifetime."
  ),
  telugu(
    1646,
    "In or near his lifetime",
    ["Vijayanagara (Hampi)", 15.335, 76.46],
    "folklore",
    "The Vijayanagara kings end",
    "The line from Harihara to Rama Raya ends and Muslim rulers take the land. The great defeat was in 1565, before he was born by most accounts."
  ),
  telugu(
    1650,
    "In or near his lifetime",
    ["Gandikota, Golconda and other forts"],
    "folklore",
    "The Pemmasani line ends",
    "Forts and cities are ruined by the Kshaya year."
  ),
  telugu(
    1700,
    "No date given",
    ["Mughal lands"],
    "folklore",
    "A river floods the Mughal kingdom",
    "It destroys people like a crop."
  ),
  telugu(
    1700,
    "No date given",
    MATHAM,
    "folklore",
    "Ishvaramma, his granddaughter",
    "A sage is born to his son Govindacharya's family and enters samadhi. Her tomb is at the Matham."
  ),
  telugu(
    1700,
    "No date given",
    MATHAM,
    "folklore",
    "His heirs lead the Matham",
    "The descendants of his daughter Narayanamma become its heads."
  ),
  telugu(
    1700,
    "No date given",
    MATHAM,
    "folklore",
    "The disciple raised in a Muslim home",
    "Siddhayya is said to have been a Kshatriya in an earlier life. He becomes the saint's closest disciple."
  ),
  temples(
    2000,
    MATCHED,
    INDIA,
    "matched",
    "Wives rule over husbands",
    "The page lists this as a sign of decline. It reflects the views of its time."
  ),
  temples(
    2000,
    MATCHED,
    INDIA,
    "matched",
    "The good serve the low",
    "Virtuous people work for people of bad character."
  ),
  temples(
    2000,
    MATCHED,
    INDIA,
    "matched",
    "Lust increases",
    "Desire grows among the people."
  ),
  telugu(
    UNDATED,
    AWAITED,
    INDIA,
    "awaited",
    "Burning coals in the mouth",
    "People carry fire in their mouths. Often read as smoking."
  ),
  telugu(
    UNDATED,
    AWAITED,
    INDIA,
    "awaited",
    "Wicked rulers and feasting kings",
    "Rulers forget their duty, and good people die in misery."
  ),
  telugu(
    UNDATED,
    AWAITED,
    INDIA,
    "awaited",
    "Fathers and sons insult each other",
    "Respect and trust inside families disappear."
  ),
  telugu(
    UNDATED,
    AWAITED,
    INDIA,
    "awaited",
    "New diseases from prostitution",
    "Terrible illness spreads. Often read as AIDS."
  ),
  telugu(
    UNDATED,
    AWAITED,
    TIRUMALA,
    "awaited",
    "Muslims also worship Venkateswara",
    "The god is honoured by followers of both faiths."
  ),
  telugu(
    UNDATED,
    AWAITED,
    INDIA,
    "awaited",
    "Brahmins take up other work",
    "They leave their duties, sell their land for other studies, work for others and are no longer invited to rites."
  ),
  telugu(
    UNDATED,
    AWAITED,
    INDIA,
    "awaited",
    "Brahmins and other castes mix",
    "Brahmins marry into other castes and marry widows, and their separate status ends."
  ),
  telugu(
    UNDATED,
    AWAITED,
    INDIA,
    "awaited",
    "The Vedas are read by every caste",
    "The text calls this a loss, because it accepts the caste order of its day."
  ),
  telugu(
    UNDATED,
    AWAITED,
    INDIA,
    "awaited",
    "Shudras live like kings",
    "People of the labouring castes become rich and powerful."
  ),
  telugu(
    UNDATED,
    AWAITED,
    INDIA,
    "awaited",
    "Gurus live in luxury",
    "Religious teachers show off their wealth."
  ),
  telugu(
    UNDATED,
    AWAITED,
    INDIA,
    "awaited",
    "Alcohol corrupts every caste",
    "All four groups give in to drink."
  ),
  telugu(
    UNDATED,
    AWAITED,
    SRISAILAM,
    "awaited",
    "Toddy, fish and brothels at Srisailam",
    "The holy town loses its purity and incurable diseases spread."
  ),
  telugu(
    UNDATED,
    AWAITED,
    ["Hill country"],
    "awaited",
    "Hills broken up for gold",
    "People find gold and dig the hills away."
  ),
  devotee(
    UNDATED,
    AWAITED,
    ["Mecca and Vijayawada"],
    "awaited",
    "A pig in the mosque at Mecca",
    "It is chased and reaches Vijayawada, where millions die. Pigs are unclean in Islam, so many will find this line offensive. Nothing supports it."
  ),
  devotee(
    UNDATED,
    AWAITED,
    ["Muslim and Christian countries"],
    "awaited",
    "Harm to Muslim and Christian countries",
    "It is set in the month of Pushya. The line is a threat against other faiths, found on the blog, and has no basis."
  ),
  devotee(
    2035,
    "2025 to 2035",
    ["Countries that are not Hindu"],
    "awaited",
    "Saturn punishes other countries",
    "The blog says ten years of harm begin on 29 March 2025, with poison gas in the north-east."
  ),
  telugu(
    UNDATED,
    AWAITED,
    TIRUMALA,
    "awaited",
    "Muslims loot the Tirumala temple",
    "The text blames one community. Raids on temples by many kinds of rulers were common in his century."
  ),
  telugu(
    UNDATED,
    AWAITED,
    ["Sirivella, Andhra Pradesh"],
    "awaited",
    "Turks come to Sirivella",
    "A wild fig grows before the temple, and Muslim troops arrive on a Friday in a Bahudhanya year."
  ),
  telugu(
    UNDATED,
    AWAITED,
    INDIA,
    "awaited",
    "Faiths fight each other",
    "Religious conflict grows and people kill each other."
  ),
  telugu(
    UNDATED,
    AWAITED,
    INDIA,
    "awaited",
    "Vaishnavism rises and Shaivism falls",
    "The power of Shiva fades."
  ),
  devotee(
    UNDATED,
    AWAITED,
    MATHAM,
    "awaited",
    "Mass sacrifice at his tomb",
    "After fighting between Shaivas and Vaishnavas, 111,000 men give their lives there and he comes out. This is a legend, and no one should act on it."
  ),
  devotee(
    UNDATED,
    AWAITED,
    ["Yaganti, Srisailam and Kumbakonam"],
    "awaited",
    "Cows killed before the temples",
    "Thousands then die in clashes."
  ),
  devotee(
    UNDATED,
    AWAITED,
    INDIA,
    "awaited",
    "Brahmins serve other castes",
    "They lose their position and work for others."
  ),
  devotee(
    UNDATED,
    AWAITED,
    INDIA,
    "awaited",
    "Vishwabrahmins defeat Brahmins",
    "The saint's own caste wins a battle. The line clearly favours the group that preserved the text."
  ),
  devotee(
    UNDATED,
    AWAITED,
    ["Kanchi, Sringeri and Pushpagiri"],
    "awaited",
    "The great monasteries change hands",
    "They meet trouble and come under Vishwabrahmin heads."
  ),
  devotee(
    UNDATED,
    AWAITED,
    INDIA,
    "awaited",
    "Brahmin astrologers are wrong",
    "Their predictions fail."
  ),
  devotee(
    UNDATED,
    AWAITED,
    INDIA,
    "awaited",
    "Incest becomes common",
    "The blog lists it as a sign of moral collapse."
  ),
  devotee(
    UNDATED,
    AWAITED,
    INDIA,
    "awaited",
    "Atheism grows and adultery is normal",
    "Faith and marriage lose their hold."
  ),
  telugu(
    UNDATED,
    AWAITED,
    INDIA,
    "awaited",
    "Men take each other's wives",
    "Marriage and kinship are ignored by men and women alike."
  ),
  telugu(
    UNDATED,
    AWAITED,
    INDIA,
    "awaited",
    "Prostitution ends",
    "Those in it marry and settle down."
  ),
  telugu(
    UNDATED,
    AWAITED,
    INDIA,
    "awaited",
    "Hunger among Brahmins",
    "They lack food and cloth when he arrives."
  ),
  telugu(
    UNDATED,
    AWAITED,
    INDIA,
    "awaited",
    "Sinners multiply",
    "The wicked grow in number until their blood lightens the earth."
  ),
  telugu(
    UNDATED,
    AWAITED,
    KASHI,
    "awaited",
    "Kashi fades and Kanchi rises",
    "The glory of Kashi, Kumbakonam and Gokarna declines. Fighting also breaks out in Kashi."
  ),
  telugu(
    UNDATED,
    AWAITED,
    ["Delhi", 28.656, 77.241],
    "awaited",
    "The ruler of Delhi perishes",
    "No name is given. Plague also spreads from there to Rameswaram."
  ),
  telugu(
    UNDATED,
    AWAITED,
    ["Narmada river", 22.7, 75.9],
    "awaited",
    "Southern wars",
    "Kings conquer the south, wash their swords in the Narmada and go on to Kashi."
  ),
  telugu(
    UNDATED,
    AWAITED,
    ["Vijayanagara (Hampi)", 15.335, 76.46],
    "awaited",
    "The old throne rises",
    "The throne of the Rayas comes out of the ground."
  ),
  telugu(
    UNDATED,
    AWAITED,
    ["Chola country, Tamil Nadu"],
    "awaited",
    "Losses in the Chola country",
    "The region suffers."
  ),
  telugu(
    UNDATED,
    AWAITED,
    ["Palnadu, Andhra Pradesh", 16.4, 79.6],
    "awaited",
    "People live on raw leaves",
    "Famine comes to Palnadu."
  ),
  telugu(
    UNDATED,
    AWAITED,
    ["Between the Krishna and Godavari"],
    "awaited",
    "Mahadeva the temple builder",
    "A Shaiva is born who builds temples for every sect."
  ),
  telugu(
    UNDATED,
    AWAITED,
    ["Kandanuru (Kurnool)"],
    "awaited",
    "A tamarind before the temple",
    "It sprouts in front of the Gopala temple."
  ),
  telugu(
    UNDATED,
    AWAITED,
    ["Alampur, Telangana", 15.879, 78.134],
    "awaited",
    "Signs at Alampur",
    "Omens appear, and local chiefs fight and fall."
  ),
  telugu(
    UNDATED,
    AWAITED,
    ["North of Mahanandi"],
    "awaited",
    "Many sages with tricks",
    "They perform illusions."
  ),
  telugu(
    UNDATED,
    AWAITED,
    ["Gadag, Raichur, Warangal and others"],
    "awaited",
    "Old towns prosper",
    "Several towns grow rich again."
  ),
  telugu(
    UNDATED,
    AWAITED,
    NOWHERE,
    "awaited",
    "People with lotus marks",
    "Strangers appear with marks on their feet. They must not be mistaken for him."
  ),
  telugu(
    UNDATED,
    AWAITED,
    NOWHERE,
    "awaited",
    "Women's eyes bleed",
    "Hail falls like arrows, and all rivers but one run dry."
  ),
  telugu(
    UNDATED,
    AWAITED,
    NOWHERE,
    "awaited",
    "A full moon on a moonless night",
    "Those who look at it die."
  ),
  telugu(
    UNDATED,
    AWAITED,
    NOWHERE,
    "awaited",
    "A star in the south",
    "It appears in a Krodhi year as a sign of destruction."
  ),
  telugu(
    UNDATED,
    AWAITED,
    NOWHERE,
    "awaited",
    "Childless women have children",
    "One of the signs before he comes."
  ),
  telugu(
    UNDATED,
    AWAITED,
    NOWHERE,
    "awaited",
    "Armies destroyed",
    "Kings with great armies are wiped out, and thieves fill the villages."
  ),
  telugu(
    UNDATED,
    AWAITED,
    NOWHERE,
    "awaited",
    "The swords of the north",
    "Swords cut in the north and the east turns to dust."
  ),
  devotee(
    UNDATED,
    AWAITED,
    MATHAM,
    "awaited",
    "The stone that makes gold",
    "The Parusuvedhi moves from Srisailam to Kandimallayapalle."
  ),
  devotee(
    UNDATED,
    AWAITED,
    NOWHERE,
    "awaited",
    "Tiny people are born",
    "The blog calls them Lilliputians."
  ),
  devotee(
    UNDATED,
    AWAITED,
    NOWHERE,
    "awaited",
    "Illness on a new moon day",
    "Strange diseases, perhaps man-made, strike in the month of Visakha."
  )
];

const show = wiki("The_Simpsons_future_predictions");
const collider = from(
  "Collider, 2026",
  "https://collider.com/predictions-the-simpsons-came-true/"
);
const fox = from(
  "New York Post list on Fox News, 2019",
  "https://noticias.foxnews.com/entertainment/the-simpsons-has-predicted-the-future-many-times-heres-the-list.print"
);
const snopes = from(
  "Snopes, Simpsons prediction hoaxes",
  "https://www.snopes.com/list/simpson-predictions-internet-hoaxes/"
);
const lead = from(
  "Lead Stories, 2021",
  "https://leadstories.com/hoax-alert/2021/05/fact-check-the-simpsons-did-not-predict-george-floyd-death-the-notre-dame-fire-the-ebola-breakout-or-donald-trump-touching-an-orb.html"
);

const SIMPSONS = [
  fox(
    1990,
    "Shown 1990, matched to 2011",
    ["Near a nuclear plant, Argentina"],
    "matched",
    "A three-eyed fish",
    '"Two Cars in Every Garage and Three Eyes on Every Fish" has Blinky, a fish changed by nuclear waste. A three-eyed fish was later caught in Argentina.'
  ),
  snopes(
    1990,
    "Shown 1990, matched to 2016",
    ["Russia"],
    "explained",
    "Covering Michelangelo's David",
    '"Itchy & Scratchy & Marge" has a campaign against the nude statue. People have wanted to cover it since 1504, so the episode made fun of something already real.'
  ),
  show(
    1992,
    "Shown January 1992",
    ["Minneapolis, USA", 44.974, -93.258],
    "matched",
    "The Super Bowl winner",
    '"Lisa the Greek" picked Washington, who won days later. Staff changed the line in the next year\'s repeat to pick Dallas, who also won.'
  ),
  fox(
    1993,
    "Shown 1993, matched to 2003",
    ["Las Vegas, USA", 36.121, -115.174],
    "matched",
    "The tiger attack",
    '"$pringfield" shows two magicians attacked by their white tiger. Roy Horn of Siegfried & Roy was badly hurt by a tiger ten years later.'
  ),
  collider(
    1993,
    "Shown 1993, matched to 1997",
    ["Film"],
    "matched",
    '"Ice to see you"',
    'McBain\'s joke in "Last Exit to Springfield" is like the ice jokes in the film Batman & Robin.'
  ),
  fox(
    1994,
    "Shown 1994, matched to 2013",
    ["Europe"],
    "matched",
    "Horse meat in the food",
    'The school cook uses "assorted horse parts". Horse meat was found in beef products across Europe in 2013.'
  ),
  fox(
    1994,
    "Shown 1994, matched to 2013",
    ["Space"],
    "matched",
    "An ordinary person in space",
    'In "Deep Space Homer", NASA sends an average man into space. Later contests offered such flights.'
  ),
  show(
    1994,
    "Shown 1994",
    ["Not a prediction"],
    "explained",
    "Autocorrect",
    '"Beat up Martin" becomes "Eat up Martha". It was a joke about a real device of the time, the Apple Newton.'
  ),
  show(
    1994,
    "Shown 1994, matched to 2023",
    ["New York", 40.713, -74.001],
    "matched",
    "A president is arrested",
    'A news joke in "Lisa vs. Malibu Stacy" is compared with the criminal charges against Donald Trump.'
  ),
  snopes(
    1995,
    "Shown 1995",
    ["Not a prediction"],
    "explained",
    "The smartwatch",
    'In "Lisa\'s Wedding" a man speaks into his watch. Wrist phones had been in comics and science fiction for decades.'
  ),
  collider(
    1995,
    "Shown 1995, matched to 2012",
    ["The Shard, London", 51.505, -0.087],
    "matched",
    "The Shard",
    'A pointed tower stands behind Tower Bridge in "Lisa\'s Wedding". The source itself says this may be reading too much into it.'
  ),
  collider(
    1995,
    "Shown 1995, matched to 2013",
    ["Houston, USA", 29.76, -95.37],
    "matched",
    "The stolen lemon tree",
    '"Lemon of Troy" is about a stolen tree. One was stolen in Houston years later.'
  ),
  show(
    1996,
    "Shown 1996, matched to 2021",
    ["US Capitol, Washington", 38.89, -77.009],
    "matched",
    "Storming the Capitol",
    'A cartoon in "The Day the Violence Died" has armed figures running up the steps. It was later compared with 6 January 2021.'
  ),
  lead(
    1997,
    "Shown 1997, matched to 2014",
    ["West Africa"],
    "explained",
    "The Ebola book",
    'Marge offers Bart "Curious George and the Ebola Virus". Ebola was discovered in 1976 and was already well known.'
  ),
  fox(
    1997,
    "Shown 1997, matched to 2001",
    ["New York", 40.713, -74.013],
    "matched",
    "New York, $9 and 11",
    "A bus advert shows a 9 beside the Twin Towers, which look like an 11. The writers have called it a coincidence."
  ),
  show(
    1998,
    "Shown 1998, matched to 2017",
    ["Fox Studios, Los Angeles", 34.051, -118.413],
    "matched",
    "Disney owns Fox",
    'A sign in "When You Dish Upon a Star" says 20th Century Fox is "A Division of Walt Disney Co." Disney announced the purchase 19 years later.'
  ),
  fox(
    1998,
    "Shown 1998, matched to 2012",
    ["CERN, Geneva", 46.234, 6.053],
    "explained",
    "The Higgs boson",
    "Homer's blackboard sum in \"The Wizard of Evergreen Terrace\" is often said to give the particle's mass. It gives a number several times too large, and the particle was first proposed in 1964."
  ),
  fox(
    1998,
    "Shown 1998, matched to 2013",
    ["United States"],
    "matched",
    "Stealing used grease",
    'Homer and Bart sell old cooking grease in "Lard of the Dance". Real thieves were caught doing it.'
  ),
  fox(
    1999,
    "Shown 1999, matched to 2013",
    ["Fukushima, Japan", 37.421, 141.033],
    "matched",
    "Mutant vegetables",
    "Homer grows a tomato crossed with tobacco. Photos of odd vegetables spread after the Fukushima accident, but no link to radiation was proven."
  ),
  show(
    2000,
    "Shown March 2000, matched to 2016",
    ["Washington, USA", 38.898, -77.037],
    "matched",
    "President Trump",
    'In "Bart to the Future", President Lisa says she inherited a budget crisis from President Trump. He was already exploring a run for president at the time.'
  ),
  lead(
    2000,
    "Shown 2000, matched to 2021",
    ["US Capitol, Washington", 38.89, -77.009],
    "matched",
    "Kamala Harris and the purple suit",
    "President Lisa wears a purple suit and pearls, much like the vice president at the 2021 inauguration."
  ),
  collider(
    2002,
    "Shown 2002, matched to 2013",
    ["Buenos Aires, Argentina", -34.6, -58.38],
    "matched",
    "Ferrets sold as poodles",
    "Fat Tony glues cotton balls to ferrets. A buyer in Argentina later said he had been tricked this way."
  ),
  show(
    2004,
    "Shown 2004, matched to 2021",
    ["Cinema"],
    "matched",
    "A fourth Matrix film",
    "A cinema poster shows one 17 years early."
  ),
  show(
    2005,
    "Shown 2005, matched to 2018",
    ["Canada", 45.424, -75.7],
    "matched",
    "Legal cannabis in Canada",
    'A line in "Midnight Rx" says it is legal there. Canada made it legal in 2018.'
  ),
  fox(
    2008,
    "Shown 2008, matched to 2012",
    ["Pennsylvania, USA", 40.27, -76.88],
    "matched",
    "The voting machine",
    "Homer's vote for Obama is changed to McCain. Four years later a faulty machine in Pennsylvania did the same kind of thing and was taken out of use."
  ),
  show(
    2010,
    "Shown February 2010, matched to 2018",
    ["Pyeongchang, South Korea", 37.37, 128.39],
    "matched",
    "Curling gold for the USA",
    'Homer and Marge beat Sweden in "Boy Meets Curl". The US men beat Sweden for gold eight years later.'
  ),
  fox(
    2010,
    "Shown 2010, matched to 2016",
    ["Stockholm, Sweden", 59.329, 18.069],
    "matched",
    "A Nobel Prize winner",
    'Milhouse\'s betting card in "Elementary School Musical" names Bengt Holmström for economics. He shared the prize in 2016. He was already seen as a likely winner.'
  ),
  fox(
    2012,
    "Shown 2012, matched to 2015",
    ["Athens, Greece", 37.984, 23.728],
    "explained",
    "Greece runs out of money",
    "A news line says Europe has put Greece on eBay. The debt crisis had already begun in 2009."
  ),
  fox(
    2012,
    "Shown 2012, matched to 2017",
    ["Houston, USA", 29.685, -95.411],
    "matched",
    "Lady Gaga flies",
    'She is lifted on wires in "Lisa Goes Gaga", much like her Super Bowl show five years later.'
  ),
  collider(
    2012,
    "Shown 2012, matched to 2023",
    ["Online"],
    "explained",
    "An X app",
    "An X-shaped icon on Homer's phone is compared with the new name of Twitter. Pictures shared online were altered to look closer."
  ),
  show(
    2014,
    "Shown March 2014, matched to 2015",
    ["Zurich, Switzerland", 47.381, 8.575],
    "matched",
    "Corruption at FIFA",
    '"You Don\'t Have to Live Like a Referee" is about corrupt football officials. Arrests followed a year later, but the accusations were already public.'
  ),
  from(
    "Uproxx",
    "https://uproxx.com/tv/the-simpsons-predicted-it-matt-selman/"
  )(
    2015,
    "Shared from 2015",
    ["Trump Tower, New York", 40.762, -73.974],
    "hoax",
    "Trump on the escalator",
    "The cartoon is said to be from 2000. It was made in 2015, just after the real event, as a parody."
  ),
  show(
    2016,
    "Shown 3 April 2016",
    ["Houston, USA", 29.685, -95.411],
    "matched",
    "Villanova wins",
    'A blackboard joke said "If Villanova doesn\'t win, we lose everything". They won the next day.'
  ),
  show(
    2016,
    "Shown 2016, matched to 2024",
    ["United States"],
    "explained",
    "Headsets in public",
    '"Friends and Family" shows people wearing virtual reality headsets everywhere. Such headsets were already on sale.'
  ),
  snopes(
    2017,
    "Shared from 2017",
    ["Riyadh, Saudi Arabia", 24.66, 46.63],
    "hoax",
    "Trump and the glowing orb",
    "The cartoon was made days after the real photograph, not years before."
  ),
  snopes(
    2019,
    "Shared from April 2019",
    ["Notre-Dame, Paris", 48.853, 2.35],
    "hoax",
    "The Notre-Dame fire",
    "The building is from a 2007 episode. The flames and Mr. Burns were added to the picture later."
  ),
  lead(
    2020,
    "Shared from 2020",
    ["Minneapolis, USA", 44.934, -93.262],
    "hoax",
    "The death of George Floyd",
    "The pictures never appeared in the show."
  ),
  from(
    "Yahoo News, on Snopes checks",
    "https://malaysia.news.yahoo.com/d-oh-no-simpsons-did-154904555.html"
  )(
    2020,
    "Shared from 2020",
    ["Worldwide"],
    "hoax",
    "The coronavirus",
    '"Marge in Chains" (1993) has an "Osaka Flu" that arrives in parcels. Fact checkers rejected the claim that it foretold COVID-19.'
  ),
  from(
    "Yahoo News",
    "https://malaysia.news.yahoo.com/d-oh-no-simpsons-did-154904555.html"
  )(
    2022,
    "Shared from September 2022",
    ["United Kingdom"],
    "hoax",
    "The death of Queen Elizabeth II",
    "No episode gave the date of her death."
  ),
  from(
    "Black Dot Research",
    "https://blackdotresearch.sg/did-the-simpsons-predict-the-baltimore-bridge-collapse/"
  )(
    2023,
    "Shared from June 2023",
    ["North Atlantic", 41.73, -49.95],
    "hoax",
    "The Titan submersible",
    "Fact checkers found no credible evidence that the show predicted the loss of the vessel."
  ),
  from(
    "Snopes",
    "https://www.snopes.com/fact-check/simpsons-predicted-baltimore-bridge-collapse/"
  )(
    2024,
    "Shared from March 2024",
    ["Baltimore, USA", 39.217, -76.529],
    "hoax",
    "The Baltimore bridge",
    "The picture was made with AI after the bridge fell. The show's producer said it is not from any episode."
  ),
  from("USA Today fact check, 2024")(
    2024,
    "Shared from May 2024",
    ["Worldwide"],
    "hoax",
    "The great solar storm",
    "No episode predicted the storm of 2024."
  ),
  from("USA Today fact check, 2024")(
    2024,
    "Shared from July 2024",
    ["Butler, USA", 40.857, -79.971],
    "hoax",
    "The shooting of Donald Trump",
    "The pictures of his death or shooting are fakes. They have been shared in several versions since at least 2020."
  ),
  from(
    "Lead Stories, 2025",
    "https://leadstories.com/hoax-alert/2025/04/fact-check-the-simpsons-did-not-predict-april-29-2025-will-be-the-day-everything-stops.html"
  )(
    2025,
    "Shared from April 2025",
    ["Worldwide"],
    "hoax",
    "The day everything stops",
    "The show never said the world would stop on 29 April 2025."
  )
];

export const PROPHECY = [
  being(
    "veera-brahmam",
    "Veera Brahmam Swamy",
    "📜",
    "A Telugu saint and carpenter who wrote the Kalagnanam, a book about the future.",
    'Potuluri Veerabrahmendra Swamy is honoured as a divine sage across Andhra Pradesh and Telangana. These are the predictions found in his name. Texts differ, most were matched to events only afterwards, and the first printed edition is from 1970, so "said to have happened" is the view of believers, not proof. Some lines are hostile to a religion or caste. They are listed because a source contains them, not because they are true.',
    KALAGNANAM,
    "Potuluri Veerabrahmendra Swamy, Brahmamgaru, Kalagnanam"
  ),
  being(
    "simpsons",
    "The Simpsons Show",
    "📺",
    "A cartoon said to have shown the future again and again.",
    "The series has run since 1989, with hundreds of episodes full of jokes about the news. As its producer Al Jean put it, if you throw enough darts you will hit some bullseyes. Many shared pictures are fakes made after the event.",
    SIMPSONS,
    "Simpsons predictions"
  )
];
