// Where each book's text files live.
// The library's book texts are kept in separate "shelf" repos so the main site stays under GitHub Pages' 1 GB limit.
// To move every shelf somewhere else later (for example Cloudflare R2), change only the addresses in `shelves`.
export const shelves = {
  1: 'https://thefanguys.github.io/Forgotten-Library-Books-1/books/',
  2: 'https://thefanguys.github.io/Forgotten-Library-Books-2/books/',
  3: 'https://thefanguys.github.io/Forgotten-Library-Books-3/books/'
};

// Books on shelf 1 (every book added up to Dec 15, 2026) need no entry here.
// When a new book's files are put on shelf 2 or 3, add its id to that list.
const onShelf = {
  2: [ // hand-picked books, Dec 24, 2026
    '60979','7213','17976','34258','53143','4509','39272','820','30155','25420','6317','2055','12797','781','31318','11030','45109','37134','25141','2848','130','64317','2600',
    // // Newer how-to manuals, Dec 16, 2026
    'army-plumbing-2001','army-well-drilling-1994','army-rigging-2001','army-electrical-1997','navy-tools-1992',
    // Russian Revolution, Dec 16, 2026
    '6413','36303','38982','35232','1324','1326','68451','10713','16613','17350','51594','77104','68923','57804','79088','69486','60173','66371','70213','43680','8465','59564','60546','60432','66358','65976','22523','46191',
    // Foundations shelf, Dec 16, 2026
    'reece-report-1954','rockefeller-commission-cia-1975','population-american-future-1972','17090',
    // Hunter Biden records, Dec 16, 2026
    'weiss-report-2025','hunter-biden-tax-indictment-2023','hunter-biden-deposition-2024','senate-burisma-report-2020',
    // government guides, batch 2, Dec 16, 2026
    'army-carpentry-1995','usda-wood-frame-house-1955',
    // government guides, batch 1, Dec 16, 2026
    'usda-home-canning-2015','navy-electrician-basic-1998','army-concrete-masonry-1998','army-welding-theory-1988','usda-home-repairs-outside-1986','usda-home-repairs-inside-1979','usda-plumbing-repairs-1972','epa-mold-moisture-home-2012','ftc-identity-theft-2020',
    // Chris's reading list, Dec 16, 2026
    'zionism-future-palestine-1919','63538','67667','faith-strengthened-1851','35711',
    // intake batch 1, Dec 15, 2026
    '58367','28255','61150','49704','26440','44567','70409','55684','37748','73949','41510','8000','62299','59176','8581','74393','16106','33088','43855','25087','74102','47148','64059','44144','68778','11090','21622','54561','43667','62231','20161','20513','61947','29641','55054','4335','59763','54149','31494','73757','66302','37194','56331','34897','51639','58450','19424','51875','23668','58736','31966','63126','43477','64187','60518','30756','15678','59168','41781','58218','13618','14248','46326','19494','40394','29334','36552','60213','44192','33589','14189','63739','64272','19487','22880','19420','76669','24428','30290','38321','79502','68614','53578','19715','70352','67752','19511','67632','78013','71266','34501','13249','42628','45796','48694','55478','1378','34093','35351','59291','59850','64079','68044','37122','26072','78974','49270','32558','3337','46680','37373','59076','46542','39581','40018','69162','63104','61935','683','57845','36948','37278','17575','48816','23343','45016','49744','46169','53691','69504','34063','54922','34110','39965','74303','76776','40302','34670','74445','48437','18525','3810','77986','63805','17155','48740','34885','38024','67533','19006','47232','43581','67874','39803','51779','48186','47367','29058','28011','46238','17243','26132','47263','6117','49302','76015','15517','76930','4066','26552','48063','45917','33679','69705','33464','31251','53136','44843','42718','37596','62921','24671','32205','24944','19905','56526','56162','39011','33593','47727','36279','62998','48678','28500','6429','71395','52314','19077','69859','69858','49449','51393','43042','52992','33213','54685','28681','16650','74966','73816','55785','77741','7428','55734','31982','62530','69346','10582','52551','78121','49949','69812','24542','30897','47694','36007','15363','58621','77552','59166','75560','31534','70067','45863','52867','8501','45255','61396','60192','13177','51197','49521','6677','33253','28419','15360','76921','34446','39610','40888','43895','76876','67284','74524','53965','27065','67816','59957','37901','35521','40872','56640','42559','11587','59502','20778','71015','10991','9478','27274','35450','59485','59630','42124','33178','73975','74391','61276','40055','43790','39483','53678','43093','46642','74875','29057','72531','57116','38184','62972','78261','62782','75389','57352','52098','72670','32300','48753','72438','62852','69881','75401','66850','50404','16599','69560','42723','74068','20590','25294','41643','10028','23666','51216','30676','435','25660','78973','39780','78854','55846','39749','75880','53391','27235','48392','45772','33120','32368','19975','74716','44215','45493','65987','69127','63128','66998','54135','33287','48281','39805','65554','75361','66632','466','59372','61410','77619','40309','57124','20776','50373','60765','62600','36659','59952','52324','55644','57900','57637','41538','54454','61123','48575','69590','26052','72096','47258','51903','72062','75326','11018','41160','75213','50588','64068','70674','43965','58391','71082','76507','11017','45124','55596','53672','47970','51599','43819','56113','46094','28607','33146','54347','56271','26595','22089','26427','40288','39571','32248','39078','57605','73548','46273','20318','46076','65146','50972','20139','44767','58871','2421','3494','45259','16467','40289','4314','63274','63497','47387','63246','54216','68772','79350','28177','67453','72658','27128','68165','37326','77326','39514','7129','66506','56893','23777','30541','60101','78813','46727','39608','13656','62259','15835','35855','39718','36587','45362','77457','27755','35681','743','12649','8554','51086','439','32176','69955','30718','30556','39212','60318','53172','61092','51284','35375','52923','54329','71191','68391','68662','36470','76356','79455','69102','59080',
    '65261','30755','64013','48584','54923','40301','71874','73302','73875','23770','23991','531','62300','74253',
    // studies in full, Dec 15, 2026
    'flexner-report','29414','72894','nightingale-mortality','65090','dix-memorial','hookworm-porto-rico','goldberger-pellagra','wiley-poison-squad','goldmark-nursing','hamilton-lead','johnstown-infants','smoking-health-1964','belmont-report','human-radiation','eastman-work-accidents','factory-commission','industrial-relations','45502','hull-house-maps','weld-slavery','14977','philadelphia-negro','meriam-report','moynihan-report','kerner-report','pujo-money-trust','pecora-report','assassination-plots','smyth-report','challenger-report','nine-eleven-commission','69995','country-life','bennett-soil-erosion','interregional-highways','coleman-report','nation-at-risk','army-mental-tests','dillingham-commission',
    // law books in full, Dec 15, 2026
    '30802','blackstone-1768-2','blackstone-1768-3','blackstone-1769-4','kent-1832-1','kent-1832-2','kent-1832-3','kent-1832-4','story-1833-1','story-1833-2','story-1833-3','burrill-1850-1','burrill-1851-2','jacob-1729','wharton-1883','bouvier-1856',
    // documents in full, Dec 15, 2026
    'walsh-report-1','walsh-report-2','walsh-report-3','mkultra-hearing','northwoods-1962','church-foreign-intelligence','chile-covert-action','agenda-21','agenda-2030','nssm-200','cia-ig-911','nist-wtc7','nist-towers','fema-wtc','fisa-review-2019','katrina-report','wmd-commission','ferguson-report','fast-and-furious-oig','covid-origins-2021','crimson-contagion','bcci-affair','surveillance-program-2009','kemeny-report','katyn-hearings-1','katyn-hearings-2','hard-lessons-iraq','deepwater-report','guatemala-std','pentagon-papers-air-war','detainee-hearing','55343','54899','54905'
  ],
  3: [
    // Old West and Arizona, Dec 24, 2026
    '65863','65040','1049','11226','28670','48284','9661','55071','57507','60165','4316','13150','38039','38309','21634','65675','24585','12740','45075','7984','4671','42195','12236','23066','48972',
    // old trades manuals, Dec 24, 2026
    '38384','48846','49769','49512','49675','49252','49253','50068','26535','57391','63207','67844','13510','30983','7969','52074','20282','69488','39225','53139','49273','21531','25269','61880','36936'
  ]
};

const shelfById = new Map();
for (const [shelf, ids] of Object.entries(onShelf)) for (const id of ids) shelfById.set(String(id), Number(shelf));

export const shelfOf = id => shelfById.get(String(id)) || 1;

// Old location inside the main site, kept as a fallback while books move.
export const localBooks = './books/';

export function bookUrls(id, file) {
  const shelf = shelves[shelfOf(id)];
  return shelf ? [shelf + file, localBooks + file] : [localBooks + file];
}
