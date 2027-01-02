/**
 * Public figures with a documented link to Jeffrey Epstein.
 *
 * Being listed is not an accusation. Each entry keeps to what released files,
 * courts or the person put on record, with their answer where one is known.
 * Victims, people who may be victims, and private individuals are left out.
 */
import { record } from "./record";

const PAGE =
  "https://en.wikipedia.org/wiki/List_of_people_named_in_the_Epstein_files";

/** `year` only groups the list: convicted or charged first, then A to Z. */
const person = (name, role, when, text, status = "named", page = undefined) =>
  record(
    status === "named" ? 2026 : 2025,
    when,
    [role],
    status,
    name,
    text,
    "Wikipedia, which cites the files and news reports",
    page
      ? `https://en.wikipedia.org/wiki/${page}`
      : `${PAGE}#${encodeURIComponent(name.replace(/ /g, "_"))}`
  );

export const EPSTEIN_PEOPLE = [
  // Convicted, charged or arrested
  person(
    "Jeffrey Epstein",
    "Financier",
    "Convicted 2008, died 2019",
    "Convicted in Florida of soliciting a minor. He died in jail in 2019 while waiting for trial on federal sex trafficking charges.",
    "proven",
    "Jeffrey_Epstein"
  ),
  person(
    "Ghislaine Maxwell",
    "Epstein's close associate",
    "Convicted 2021",
    "Found guilty of child sex trafficking and other crimes, and sentenced to 20 years. She is the only person convicted of helping Epstein.",
    "proven"
  ),
  person(
    "Jean-Luc Brunel",
    "French model agent",
    "Died 2022",
    "Took 25 trips on Epstein's plane, and an FBI paper from 2019 lists him as a co-conspirator. He died in a Paris jail while under investigation for rape and trafficking of minors, so he was never tried.",
    "unresolved"
  ),
  person(
    "Thorbjørn Jagland",
    "Former prime minister of Norway",
    "Charged February 2026",
    "Charged with gross corruption over his links to Epstein. He planned a family trip to the island in 2014, which was cancelled. He denies any crime.",
    "unresolved"
  ),
  person(
    "Andrew Mountbatten-Windsor",
    "Former Prince Andrew, UK",
    "Arrested February 2026",
    "Lost his titles in 2025. He was arrested on suspicion of misconduct in public office and released without charge. Virginia Giuffre accused him of sexual abuse. He denied it and settled her lawsuit in 2022.",
    "unresolved"
  ),
  person(
    "Peter Mandelson",
    "Former UK minister and ambassador",
    "Arrested February 2026",
    "Accused of passing government information to Epstein in 2009 and 2010. He was removed as ambassador, left the House of Lords, and was arrested and bailed. He denies wrongdoing and apologised to the victims for keeping up the friendship.",
    "unresolved"
  ),

  // Politics, government and royalty
  person(
    "Alexander Acosta",
    "US attorney, later labour secretary",
    "2007 to 2008",
    "Approved the deal that spared Epstein from federal charges. He resigned from the cabinet in 2019 and defended the deal as the best result possible at the time.",
    "named",
    "Jeffrey_Epstein"
  ),
  person(
    "Steve Bannon",
    "Former White House strategist",
    "To 2019",
    "Exchanged thousands of texts with Epstein, was offered his homes and plane, and coached him for the media."
  ),
  person(
    "Ehud Barak",
    "Former prime minister of Israel",
    "2010 to 2019",
    "Met Epstein more than 60 times and stayed in a building he managed. He has denied taking part in or seeing any wrongdoing."
  ),
  person(
    "Tom Barrack",
    "US ambassador to Turkey",
    "From the early 2000s",
    "Exchanged invitations, introductions and business ideas with Epstein."
  ),
  person(
    "Sergei Belyakov",
    "Former deputy minister, Russia",
    "2010s",
    "Helped arrange a Russian visa for Epstein, who introduced him to investors."
  ),
  person(
    "Børge Brende",
    "Head of the World Economic Forum",
    "2010s",
    "Exchanged more than 120 messages with Epstein and was a dinner guest. He resigned in 2026."
  ),
  person(
    "Albert Bryan Jr.",
    "Governor, US Virgin Islands",
    "2010s",
    "Epstein wrote to him about clearing land. He denies any wrongdoing."
  ),
  person(
    "William Burns",
    "Former CIA director",
    "2014",
    "Had three meetings with Epstein while at the State Department. He said he regretted them."
  ),
  person(
    "Vitaly Churkin",
    "Russian ambassador to the UN, died 2017",
    "2010s",
    "Files suggest regular meetings, and an offer to help his son find work."
  ),
  person(
    "Bill Clinton",
    "Former US president",
    "2001 to 2004",
    "Travelled on Epstein's plane at least 16 times. He says he cut ties before the 2006 charges, knew nothing of the crimes and never went to the island. Epstein's victims have not accused him."
  ),
  person(
    "Doug Band",
    "Former aide to Bill Clinton",
    "2002 to 2011",
    "Connected Clinton with Epstein and flew on his jet more than 35 times. In 2011 he removed Maxwell from Clinton event lists."
  ),
  person(
    "Sarah Ferguson",
    "Former Duchess of York, UK",
    "2009 to 2011",
    'Called Epstein a "brother" in an email. She called the link a "gigantic error of judgment" in public, then apologised to him in private.'
  ),
  person(
    "John de Jongh Jr.",
    "Former governor, US Virgin Islands",
    "2008 to 2009",
    "Emails show that Epstein paid university fees for his children."
  ),
  person(
    "Mona Juul",
    "Norwegian diplomat",
    "Resigned February 2026",
    "Resigned as ambassador over what the ministry called a serious failure of judgement."
  ),
  person(
    "Robert F. Kennedy Jr.",
    "US health secretary",
    "1990s to 2013",
    "Said he flew on Epstein's plane. Files describe two trips with Epstein and Maxwell."
  ),
  person(
    "Gary King",
    "Former attorney general, New Mexico",
    "To 2014",
    "Took campaign money from Epstein and visited his ranch. He said he did not remember meeting him."
  ),
  person(
    "Miroslav Lajčák",
    "Former UN General Assembly president, Slovakia",
    "2017 to 2019",
    "Resigned as national security adviser after his emails with Epstein, which discussed young women, were released."
  ),
  person(
    "Jack Lang",
    "Former minister of culture, France",
    "2012 to 2019",
    "Resigned as head of the Arab World Institute when prosecutors opened a tax and money laundering inquiry."
  ),
  person(
    "Caroline Lang",
    "French film producer",
    "2010s",
    "Co-owned a company with Epstein. She is part of the same inquiry as her father, and says she did not know she was in his will."
  ),
  person(
    "Howard Lutnick",
    "US commerce secretary",
    "2012 to 2017",
    "Planned a visit to the island in 2012, although he had said he ended contact about 2005."
  ),
  person(
    "Kenneth Mapp",
    "Former governor, US Virgin Islands",
    "2016",
    "Asked Epstein about borrowing 275 million dollars for the government."
  ),
  person(
    "Matthew Menchel",
    "Former US prosecutor",
    "2007 to 2018",
    "Was the chief criminal prosecutor during the 2007 deal, and later met and wrote to Epstein for years."
  ),
  person(
    "Queen Mette-Marit of Norway",
    "Norwegian royal",
    "2011 to 2014",
    "Stayed at Epstein's Palm Beach house in 2013. She has said she regrets the contact and stands with the victims."
  ),
  person(
    "George J. Mitchell",
    "Former US senator",
    "2003 to 2013",
    "Kept in contact after the 2008 conviction. Giuffre alleged in 2016 that she was sent to him. He denies ever meeting her and says it was a mistaken identity."
  ),
  person(
    "Mohammed bin Salman, Crown Prince of Saudi Arabia",
    "Crown prince",
    "2016",
    "Epstein wrote that he was given a tent after a visit, and kept a photo of the two of them."
  ),
  person(
    "Robert Mugabe",
    "Former leader of Zimbabwe, died 2019",
    "2015 to 2017",
    "An FBI report said Epstein managed money for him. This has not been confirmed."
  ),
  person(
    "Andrés Pastrana Arango",
    "Former president of Colombia",
    "2003",
    "Flew on Epstein's jet to the Bahamas. He said it was a stop on the way to Cuba."
  ),
  person(
    "John Phelan",
    "Former US Navy secretary",
    "2006",
    "Is on a passenger list for Epstein's plane."
  ),
  person(
    "Stacey Plaskett",
    "US Virgin Islands delegate to Congress",
    "February 2019",
    "Exchanged texts with Epstein during a hearing. She points to her record against sexual crimes."
  ),
  person(
    "Hardeep Singh Puri",
    "Union minister, India",
    "2010s",
    "Exchanged emails with Epstein. He says they met three or four times, for work, while he was at the International Peace Institute."
  ),
  person(
    "Bill Richardson",
    "Former governor, New Mexico, died 2023",
    "After 2006",
    "Arranged at least nine meetings with Epstein. Giuffre named him in court papers, and he denied it."
  ),
  person(
    "Terje Rød-Larsen",
    "Norwegian diplomat",
    "2010s",
    'Called Epstein his "best friend". His children were named in Epstein\'s will.'
  ),
  person(
    "Kathryn Ruemmler",
    "Former White House counsel",
    "2014 to 2019",
    "Accepted gifts and wrote to Epstein often. She resigned from Goldman Sachs, called the link professional and said she regrets it."
  ),
  person(
    "Princess Sofia, Duchess of Värmland",
    "Swedish royal",
    "2005",
    "Met Epstein a few times before her marriage. The court says she turned down a trip to his island."
  ),
  person(
    "Larry Summers",
    "Former US treasury secretary",
    "To July 2019",
    "Asked Epstein for personal advice until days before the arrest. He gave up his Harvard posts and a seat on OpenAI's board."
  ),
  person(
    "Donald Trump",
    "US president",
    "Late 1980s to about 2004",
    "Was a friend of Epstein for years and flew on his plane in the 1990s. He says he broke off contact and knew nothing of the crimes, and that a birthday letter in his name is not his. Women have made accusations, which he denies. No crime has been established.",
    "named",
    "Relationship_of_Donald_Trump_and_Jeffrey_Epstein"
  ),
  person(
    "Karim Wade",
    "Senegalese politician",
    "2013",
    "Epstein helped with his legal and lobbying costs."
  ),
  person(
    "Ken Starr",
    "US lawyer, died 2022",
    "2007 to 2017",
    "Helped win the 2008 plea deal and stayed in friendly contact."
  ),

  // Business and finance
  person(
    "Anil Ambani",
    "Indian businessman",
    "2017 to 2019",
    "Sought White House contacts through Epstein and visited his house in 2019."
  ),
  person(
    "Adam Back",
    "Blockstream co-founder",
    "2014",
    "Was invited to the island. Epstein put 500,000 dollars into Blockstream through a fund."
  ),
  person(
    "Leon Black",
    "Apollo co-founder",
    "To 2018",
    "Paid Epstein about 170 million dollars for tax and estate advice, and stepped down from Apollo in 2021. He said he did not know of the crimes."
  ),
  person(
    "Leonard Blavatnik",
    "Businessman",
    "2010s",
    "Exchanged emails with Epstein and was invited to gatherings."
  ),
  person(
    "Todd Boehly",
    "Chairman of Chelsea FC",
    "2011",
    "Emails show two arranged meetings, partly about a business bid."
  ),
  person(
    "Flavio Briatore",
    "Italian businessman",
    "No date given",
    "Kept in contact by email."
  ),
  person(
    "Sergey Brin",
    "Google co-founder",
    "No date given",
    "Files indicate a visit to the island and messages with Maxwell about dinners."
  ),
  person(
    "Nick Candy",
    "Property developer, UK",
    "No date given",
    "Had contact with Maxwell and other associates of Epstein."
  ),
  person(
    "Francisco D'Agostino",
    "Businessman",
    "2012 to 2018",
    "Visited Epstein in several places and proposed deals in Venezuela."
  ),
  person(
    "Glenn Dubin",
    "Hedge fund manager",
    "1996 to 2010s",
    "He and his wife flew on Epstein's planes at least 18 times. Giuffre named him in sworn testimony, and he denies the claims."
  ),
  person(
    "Eva Andersson-Dubin",
    "Doctor and former Miss Sweden",
    "1980s to 2010s",
    "Was Epstein's girlfriend for 11 years before her marriage and stayed in contact."
  ),
  person(
    "Andrew Farkas",
    "Property investor",
    "2010 to 2019",
    "Co-owned a marina with Epstein and raised money from him for a Harvard club. He says it was business and regrets it."
  ),
  person(
    "Bill Gates",
    "Microsoft co-founder",
    "From 2011",
    "Met Epstein many times. He called it foolish and a mistake. He rejects claims in a draft email by Epstein, who appeared to use an affair to put pressure on him."
  ),
  person(
    "Gordon Getty",
    "Oil heir",
    "2013 to 2018",
    "Met and wrote to Epstein after the conviction."
  ),
  person(
    "Stephen Hanson",
    "Restaurant owner",
    "Decades",
    "A long-time friend who was once named as a backup executor of the will."
  ),
  person(
    "Josh Harris",
    "Apollo co-founder, sports team owner",
    "2013 to 2016",
    "Exchanged emails and met Epstein in 2014. He denies having had a relationship with him."
  ),
  person(
    "Reid Hoffman",
    "LinkedIn co-founder",
    "2013 to 2015",
    "Visited the island in 2014 and hosted a dinner that Epstein attended. He has apologised for helping to repair his image."
  ),
  person(
    "Darren Indyke",
    "Epstein's lawyer",
    "To 2019",
    "Is co-executor of the estate. His name is in FBI papers on possible associates. He was never charged and denies knowing of the abuse.",
    "named",
    "Epstein_files"
  ),
  person(
    "Richard Kahn",
    "Epstein's accountant",
    "To 2019",
    "Is co-executor of the estate and gave evidence to Congress in March 2026. He was never charged and denies knowing of the abuse.",
    "named",
    "Epstein_files"
  ),
  person(
    "Henry Jarecki",
    "Psychiatrist and investor",
    "From 2008",
    "Was a friend of Epstein. A woman sued him in 2024 and dropped the case in 2025. He said the relationship was consensual."
  ),
  person(
    "Nicole Junkermann",
    "German investor",
    "2010s",
    "Kept up a close friendship by email after the conviction."
  ),
  person(
    "Brad S. Karp",
    "Chair of the law firm Paul Weiss",
    "2015 to 2019",
    "Attended dinners and asked for a favour for his son. He resigned as chair in 2026."
  ),
  person(
    "Bobby Kotick",
    "Former Activision head",
    "2013",
    "Was invited to events and discussed game sales by email."
  ),
  person(
    "Ronald Lauder",
    "Cosmetics heir",
    "2014",
    "Epstein set up a company for him to share ownership of an artwork."
  ),
  person(
    "Todd Meister",
    "Venture capitalist",
    "2012 to 2013",
    "Visited the island and introduced people to Epstein. He says he did no business with him."
  ),
  person(
    "David Mitchell",
    "Property developer",
    "To 2019",
    "Took investments and loans from Epstein and offered to guarantee his bail in 2019."
  ),
  person(
    "Elon Musk",
    "Head of Tesla and SpaceX",
    "2012 to 2014",
    "Emails discuss a possible visit to the island and ask about a party. He says he turned the invitations down."
  ),
  person(
    "Kimbal Musk",
    "Businessman",
    "From 2012",
    "Is mentioned in more than 140 emails. He left the board of the Burning Man Project after criticism."
  ),
  person(
    "Nathan Myhrvold",
    "Former Microsoft technology chief",
    "2010 to 2018",
    "Met Epstein often and contributed to his birthday book."
  ),
  person(
    "Boris Nikolic",
    "Former Gates adviser",
    "2010 to 2019",
    "Was named as a backup executor of the will. He said he had not agreed to it."
  ),
  person(
    "Ian Osborne",
    "British PR adviser",
    "2010s",
    "Advised Epstein after the conviction and invested alongside him."
  ),
  person(
    "Brock Pierce",
    "Cryptocurrency investor",
    "2011 to 2012",
    "Attended a conference on the island and exchanged emails about women and bitcoin."
  ),
  person(
    "Thomas Pritzker",
    "Hyatt Hotels chairman",
    "To 2019",
    "Stepped down in 2026, citing terrible judgment in keeping up the contact."
  ),
  person(
    "Ariane de Rothschild",
    "Head of Edmond de Rothschild",
    "2013 to 2019",
    "Had more than a dozen meetings and a 25 million dollar contract with Epstein. The bank first denied any link. It says she knew nothing of his conduct."
  ),
  person(
    "Lynn Forester de Rothschild",
    "Businesswoman",
    "1990s",
    "Is said to have introduced Epstein to others. Her spokesperson rejects his claim that he helped her with money."
  ),
  person(
    "Marc Rowan",
    "Head of Apollo",
    "2010s",
    "Wrote to Epstein about the firm's taxes. Apollo denies doing business with him."
  ),
  person(
    "Jes Staley",
    "Former head of Barclays",
    "To 2019",
    "Lost his job and was banned from UK finance for misleading regulators about the friendship."
  ),
  person(
    "Sultan Ahmed bin Sulayem",
    "Former head of DP World, UAE",
    "2009 to 2017",
    "Exchanged friendly emails with Epstein. He was replaced as chairman in 2026 after his name was uncovered."
  ),
  person(
    "Peter Thiel",
    "PayPal co-founder",
    "2014 to 2019",
    "Epstein put 40 million dollars into a firm he co-founded. His spokesman says he never went to the island."
  ),
  person(
    "Steve Tisch",
    "Film producer and New York Giants co-owner",
    "2013",
    "Exchanged emails with Epstein about women. One woman accuses him of touching her without consent. He says he regrets the association."
  ),
  person(
    "Les Wexner",
    "Founder of L Brands",
    "1980s to 2007",
    "Was Epstein's main client and gave him control of his money. FBI papers from 2019 list him as a possible co-conspirator. He was not charged, and says he was deceived and cut ties in 2007."
  ),
  person(
    "Mark Zuckerberg",
    "Meta co-founder",
    "2015",
    "Attended a dinner with Epstein and others, and exchanged messages about internet access."
  ),
  person(
    "Mortimer Zuckerman",
    "Media owner",
    "2003 to 2015",
    "Signed the birthday book and paid Epstein for estate planning."
  ),

  // Science and universities
  person(
    "Dan Ariely",
    "Behavioural economist",
    "2010s",
    "Had a long friendship with Epstein by email."
  ),
  person(
    "Peter Attia",
    "Doctor and author",
    "2010s",
    "Is named more than 1,700 times. He lost several posts after his emails came out."
  ),
  person(
    "Richard Axel",
    "Nobel Prize biologist",
    "1980s to 2019",
    "Was invited to the island several times. He stepped down from a Columbia institute."
  ),
  person(
    "Joscha Bach",
    "AI researcher",
    "2010s",
    "Had research paid for by Epstein. He said other academics had vouched for him."
  ),
  person(
    "Leon Botstein",
    "President of Bard College",
    "2011 to 2016",
    "Sought donations after the conviction. He has stepped down."
  ),
  person(
    "Edward Boyden",
    "MIT neuroscientist",
    "2015",
    "A dinner held for him was attended by Epstein."
  ),
  person(
    "John Brockman",
    "Literary agent",
    "To 2010s",
    "Ran the Edge Foundation, whose largest donor was Epstein."
  ),
  person(
    "Noam Chomsky",
    "Linguist",
    "2015 to 2019",
    "Took financial advice from Epstein and wrote a letter praising him. His wife apologised for them both in 2026."
  ),
  person(
    "Deepak Chopra",
    "Author",
    "2016 to 2019",
    "Met Epstein at least a dozen times. The University of California, San Diego ended its link with him."
  ),
  person(
    "George Church",
    "Harvard geneticist",
    "2014",
    "Met Epstein several times and apologised in 2019."
  ),
  person(
    "David Gelernter",
    "Yale computer scientist",
    "2009 to 2015",
    "Wrote to Epstein for years. Yale took him off teaching during a review."
  ),
  person(
    "Ben Goertzel",
    "AI researcher",
    "2011 to 2018",
    "Received more than 100,000 dollars in grants."
  ),
  person(
    "Stephen Hawking",
    "Physicist, died 2018",
    "2006",
    "Is reported to have been a guest at a science meeting near the island. He is mentioned in the court papers opened in 2024."
  ),
  person(
    "Jack Horner",
    "Palaeontologist",
    "2012",
    "Visited the New Mexico ranch. His post at Chapman University ended in 2026."
  ),
  person(
    "Joi Ito",
    "Former head of the MIT Media Lab",
    "2013 to 2019",
    "Accepted 1.7 million dollars and helped to hide where it came from. He resigned in 2019."
  ),
  person(
    "Dean Kamen",
    "Inventor of the Segway",
    "2013",
    "Visited the island. He left the boards of FIRST and Beta Technologies in 2026."
  ),
  person(
    "Stephen Kosslyn",
    "Former Harvard dean",
    "1998 to 2010",
    "Took donations, visited Epstein in jail and helped with his public image."
  ),
  person(
    "Lawrence Krauss",
    "Physicist",
    "2017 to 2018",
    "Asked Epstein for advice on accusations against himself. He says he never hid the friendship."
  ),
  person(
    "Robert Lawrence Kuhn",
    "Writer and broadcaster",
    "No date given",
    "Had part of his television series paid for by Epstein."
  ),
  person(
    "Marvin Minsky",
    "AI pioneer, died 2016",
    "2002 to 2011",
    "Held two meetings on the island. Giuffre said she was told to have sex with him. His widow denied it."
  ),
  person(
    "Elisa New",
    "Former Harvard professor",
    "2015 to 2016",
    "Her charity received money through Epstein. She apologised in 2025."
  ),
  person(
    "Martin Nowak",
    "Harvard mathematician",
    "2003 to 2018",
    "Led a programme paid for by Epstein. Harvard closed it and placed him under sanctions."
  ),
  person(
    "Steven Pinker",
    "Harvard psychologist",
    "2002 to 2012",
    "Flew on the plane once and met Epstein a few times. He took no money and has not been accused of anything."
  ),
  person(
    "V. S. Ramachandran",
    "Neuroscientist",
    "2017",
    "Received 25,000 dollars for his laboratory."
  ),
  person(
    "Lisa Randall",
    "Harvard physicist",
    "2004 to 2014",
    "Exchanged hundreds of messages and visited the island."
  ),
  person(
    "Roger Schank",
    "Computer scientist, died 2023",
    "2010s",
    "Defended Epstein in public."
  ),
  person(
    "Corina Tarnita",
    "Mathematical biologist",
    "2008 to 2012",
    "Kept in contact after meeting him as a student, and helped send scholarship money."
  ),
  person(
    "Robert Trivers",
    "Evolutionary biologist",
    "2013 to 2018",
    "Took about 40,000 dollars and defended Epstein to reporters."
  ),
  person(
    "Nathan Wolfe",
    "Virologist",
    "2008 to 2013",
    "Is named almost 600 times and wrote in support of Epstein after the conviction."
  ),

  // Film, media, law and others
  person(
    "Woody Allen",
    "Film director",
    "From 2010",
    "Was a regular dinner guest and wrote a birthday letter."
  ),
  person(
    "Soon-Yi Previn",
    "Wife of Woody Allen",
    "2010s",
    "Exchanged emails with Epstein, who helped their daughter with a college place."
  ),
  person(
    "David Blaine",
    "Magician",
    "2012 to 2016",
    "Dined with Epstein regularly."
  ),
  person(
    "Naomi Campbell",
    "Model",
    "2000s to 2010s",
    "Exchanged invitations with Epstein. She has said she knew nothing of the crimes."
  ),
  person(
    "David Copperfield",
    "Magician",
    "2004 to 2007",
    "Performed at a dinner at Epstein's home, by one witness's account. He denies that they were friends."
  ),
  person(
    "Alan Dershowitz",
    "Lawyer",
    "2000s",
    "Helped negotiate the 2007 deal. Giuffre accused him, and he always denied it. She dropped the claim in 2022 and said she may have been mistaken."
  ),
  person(
    "Maria Drokova",
    "Investor and PR adviser",
    "2017 to 2018",
    "Was paid to improve Epstein's image in the press."
  ),
  person(
    "Edward Jay Epstein",
    "Journalist, died 2024 (no relation)",
    "1987 to 2013",
    "Wrote about Epstein's business methods early on."
  ),
  person(
    "Barry Josephson",
    "Film producer",
    "2011 to 2012",
    "Borrowed more than 330,000 dollars and exchanged introductions."
  ),
  person(
    "Annabelle Neilson",
    "British model, died 2018",
    "2010 to 2012",
    "Offered by email to bring women to meet him."
  ),
  person(
    "Jean Pigozzi",
    "Art collector",
    "2013",
    "Exchanged many emails. He says he regrets meeting Epstein."
  ),
  person(
    "Christopher Poole",
    "Founder of 4chan",
    "October 2011",
    "Met Epstein. He denies that Epstein had any part in the site's political board."
  ),
  person(
    "Joshua Cooper Ramo",
    "Adviser at Kissinger Associates",
    "2013 to 2017",
    "Had more than a dozen meetings with Epstein."
  ),
  person(
    "Brett Ratner",
    "Film director",
    "No date given",
    "Appears in photographs with Epstein and Brunel."
  ),
  person(
    "David A. Ross",
    "Art curator",
    "1990s to 2015",
    "Supported Epstein after his release. He left his teaching post in 2026."
  ),
  person(
    "Nouriel Roubini",
    "Economist",
    "2018",
    "Was introduced by email and met Epstein once that year."
  ),
  person(
    "David Schoen",
    "Lawyer",
    "2011 to 2019",
    "Wrote to Epstein until shortly before his death. He later defended Donald Trump at his impeachment trial."
  ),
  person(
    "Al Seckel",
    "Writer, died 2015",
    "2010",
    "Was paid to push down bad news about Epstein in search results."
  ),
  person(
    "Andres Serrano",
    "Photographer",
    "2016 to 2019",
    "Took Epstein's portrait shortly before his death."
  ),
  person(
    "Peggy Siegal",
    "Film publicist",
    "2009",
    "Exchanged emails with Epstein and helped him back into society."
  ),
  person(
    "Kevin Spacey",
    "Actor",
    "2002",
    "Flew on the plane for a charity trip with Bill Clinton. He says he never spent time with Epstein and has not been accused in this case."
  ),
  person(
    "Brian Vickers",
    "Racing driver",
    "2012 to 2013",
    "Epstein worked on finding sponsors for him."
  ),
  person(
    "Casey Wasserman",
    "Sports and talent agent",
    "2002 to 2003",
    "Exchanged emails with Maxwell and flew on the plane. He said he regrets it, and put his agency up for sale."
  ),
  person(
    "Michael Wolff",
    "Journalist",
    "2015 to 2019",
    "Advised Epstein on the press while using him as a source. He called the emails embarrassing."
  ),

  // Names that should not be read as links
  person(
    "People named by mistake",
    "Four men, names not repeated here",
    "February 2026",
    "A congressman read out six names in the House. Four were strangers used in an old police photo line-up with no link to Epstein. He admitted the mistake.",
    "explained",
    "Epstein_Files_Transparency_Act"
  ),
  person(
    "People only shown or mentioned",
    "Michael Jackson, Mick Jagger, Diana Ross and others",
    "December 2025",
    "Many stars appear in old photos or are mentioned once. They have not been accused of anything.",
    "explained",
    "Epstein_Files_Transparency_Act"
  ),
  person(
    "The official list of about 340 names",
    "Sent to Congress",
    "14 February 2026",
    "It mixes close associates with people mentioned once in a news article. It even includes the singer Janis Joplin, who died in 1970. That is why it is not copied here.",
    "explained",
    "Epstein_Files_Transparency_Act"
  )
];
