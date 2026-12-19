// Shared taxonomy for the directory and collection pages.
window.LibraryBrowse={
fold: {'fine arts':'Fine Arts','world history':'World History','ancient civilizations':'Ancient Civilizations','government & law':'Government & Law','government and law':'Government & Law','astronomy':'Astronomy & Mathematics','astronomy and mathematics':'Astronomy & Mathematics','botany':'Botany & Gardening','gardening':'Botany & Gardening','horticulture':'Botany & Gardening','botanical medicine':'Medicine','earth science':'Natural History','zoology':'Natural History','schools':'Education','physics and chemistry':'Science','religion':'Christianity & Religion','christianity':'Christianity & Religion','strategy':'Strategy & War','printing':'Arts and crafts','treaties':'Government & Law'},
eras: [['ancient','Ancient world',-Infinity,'Before 500'],['medieval','Medieval',500,'500–1499'],['early-modern','Early modern',1500,'1500–1699'],['enlightenment','Enlightenment',1700,'1700–1799'],['industrial','Industrial age',1800,'1800–1899'],['early-20th','Early 20th century',1900,'1900–1919'],['modern','1920 and later',1920,'Newer reports and studies']],
documents: [
  ['sept11','9/11','#c9a0a0','The official reports, and the independent groups that question them.'],
  ['covid','COVID and the pandemic drills','#9fc3a6','The practice runs before 2020, and the fight over what happened.'],
  ['global','Global plans and big meetings','#a5b4d8','The UN, the World Economic Forum and others, in their own words.'],
  ['found','Foundations and private power','#c2a878','Rockefeller, Carnegie, Ford, Gates, Soros: what they paid for, and who pushed back.'],
  ['spy','Spying and secret programs','#b1a3d2','What agencies did when no one was looking.'],
  ['wikileaks','WikiLeaks','#c9a56b','What the site published, what it showed, and what people dispute.'],
  ['war','War and foreign policy','#cb9269','How the decisions were really made.'],
  ['russia','The Russian Revolution','#c98a6b','From every side: the Tsar’s family, the Bolsheviks, the generals, the spies and the prisoners.'],
  ['zion','Zionism and Palestine','#8fc1bd','The arguments from 1885 to 1930, from Jews, Arabs, Britain and Congress.'],
  ['faiths','Christians and Jews: the old debate','#c4b08a','Both sides, from the 100s to the 1600s.'],
  ['jewish-writings','Writings about Jews, 1543 to 1945','#a98f8f','In the order they came out: what each one says, and what happened after.'],
  ['epstein','The Epstein case','#b59ac0','The deal, the jail, the files, and what each side says about them.'],
  ['hunter','Hunter Biden','#89b0a8','The reports, the court cases and the testimony, from both parties.'],
  ['wh','Presidents and Congress','#8fb4e0','Scandals and investigations, with how each one ended.'],
  ['body','Experiments on people','#d69596','And the rules that came out of them.'],
  ['med','Medicine and drugs','#98bdd0','What was found, and what was left out.'],
  ['corp','Companies and what they knew','#e4bf77','Their own papers, mostly released by courts.'],
  ['money','Money and banks','#a2c4a4','Warnings, crashes and hidden accounts.'],
  ['safe','Disasters and safety','#c98080','Most had warnings.'],
  ['rights','Rights, police and justice','#d0b376','Official findings on people who were failed.'],
  ['atro','Atrocities on the record','#a9a4a0','Evidence gathered so no one could deny it.'],
  ['mind','Famous studies, tested again','#9cc7bd','Some held up. Some did not.'],
  ['ufo','UFO files','#8fd0c8','What the government has released.']
],
studies: [
  ['health','Health and medicine','#98bdd0'],
  ['work','Work and safety','#cb9269'],
  ['rights','Race and civil rights','#d69596'],
  ['money','Money and power','#e4bf77'],
  ['government','Government on the record','#b1a3d2'],
  ['land','Land, food and roads','#a2c4a4'],
  ['cities','Cities and poverty','#d0b376'],
  ['schools','Schools','#8fb4e0'],
  ['engineering','Energy and engineering','#a2c4a4'],
  ['harm','Studies that did harm','#c98080']
],
treaties: [
  ['ukraine-nato','Ukraine, Russia and NATO','#8fb4e0'],
  ['founding','Founding era','#d0b376'],
  ['expansion','Expansion','#cb9269'],
  ['world-power','Becoming a world power','#b1a3d2'],
  ['world-war-and-cold-war','World War II and the Cold War','#98bdd0'],
  ['modern','Modern era','#a2c4a4'],
  ['beyond-us','Beyond the United States','#d69596'],
  ['legal-reference','Legal Reference','#e4bf77']
],
 pickedId(page,row){return 'picked-'+row.title.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');}
};
