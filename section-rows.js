// Hand-picked rows for the Documents, Censored, Treaties and Studies pages. Home has its own in home-collections.js.
// Each row: title, tagline, and [entry id, why it is on this list]. `big` rows show the reasons on the shelf; the
// others show them when an entry is opened. An id that is not on the page is skipped, so nothing breaks if one changes.
window.ForgottenRows = {
documents: [
 {title: 'The Epstein case: start here', big: true, tagline: 'Seven papers, in the order things happened.', picks: [
  ['epstein-opr-2020', 'The 2007 deal that kept him out of federal court.'],
  ['epstein-custody-2023', 'What went wrong at the jail the night he died.'],
  ['epstein-memo-2025', 'Two pages that said there was no client list.'],
  ['epstein-act-2025', 'Congress answers by ordering the files released.'],
  ['epstein-section3-2026', 'What the Justice Department says it released and held back.'],
  ['epstein-house-majority-2026', 'What House Republicans say went wrong.'],
  ['epstein-house-minority-2026', 'What House Democrats say is still hidden.']]},
 {title: 'Hunter Biden: start here', big: true, tagline: 'The main records, in the order things happened.', picks: [
  ['hunter-senate-2020', 'Two Senate reports, out the same day. They do not agree.'],
  ['hunter-irs', 'Two IRS agents say their tax case was slowed down.'],
  ['hunter-testimony', 'His own answers, under oath.'],
  ['hunter-impeachment', 'House Republicans make their case, and Democrats answer.'],
  ['hunter-cases', 'The charges, the verdict, the plea and the pardon.'],
  ['hunter-weiss', 'The special counsel explains what he did and why.']]},
 {title: 'WikiLeaks: start here', big: true, tagline: 'The releases people still talk about.', picks: [
  ['wl-collateral-murder', 'The video that made WikiLeaks famous.'],
  ['wl-iraq-logs', 'A death count officials had said did not exist.'],
  ['wl-cablegate', 'What American diplomats really thought.'],
  ['doc-14', 'A file on nearly every man held at Guantánamo.'],
  ['wl-nsa-leaders', 'Friends, with their phones tapped.'],
  ['wl-dnc-emails', 'The emails that cost a party chairwoman her job.'],
  ['wl-vault7', 'How the CIA gets into phones and TVs.'],
  ['wl-assange-case', 'What it cost the man who ran it.']]},
 {title: 'Follow the Rockefellers', big: true, tagline: 'Ninety years of one family’s money and ideas, in order.', picks: [
  ['fd-reminiscences', 'He tells his own story.'],
  ['fd-ludlow', 'The first warning about his foundation, in 1916.'],
  ['fd-eugenics', 'The grants the foundation would rather forget.'],
  ['fd-cfr', 'Private experts plan the peace, on Rockefeller money.'],
  ['fd-reece', 'Congress looks into it, and the committee tears itself apart.'],
  ['fd-population', 'A Rockefeller says the country has enough people.'],
  ['fd-cia', 'Another Rockefeller looks into the CIA.'],
  ['covid-lockstep', 'Four futures. One had a pandemic.'],
  ['fd-testing', 'Then a real one came.']]},
 {title: 'The Russian Revolution: start here', big: true, tagline: 'What happened, told by people who do not agree.', picks: [
  ['ru-gilliard', 'The last years of the Tsar’s family, from the man who taught the children.'],
  ['ru-kerensky', 'The government in the middle, and how it lost control.'],
  ['ru-ten-days', 'The takeover, from a reporter who was cheering.'],
  ['ru-trotsky', 'The takeover, from the man who ran it.'],
  ['ru-sisson', 'What Washington told Americans. It was based on fakes.'],
  ['ru-archangel', 'American soldiers fight the Red Army.'],
  ['ru-russell', 'A supporter goes to look for himself.'],
  ['ru-goldman', 'Another one, who stayed two years.'],
  ['ru-terrorism', 'Trotsky says terror is right.'],
  ['ru-terror', 'What that terror looked like.']]},
 {title: 'The story changed', big: true, tagline: 'What people were told first, and what the records showed later.', picks: [
  ['doc-65', 'Moscow blamed Germany for nearly 50 years. In 1990 it admitted its own police did it.'],
  ['doc-12', 'The second attack that helped start the Vietnam War did not happen, by the NSA’s own history.'],
  ['sept11-air', 'New Yorkers were told the air was safe. The EPA’s watchdog said it could not back that up.'],
  ['doc-97', 'Fans were blamed for the crush. Then came proof that police statements had been changed.'],
  ['doc-121', 'Postal workers were called thieves. The software was wrong.'],
  ['doc-1', 'The government’s own history of Vietnam did not match its speeches.'],
  ['doc-31', 'What cigarette makers said in public, next to what they wrote to each other.'],
  ['doc-148', 'On paper, veterans were being seen. A second, secret list said otherwise.'],
  ['doc-108', 'Patients were told the blood was safe. The inquiry found a cover-up.'],
  ['doc-140', 'The weapons that were the reason for a war were not there.']]},
 {title: 'Two sides of the same fight', big: true, tagline: 'Read one, then read the other. You decide.', picks: [
  ['sept11-nist7', 'Building 7, side one: NIST says fire brought it down.'],
  ['sept11-uaf7', 'Building 7, side two: a university study says fire did not.'],
  ['sept11-commission', 'The 9/11 Commission’s account of the attacks.'],
  ['sept11-families', 'The families who forced that commission to exist, and what they say it left out.'],
  ['covid-gbd', 'Lockdowns, side one: protect the old and sick, and let everyone else live.'],
  ['covid-jsm', 'Lockdowns, side two: letting it spread would cost lives.'],
  ['covid-house', 'Where COVID came from, side one: Congress says likely a lab.'],
  ['covid-who', 'Where COVID came from, side two: WHO experts lean toward animals, and say China held back records.'],
  ['global-reset', 'The World Economic Forum makes its case.'],
  ['global-tni', 'A critic says the Forum is replacing elected governments.']]},
 {title: 'Short enough for one sitting', tagline: 'The full text is right here, shortest first.', picks: [
  ['doc-4', 'About 12 minutes. Read the plan in the Joint Chiefs’ own words.'],
  ['covid-intel', 'About 20 minutes. See how the spy agencies split.'],
  ['global-2030', 'About an hour. All 17 goals, straight from the UN.'],
  ['covid-crimson', 'A little over an hour. The drill that found the country was not ready.'],
  ['doc-67', 'About two hours. What the CIA did in Chile.'],
  ['sept11-nist7', 'About two and a half hours. The official case on Building 7.'],
  ['global-nssm', 'About three hours. The once-secret population study.']]},
 {title: 'Somebody had warned them', big: true, tagline: 'The warning came first. Then it happened.', picks: [
  ['doc-125', 'Engineers said it was too cold to launch.'],
  ['sept11-pdb', 'On the president’s desk five weeks before the attacks.'],
  ['doc-122', 'Years of tips about Madoff, and no one followed the money.'],
  ['doc-124', 'People knew the outside panels would burn.'],
  ['doc-114', 'Gymnasts told the FBI. The abuse went on.'],
  ['doc-61', 'What Washington and the UN knew before the killing in Rwanda.'],
  ['doc-126', 'Cost cutting and ignored warnings, then an explosion that killed 15.'],
  ['covid-gpmb', 'Three months before COVID, a panel said the world was not ready.'],
  ['doc-32', 'Exxon’s own scientists, decades early.']]},
 {title: 'Someone spoke up', tagline: 'None of this comes out unless one person decides to talk.', picks: [
  ['doc-1', 'Daniel Ellsberg copied it and gave it to the newspapers.'],
  ['doc-2', 'Peter Buxtun, a Public Health Service worker, took it to a reporter.'],
  ['doc-7', 'Edward Snowden, a contractor, gave them to reporters.'],
  ['doc-85', 'Frances Haugen left Facebook with the company’s own research.'],
  ['doc-35', 'Frances Kelsey of the FDA kept saying no to a drug company.'],
  ['doc-63', 'Reporter Gareth Jones walked through the famine and told the world.'],
  ['doc-148', 'VA doctors blew the whistle on the waiting lists.'],
  ['doc-114', 'The gymnasts who kept reporting it until someone listened.']]},
 {title: 'Practice runs', big: true, tagline: 'Pandemic and attack drills from before COVID, in date order. Planners say this is how you get ready. Critics say look how close they came.', picks: [
  ['covid-darkwinter', '2001: a smallpox attack on the U.S.'],
  ['covid-lockstep', '2010: a made-up pandemic that leads to tighter control.'],
  ['covid-spars', '2017: a made-up coronavirus and a rushed vaccine.'],
  ['covid-cladex', '2018: a lab-made virus, released on purpose.'],
  ['covid-crimson', 'January to August 2019: a flu that starts in China.'],
  ['covid-event201', 'October 2019: a coronavirus, about two months before the real one was reported.']]},
 {title: 'Follow the money', tagline: 'Where it came from, where it went, and who looked away.', picks: [
  ['doc-15', 'How the rich hide it offshore.'], ['doc-130', 'A bank tied to both crime and spies.'],
  ['doc-40', 'What the Fed said behind closed doors in 2008.'], ['doc-95', '$50 billion to rebuild Iraq, much of it wasted.'],
  ['sept11-money', 'How the 9/11 attacks were paid for.'], ['doc-123', 'Accounts that customers never asked for.'],
  ['doc-136', 'Illegal and foreign money in the 1996 election.'], ['doc-149', 'A $535 million loan guarantee that went bust.'],
  ['doc-82', 'Look up what drug companies paid your own doctor.'], ['doc-41', 'The bribery case that shook Latin America.']]},
 {title: 'When governments got pushed out', tagline: 'Coups, invasions and secret help, from the files.', picks: [
  ['doc-103', 'Iran, 1953.'], ['doc-4', 'Cuba, 1962: a plan that was proposed and not carried out.'], ['doc-104', 'Indonesia, 1965.'],
  ['doc-67', 'Chile, 1973.'], ['doc-105', 'South America’s dictators team up, 1975.'], ['doc-5', 'What the Senate found when it looked into all of it.'],
  ['doc-131', 'Panama, 1989.']]},
 {title: 'What changed because of it', big: true, tagline: 'The rule or law we have now, and the disaster that paid for it.', picks: [
  ['doc-99', 'Doctors must ask you first. That starts here.'],
  ['doc-2', 'Led to the rules on consent that U.S. studies follow today.'],
  ['doc-53', 'A buried chemical dump gave us the Superfund cleanup law.'],
  ['doc-35', 'After this, drug makers had to prove a drug works.'],
  ['doc-58', 'Five days of smog led to clean air laws.'],
  ['doc-5', 'Led to permanent committees in Congress to watch the spy agencies.'],
  ['doc-96', 'Boston’s molasses flood helped bring tougher rules for building big tanks.']]},
 {title: 'Check it for yourself', tagline: 'Famous claims, and the paper they came from.', picks: [
  ['global-nothing', 'Where “you’ll own nothing” really comes from.'], ['global-iron', 'Passed around as a real secret report. It was a hoax.'],
  ['doc-75', 'Does Mozart make babies smarter?'], ['doc-76', 'Does waiting for a marshmallow predict your life?'],
  ['doc-90', 'The Air Force looked at 12,618 UFO reports. 701 were never explained.'],
  ['global-nwo', 'The speech behind “new world order.”'], ['doc-78', 'Scientists redid 100 studies. About 36 held up.']]}
],
censored: [
 {title: 'Banned then, a classic now', big: true, tagline: 'Every one of these opens in full, right here.', picks: [
  ['twain-huckleberry-finn', 'The Concord, Massachusetts library threw it out in 1885.'],
  ['stowe-uncle-toms-cabin', 'In 1857 a Maryland man, Samuel Green, was convicted for owning a copy.'],
  ['ulysses', 'The U.S. tried to keep it out as obscene. A judge said no in 1933.'],
  ['whitman-leaves', 'Boston’s district attorney threatened the publisher in 1882, and it was pulled.'],
  ['flaubert-madame-bovary', 'The author was put on trial in 1857 and cleared.'],
  ['remarque-all-quiet-western-front', 'The Nazis burned it for telling the truth about war.'],
  ['dreiser-american-tragedy', 'A man was convicted in Massachusetts for selling it.'],
  ['lady-chatterley', 'The Post Office refused to mail it in 1959. A court overruled it.'],
  ['zamyatin-we', 'Written in Soviet Russia, and first published in English because Russia would not print it.'],
  ['darwin', 'Tennessee made teaching human evolution a crime in 1925.']]},
 {title: 'They paid for writing it', big: true, tagline: 'Jail, exile, or worse.', picks: [
  ['servetus', 'Burned at the stake in Geneva in 1553. Copies of the book were destroyed too.'],
  ['tyndale-new-testament', 'He put the New Testament into plain English and was put to death in 1536.'],
  ['galileo', 'Said the Earth moves. Spent the rest of his life under house arrest.'],
  ['bruno-infinite', 'Said there were countless worlds. Burned in Rome in 1600.'],
  ['porete-mirror-simple-souls', 'Burned in Paris in 1310 after she would not take it back.'],
  ['rights', 'Paine was convicted in England while he was away in France.'],
  ['solzhenitsyn-gulag-archipelago', 'The Soviets arrested him and threw him out of the country in 1974.'],
  ['grossman-life-fate', 'Soviet authorities seized the manuscript. He never saw it in print.'],
  ['rushdie-satanic-verses', 'Iran’s leader called for his death in 1989. He was stabbed on stage in 2022.']]},
 {title: 'If it ever happened here', tagline: 'Novels about how people lose their freedom.', picks: [
  ['orwell-nineteen-eighty-four', 'The state watches everyone and rewrites the past.'], ['bradbury-fahrenheit-451', 'The firemen burn the books.'],
  ['zamyatin-we', 'Came first, and Orwell read it. Read it here.'], ['lewis-it-cant-happen-here', 'A dictator gets elected in America.'],
  ['london-iron-heel', 'From 1908: the rich take over by force. Read it here.'], ['forster-machine-stops', 'From 1909: everyone lives alone and talks through screens. Read it here.'],
  ['atwood-handmaids-tale', 'A religious takeover, seen by one woman.'], ['kafka-the-trial', 'Arrested, and never told why.'],
  ['roth-plot-against-america', 'What if Lindbergh had beaten Roosevelt?'], ['golding-lord-of-flies', 'Boys on an island, and no rules.']]},
 {title: 'They worked on the inside', big: true, tagline: 'Agents and insiders who wrote a book, and the fight to stop them.', picks: [
  ['cia-cult-of-intelligence', 'The CIA wanted parts cut. The book shows where the cuts are.'],
  ['snepp-decent-interval', 'A CIA analyst on the fall of Saigon. His case went to the Supreme Court.'],
  ['wright-spycatcher', 'Britain went to court to stop this MI5 man’s book.'],
  ['shaffer-operation-dark-heart', 'The Pentagon bought up the first printing and destroyed it.'],
  ['permanent-record', 'Snowden’s own story. The government sued over it.'],
  ['ellsberg-secrets', 'The man who gave the Pentagon Papers to the press.'],
  ['agee-inside-company', 'A CIA officer opens his diary.'],
  ['stockwell-search-enemies', 'He ran the CIA’s Angola task force, then turned against it.'],
  ['yardley-american-black-chamber', 'America’s codebreaker tells how it was done.']]},
 {title: 'How you get talked into things', tagline: 'Ads, news and crowds. The first five are free to read here.', picks: [
  ['bernays-propaganda', 'A father of modern public relations explains how he does it.'], ['le-bon-crowd', 'Why people in a crowd do what they never would alone.'],
  ['lippmann-public-opinion', 'We act on the pictures in our heads, not the world.'], ['mackay-popular-delusions', 'Manias and bubbles, from tulips to witch hunts.'],
  ['sinclair-brass-check', 'Upton Sinclair on who owns the newspapers.'], ['herman-chomsky-manufacturing-consent', 'How news gets filtered before you see it.'],
  ['packard-hidden-persuaders', 'Inside the ad business of the 1950s.'], ['hoffer-true-believer', 'A longshoreman on why people join mass movements.'],
  ['amusing-ourselves', 'What television did to public life.'], ['attention-merchants', 'Your attention is what gets sold.']]},
 {title: 'One reporter would not quit', big: true, tagline: 'People who went and looked for themselves.', picks: [
  ['bly-ten-days-mad-house', 'She got herself locked in an asylum to see what went on.'],
  ['tarbell-standard-oil', 'One woman took on Rockefeller, using the public record.'],
  ['sinclair-jungle', 'He spent weeks among the Chicago meatpackers. Food laws followed.'],
  ['hersh-my-lai-4', 'He tracked down the story of a massacre the Army kept quiet.'],
  ['betrayal-spotlight', 'The Boston Globe team that exposed abuse in the Catholic Church.'],
  ['perversion-of-justice', 'The Miami reporter whose stories brought the Epstein case back.'],
  ['webb-dark-alliance', 'Cocaine, the Contras and the CIA. Big papers attacked it, and people still argue over it.'],
  ['american-way-death', 'What the funeral business did not want you to know.']]},
 {title: 'Who killed JFK? Argue both sides', tagline: 'Start with the doubters, then read the two that say Oswald acted alone.', picks: [
  ['rush-to-judgment', 'One of the first big attacks on the Warren Report.'], ['meagher-accessories-after-the-fact', 'She checked the Warren Report against its own evidence.'],
  ['thompson-six-seconds-in-dallas', 'Takes the shooting apart second by second.'], ['last-investigation', 'By an investigator who worked for Congress on the case.'],
  ['trail-assassins', 'By the only prosecutor who took anyone to trial for it. The jury said not guilty.'], ['jfk-unspeakable', 'Argues Kennedy was killed for turning toward peace.'],
  ['case-closed-posner', 'Says it was Oswald, alone.'], ['bugliosi-reclaiming-history', 'The Manson prosecutor’s giant case that it was Oswald, alone.']]},
 {title: 'Mind control: the paper trail', big: true, tagline: 'MKUltra and what came out about it.', picks: [
  ['marks-manchurian-candidate', 'Start here. Built on the CIA files that survived.'],
  ['kinzer-poisoner-in-chief', 'The chemist who ran the program.'],
  ['albarelli-terrible-mistake', 'An Army scientist is drugged, then falls from a hotel window.'],
  ['thomas-journey-into-madness', 'The experiments on patients in Montreal.'],
  ['lifton-thought-reform', 'A doctor interviews people who went through it in China.'],
  ['condon-manchurian-candidate', 'The novel that put the idea in everyone’s head.']]},
 {title: 'Not in most Bibles', tagline: 'Early Jewish and Christian writings that most churches left out.', picks: [
  ['book-of-enoch', 'Fallen angels and judgment. Quoted in the book of Jude, and part of the Ethiopian Bible. Read it here.'], ['gospel-of-thomas', 'Sayings of Jesus, with no story around them.'],
  ['gospel-of-mary', 'Mary tells the disciples what she saw, and not all of them believe her.'], ['gospel-of-judas', 'Judas, told very differently.'],
  ['gospel-of-philip', 'Thoughts on ritual and the spirit.'], ['apocryphon-of-john', 'A very different account of creation.']]},
 {title: 'Life under communism', tagline: 'By people who lived it, and by those who dug up the records.', picks: [
  ['solzhenitsyn-ivan-denisovich', 'One day in a labor camp. Short, and the place to start.'], ['solzhenitsyn-gulag-archipelago', 'The whole camp system, from a man who was in it.'],
  ['chang-wild-swans', 'Three generations of women in one Chinese family.'], ['yang-tombstone', 'A Chinese reporter counts the dead of the great famine. His father was one.'],
  ['kang-aquariums', 'Ten years in a North Korean camp, starting as a boy.'], ['milosz-captive-mind', 'Why smart people went along with it.'],
  ['koestler-darkness-noon', 'An old revolutionary is made to confess.'], ['grossman-life-fate', 'Stalingrad, from a reporter who was there.'], ['goldman-russia', 'She went to help the revolution and left heartbroken. Read it here.']]},
 {title: 'Follow the money', tagline: 'Banks, booms and who got burned.', picks: [
  ['tarbell-standard-oil', 'How Rockefeller did it. Read it here.'], ['sinclair-moneychangers', 'A Wall Street panic, as a novel. Read it here.'], ['butler-war-is-racket', 'A two-time Medal of Honor Marine on who profits from war.'],
  ['creature-from-jekyll-island', 'The case against the Federal Reserve.'], ['lords-finance', 'Four central bankers and the road to the Depression.'], ['great-crash-1929', 'What 1929 looked like up close.'],
  ['enron', 'How the company fooled Wall Street, until it didn’t.'], ['big-short', 'The few who saw 2008 coming.'], ['panama-papers', 'The reporters who got the leak.']]},
 {title: 'UFOs: start here', tagline: 'The first three were written by people with a close-up view.', picks: [
  ['ruppelt', 'He ran the Air Force’s investigation. Read it here.'], ['hynek-ufo-experience', 'The Air Force’s own astronomer, who changed his mind.'], ['imminent-elizondo', 'A former Pentagon official tells his side.'],
  ['keyhoe', 'The 1950 book that started the cover-up argument. Read it here.'], ['leslie-kean-ufos', 'Pilots and officials go on the record.'], ['passport-magonia', 'Are today’s sightings the old fairy stories again?'],
  ['fort', 'Strange reports collected in 1919, long before flying saucers. Read it here.'], ['mothman-prophecies', 'West Virginia, 1966.']]}
],
treaties: [
 {title: 'How the wars ended', big: true, tagline: 'The paper that stopped the shooting.', picks: [
  ['peace-of-westphalia-munster-1648', 'The Thirty Years’ War.'], ['treaty-of-paris-1783', 'The American Revolution. The full text is here.'], ['treaty-of-ghent-1814', 'The War of 1812. The borders mostly went back to where they were.'],
  ['congress-of-vienna-final-act-1815', 'Napoleon’s wars. Europe’s map gets redrawn.'], ['guadalupe-hidalgo-1848', 'The Mexican–American War. Mexico gives up California and much of the Southwest.'], ['paris-1898', 'The Spanish–American War. The U.S. comes away with Puerto Rico, Guam and the Philippines.'],
  ['portsmouth-1905', 'Russia and Japan, with the U.S. in the middle.'], ['versailles-1919', 'World War I. The U.S. Senate never approved it.'], ['san-francisco-1951', 'World War II with Japan.']]},
 {title: 'Promises made to Native nations', big: true, tagline: 'What was signed, and what happened next.', picks: [
  ['greenville-treaty-1795', 'Native nations give up much of Ohio.'], ['new-echota-1835', 'Signed by a small group against the will of the Cherokee government. It led to the Trail of Tears.'],
  ['fort-laramie-1851', 'The U.S. recognizes tribal lands on the Plains.'], ['fort-laramie-1868', 'Promised the Black Hills to the Sioux. The U.S. took them anyway, and in 1980 the Supreme Court said it owed for them.']]},
 {title: 'Stepping back from nuclear war', tagline: 'In date order, from the first test limits to the last treaty.', picks: [
  ['limited-test-ban-1963', 'No more tests in the air, in space or underwater.'], ['outer-space-1967', 'No nuclear weapons in orbit.'], ['npt-1968', 'The deal to keep the bomb from spreading.'],
  ['salt-interim-1972', 'The first limits on the missiles themselves.'], ['abm-1972', 'Limits on shooting missiles down.'], ['inf-1987', 'Got rid of a whole class of missiles. The U.S. left it in 2019.'],
  ['start-i-1991', 'Big cuts, with inspectors.'], ['budapest-memorandum-1994', 'Ukraine gives up the Soviet weapons on its soil.'], ['new-start-2010', 'The last one. It ran out in February 2026.']]},
 {title: 'Promises that broke', big: true, tagline: 'Signed in good faith, or so they said.', picks: [
  ['kellogg-briand-1928', 'Nations agreed to give up war. World War II started 11 years later.'], ['versailles-1919', 'Meant to end a war for good. It lasted 20 years.'],
  ['washington-naval-1922', 'Limits on battleships that did not outlast the 1930s.'], ['fort-laramie-1868', 'The Black Hills were promised, then taken.'],
  ['budapest-memorandum-1994', 'Russia, the U.S. and Britain promised to respect Ukraine’s borders.'], ['minsk-agreement-2015', 'A ceasefire plan for eastern Ukraine that never fully took hold. Each side blames the other.'], ['inf-1987', 'Held for 30 years, then came apart.']]},
 {title: 'Still at work today', tagline: 'Old paper that still matters.', picks: [
  ['un-charter-1945', 'The rules the United Nations runs on.'], ['north-atlantic-1949', 'NATO: an attack on one is treated as an attack on all.'], ['antarctic-1959', 'Why no country owns Antarctica.'],
  ['outer-space-1967', 'Why no country can claim the Moon.'], ['npt-1968', 'Who may and may not have the bomb.'], ['rush-bagot-1817', 'Why there are no battle fleets on the Great Lakes.'],
  ['treaty-of-1818', 'Why the Canadian border runs so straight.'], ['panama-neutrality-1977', 'Why the Panama Canal is open to every country.'], ['chemical-weapons-convention-1993', 'The ban on chemical weapons.']]},
 {title: 'Where American law came from', big: true, tagline: 'All in full here. Big books, but you can jump to any page.', picks: [
  ['blackstone-commentaries-laws-of-england', 'The English law the founders grew up on. Start here.'], ['jacob-new-law-dictionary', 'The law dictionary many colonists used.'],
  ['story-commentaries-on-the-constitution', 'A Supreme Court justice walks through the Constitution line by line.'], ['kent-commentaries-on-american-law', 'How the new country made the old law its own.'],
  ['bouvier-law-dictionary', 'A dictionary built for American law.'], ['blacks-law-1891', 'The first edition of the one lawyers still use.']]}
],
studies: [
 {title: 'If you work for a living', big: true, tagline: 'Why your job has the rules it has.', picks: [
  ['eastman-work-accidents', 'She counted the men killed on the job in Pittsburgh. Workers’ comp followed.'], ['factory-commission', 'After the Triangle fire. This is where a lot of fire safety law starts.'],
  ['hamilton-lead', 'She went into the plants and found the poison.'], ['taylor-scientific-management', 'The man with the stopwatch. Quotas start here.'],
  ['industrial-relations', 'What workers and owners told the government in 1916.'], ['challenger-report', 'Engineers said no. Managers said go.'], ['interregional-highways', 'The plan for the Interstates you drive on.']]},
 {title: 'One person would not let it go', big: true, tagline: 'They saw something wrong and went and proved it.', picks: [
  ['snow-cholera', 'A doctor traces the deaths to the water.'], ['goldberger-pellagra', 'Everyone said it was a germ. He said it was the food, and he was right.'],
  ['dix-memorial', 'She found the mentally ill locked in jails, and told the legislature.'], ['wells-red-record', 'She counted lynchings using white newspapers’ own reports.'],
  ['nightingale-mortality', 'More soldiers were dying of disease than of wounds. She had the numbers.'], ['riis-other-half', 'He took a camera into the tenements.'],
  ['bennett-soil-erosion', 'He warned that the soil was washing and blowing away.'], ['standard-oil', 'One reporter against the biggest company in America.']]},
 {title: 'They were told, and did not listen', tagline: 'Good advice that sat on a shelf.', picks: [
  ['powell-arid-region', 'In 1878 he said there was not enough water in the West. Congress mostly ignored him.'], ['bennett-soil-erosion', 'Written in 1928, a few years before the Dust Bowl.'],
  ['kerner-report', 'The spending it called for mostly never came.'], ['goldberger-pellagra', 'He was right in 1914. It took until the 1930s to prove the vitamin.'], ['thirty-years-lynching', 'The main evidence for a federal law that took until 2022.']]},
 {title: 'The government looks at itself', big: true, tagline: 'Its own words about its own mistakes.', picks: [
  ['assassination-plots', 'The Senate on CIA plots to kill foreign leaders.'], ['human-radiation', 'Cold War tests on people who were never told.'], ['belmont-report', 'The rules written after Tuskegee.'],
  ['meriam-report', 'How badly Washington ran Indian schools and reservations.'], ['challenger-report', 'Why seven people were allowed to launch.'], ['nine-eleven-commission', 'The official account of the attacks. The Documents page has the families’ questions and the other side.'], ['smyth-report', 'How the bomb was built, as much as they would say.']]},
 {title: 'What’s in your food, and the ground it grows in', tagline: 'Farms, soil, water and what went in the can.', picks: [
  ['wiley-poison-squad', 'Young men ate preservatives on purpose to see what happened.'], ['ketchup-spoilage', 'How ketchup got clean.'], ['goldberger-pellagra', 'A disease caused by a poor diet.'],
  ['country-life', 'What farm families said they needed.'], ['bennett-soil-erosion', 'Losing the topsoil.'], ['powell-arid-region', 'Who gets the water in the West.'], ['marsh-man-nature', 'From 1864: cut down the trees and the land pays for it.']]},
 {title: 'Women who did the counting', tagline: 'They got the facts when few others would.', picks: [
  ['nightingale-mortality', 'Florence Nightingale, with charts.'], ['dix-memorial', 'Dorothea Dix, jail by jail.'], ['hull-house-maps', 'Jane Addams’s neighbors, block by block.'],
  ['wells-red-record', 'Ida B. Wells, case by case.'], ['standard-oil', 'Ida Tarbell, deal by deal.'], ['hamilton-lead', 'Alice Hamilton, plant by plant.'],
  ['eastman-work-accidents', 'Crystal Eastman, death by death.'], ['goldmark-nursing', 'Josephine Goldmark, on how nurses are trained.']]},
 {title: 'People still fight over these', big: true, tagline: 'Each one says what is disputed.', picks: [
  ['moynihan-report', 'Was it a warning, or blaming the victim?'], ['coleman-report', 'Does school money matter as much as home?'], ['nation-at-risk', 'Were the schools really failing?'],
  ['nine-eleven-commission', 'What did it leave out?'], ['flexner-report', 'Better doctors, but most Black medical schools closed.'], ['taylor-scientific-management', 'Smarter work, or squeezing people?']]}
]
};

// Draws a page's own shelves and the hand-picked rows in turns, in a fresh order each visit (see shelf-order.js).
// `shelves` and `more` are lists of functions that each draw one row; `more` takes its turns with the hand-picked rows.
window.mixForgottenRows = (page, shelves, draw, more = []) => {
  const picked = (window.ForgottenRows[page] || []).map(r => () => draw(r)).concat(more);
  window.shelfOrder.takeTurns(picked, shelves).forEach(row => row());
};
