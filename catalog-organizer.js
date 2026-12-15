/* Data-only companion to the visitor site. Load after catalog.js. */
globalThis.ForgottenCatalog = (() => {
  const parse = rows => rows.trim().split('\n').map(line => line.split('|'));
  const subjects = parse(`
medicine|Medicine
botanical-medicine|Botanical Medicine
nutrition|Nutrition
christianity|Christianity
ancient-civilizations|Ancient Civilizations
philosophy|Philosophy
psychology|Psychology
personal-development|Personal Development
government-law|Government & Law
legal-reference|Legal Reference
treaties|Treaties
economics|Economics
business|Business
engineering|Engineering
physics-chemistry|Physics & Chemistry
science|General Science
natural-history|Natural History
astronomy-mathematics|Astronomy & Mathematics
agriculture|Agriculture
gardening|Gardening
homesteading|Homesteading
cooking|Cooking
construction|Construction
strategy|Strategy
world-history|World History
exploration|Exploration
mythology|Mythology
literature|Literature
reference|Reference Works
`).map(([id,label])=>({id,label}));
  const eras = [
    ['ancient','Ancient World', -Infinity, 499],
    ['medieval','Medieval', 500, 1499],
    ['early-modern','Early Modern', 1500, 1699],
    ['enlightenment','Enlightenment', 1700, 1799],
    ['industrial','Industrial Age', 1800, 1899],
    ['early-20th','Early 20th Century', 1900, 1919],
    ['modern','1920 and later', 1920, Infinity],
    ['undated','Date unknown', null, null]
  ].map(([id,label,min,max])=>({id,label,min,max}));
  const groups = parse(`
philosophy-wisdom|Philosophy & Wisdom|philosophy,personal-development
medicine-health|Medicine & Health|medicine,botanical-medicine,nutrition
religion-theology|Religion & Theology|christianity,mythology
government-liberty|Government, Law & Liberty|government-law,legal-reference,treaties,strategy
psychology-human-nature|Psychology & Human Nature|psychology
history-civilizations|History & Civilizations|ancient-civilizations,world-history
economics-business|Economics & Business|economics,business
farm-home|Agriculture & Homesteading|agriculture,homesteading,cooking
nature-botany|Nature & Botany|gardening,natural-history
engineering-inventions|Engineering & Inventions|engineering
craft-construction|Crafts & Construction|construction
mathematics-science|Mathematics & Science|physics-chemistry,astronomy-mathematics,natural-history,science
exploration-geography|Exploration & Geography|exploration
literature-arts|Literature & Arts|literature,reference
`).map(([id,label,tags])=>({id,label,tags:tags.split(',')}));
  const collections = parse(`
herbal-library|The Herbal Library|botanical-medicine|Historical herbals and botanical writings.
medical-classics|The Medical Classics|medicine|Historical works on health and human anatomy.
self-reliant-life|The Self-Reliant Life|agriculture,gardening,homesteading,construction,cooking|Farming, gardening, homesteading, and practical skills.
great-works-history|Great Works of History|world-history,ancient-civilizations|Early accounts of civilizations, excavation, and history.
`).map(([id,label,tags,description])=>({id,label,tags:tags.split(','),description}));
  const tidy = s => String(s || '').normalize('NFD').replace(/\p{Mark}/gu,'').toLowerCase().replace(/&/g,' and ').replace(/[^a-z0-9]+/g,' ').trim();
  const subjectMap = Object.fromEntries(subjects.map(s=>[tidy(s.label),s.id]));
  Object.assign(subjectMap,{
    'music':'literature','earth science':'science','fine arts':'literature','arts and crafts':'construction','horticulture':'gardening','zoology':'natural-history','transportation':'engineering','architecture':'construction','printing':'construction','education':'reference','schools':'reference','geography':'exploration','astronomy':'astronomy-mathematics','reference':'reference','science':'science','herbal medicine':'botanical-medicine','botany':'natural-history','natural history':'natural-history','physics':'physics-chemistry','chemistry':'physics-chemistry','construction and crafts':'construction'
  });
  // Preserve the legacy cross-listings. The Science shelf does not assume that
  // a general history of science, meteorology or forensic work is chemistry.
  const science = {'1228':'natural-history','73563':'natural-history','34192':'physics-chemistry'};
  const authorOverrides = {
    '1404':['Alexander Hamilton','John Jay','James Madison'],
    '20772':['C. W. Burkett','F. L. Stevens','D. H. Hill']
  };
  const legalReferenceIds = new Set(['2449','41759','75835','72240','71297']);
  function data(input){
    const rows = Array.from(new Map(input.filter(r=>r && r.id!=null).map(r=>[String(r.id),r])).values()).map(r=>{
      const id=String(r.id);
      const subjectTags = new Set();
      const meta = [r.subject, r.primary_subject, ...(Array.isArray(r.subjects)?r.subjects:[])];
      for(const raw of meta){
        if(typeof raw!=='string')continue;
        const match=subjectMap[tidy(raw)] || (subjects.some(s=>s.id===raw)?raw:'');
        if(match)subjectTags.add(match);
        if(tidy(raw)==='religion'&&['30136','30531','31350','30083','30879'].includes(id))subjectTags.add('christianity');
        if(match==='science'){
          if(science[id])subjectTags.add(science[id]);
        }
      }
      if(legalReferenceIds.has(id))subjectTags.add('legal-reference');
      const names=(Array.isArray(r.authors) && r.authors.length ? r.authors : authorOverrides[id] || [r.author]).filter(n=>typeof n==='string'&&n.trim()).map(n=>n.trim());
      const rawYear=r.original_year ?? r.year;
      const year=(rawYear==null||String(rawYear).trim()===''||!Number.isInteger(Number(rawYear)))?null:Number(rawYear);
      const era=eras.find(e=>e.min!==null&&year!==null&&year>=e.min&&year<=e.max)?.id ?? 'undated';
      return {...r,id,subjectTags:[...subjectTags],authorEntries:names.map(label=>({id:tidy(label),label})),yearForEra:year,era};
    });
    const authors=Array.from(new Map(rows.flatMap(r=>r.authorEntries.map(a=>[a.id,a]))).values()).sort((a,b)=>a.label.localeCompare(b.label));
    const matches=(r,{subject,era,author,collection,group}={}) =>
      (!subject||r.subjectTags.includes(subject)) &&
      (!era||r.era===era) &&
      (!author||r.authorEntries.some(a=>a.id===author)) &&
      (!collection||collections.find(c=>c.id===collection)?.tags.some(t=>r.subjectTags.includes(t))) &&
      (!group||groups.find(c=>c.id===group)?.tags.some(t=>r.subjectTags.includes(t)));
    const withCount = (items,key) => items.map(x=>({...x,count:rows.filter(r=>matches(r,{[key]:x.id})).length}));
    return {rows,matches,subjects:withCount(subjects,'subject'),eras:withCount(eras,'era'),authors:withCount(authors,'author'),collections:withCount(collections,'collection'),groups:withCount(groups,'group'),tags:{naturalHistory:{id:'natural-history',label:'Natural History',count:rows.filter(r=>matches(r,{subject:'natural-history'})).length}}};
  }
  return {data,tidy};
})();
