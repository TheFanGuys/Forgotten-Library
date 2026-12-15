// Chapter names, links and pictures for research notes. Used by the reading page, the notes page and search.
const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; };
const roman = s => [...s].reduce((n, c, i, a) => { const v = {I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000}; return n + (v[c] < (v[a[i + 1]] || 0) ? -v[c] : v[c]); }, 0);
const chapterTitles = {
  '5350': ['First Glimpses of Japan', 'Grave Lands of China', 'To Hongkong and Canton', 'Up the Si-Kiang, West River', 'Extent of Canalization and Surface Fitting of Fields', 'Some Customs of the Common People', 'The Fuel Problem, Building and Textile Materials'],
  '4525': ['What Goes to Make Up Permanent Fertility', 'The Nitrogen Problem and Its Economical Solution', 'Phosphorus: The Master Key to Permanent Agriculture', 'Permanent Soil Fertility: Profits and Future Values'],
  '20772': ['The Soil', 'The Soil and the Plant', 'The Plant', 'How to Raise a Fruit Tree', 'Horticulture', 'The Diseases of Plants', 'Orchard, Garden, and Field Insects', 'Farm Crops', 'Feed Stuffs', 'Domestic Animals', 'Farm Dairying', 'Miscellaneous']
};
export const chapterOf = c => c.source.split(' · ')[0];
export const chapterRank = s => s === 'Preface' ? -2 : s === 'Introduction' ? -1 : s === 'Glossary' ? Infinity : /^§\s+\d+$/.test(s) ? Number(s.slice(1)) : /^Chapter [IVXLCDM]+$/.test(s) ? roman(s.slice(8)) : 0;
export const chapterName = (id, s) => { const t = /^Chapter [IVXLCDM]+$/.test(s) && chapterTitles[id]?.[roman(s.slice(8)) - 1]; return t ? s + ': ' + t : s; };
export const noteLink = c => '#read/' + c.book + '/' + c.section + '/' + c.id;
export const plateOf = (plates, c) => plates[c.book + '/' + c.id] || (c.book === '20772' ? plates[c.id] : null);
export function plateFigure(p) {
  const figure = el('figure', 'research-plate'), link = el('a'), img = new Image(p.width, p.height), caption = el('figcaption', '', (p.fig == null ? '' : (String(p.fig).includes('–') ? 'Figs. ' : 'Fig. ') + p.fig + ' · ') + p.caption);
  link.href = img.src = './' + p.path; link.setAttribute('aria-label', 'Open larger image: ' + p.caption); img.alt = p.alt;
  img.onerror = () => img.replaceWith('Image unavailable');
  const source = el('a', 'plate-source', (p.credit || '1914 edition') + (p.original ? ' · Source text' : ' · Source scan')); source.href = p.source;
  link.append(img); caption.append(source); figure.append(link, caption); return figure;
}
