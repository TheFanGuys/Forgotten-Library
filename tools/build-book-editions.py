"""Build book-editions.js: a short, plain "Edition" line for each book page.

Reads catalog.json (never changes it). Only a clear publisher/place/year line is
kept; books without one simply show no Edition line. Run after adding books:
    python3 tools/build-book-editions.py
"""
import json, re, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
PLACE = r"(?:London|New York|Boston|Philadelphia|Chicago|Edinburgh|Oxford|Cambridge|Washington|Dublin|Glasgow|Baltimore|Cincinnati|San Francisco|Toronto|Manchester|Liverpool|Birmingham|Indianapolis|St\. Louis|Albany|Springfield|Hartford|Paris|Leipzig|Calcutta|Bombay|Melbourne|Sydney|Garden City|Cleveland|Milwaukee|Detroit|New Haven|Norwich|Bristol|Leeds|York|Aberdeen|Montreal|Richmond|Minneapolis|Denver|Los Angeles|Bath|Exeter|Ithaca|Princeton|Berkeley)"
PUB = r"(?:Compan(?:y|ies)|Co\.|co\.|Press|Sons|Brothers|Bros\.|& |and Co|Publish\w*|Office|Society|Museum|Macmillan|Murray|Heinemann|Methuen|Appleton|Stokes|Putnam|Longman\w*|Routledge|Cassell|Scribner\w*|Harper|Lippincott|Constable|Batsford|Blackwood\w*|Tr[üu]bner|Bohn|Unwin|Lane|Bell|Dent|Dutton|Holt|Wiley|Dodd|Houghton|Ginn|Doubleday|Nelson|Chambers|Crowell|Stock|Richards|Arnold|Nutt|Low|Bentley|Colburn)"
YEAR = r"(?:1[5-9]\d\d)(?:[–-](?:1[5-9])?\d\d)?"
NAME = r"[A-ZÀ-Þ][\w.’'&À-ÿ-]*(?:,? (?:(?:and|of|the|for|&|de|et) )*[A-ZÀ-Þ&][\w.’'À-ÿ-]*|,? and Co\.?|,? co\.|,? & co\.)*"
# "Place: Publisher, year", "Publisher, Place, year", "Publisher, year", "Place: year"
FORMS = [
    rf"{PLACE}(?:(?:,| and| &) {PLACE})*(?:, [A-Z][\w.]+\.?)?\s*:\s*{NAME}(?:,? {YEAR})",
    rf"{NAME}, {PLACE}(?:(?:,| and| &) {PLACE})*,? {YEAR}",
    rf"{NAME},? {YEAR}",
]
BAD = re.compile(r"^(?:Published|The|This|Title|Original|Dated|Author|Preface|First|Digiti|Project|Source|Transcri|Copyright|January|February|March|April|May|June|July|August|September|October|November|December|In|It|A|An|Both|Its|New edition|Complete|Edition|Publisher|Imprint|Matching|Identif|Volume|Vol|Second|Third|Fourth|Fifth|Sixth|Revised|American edition|English|U\.S\.)\b", re.I)


def tidy(value):
    value = re.sub(r"^(?:Project Gutenberg original[- ]publication statement|Digitized edition credited in the Gutenberg header|Original publication(?: statement)?)\s*:\s*", "", value or "")
    value = re.sub(r"\bThe Century co\.", "The Century Co.", value)
    for form in FORMS:
        for m in re.finditer(form, value):
            s = re.sub(r"\s+", " ", m.group()).strip(" ,;.")
            rest = s
            if BAD.match(s) and not re.match(r"(?:The|A) [A-Z][\w ]+ (?:Co|Company|Press)", s):
                continue
            if len(s.split()) > 16 or not re.search(PUB, rest):
                continue
            # A bare "Publisher year" must really start with the publisher.
            if re.search(r"\b(?:Title|Preface|Leaf|Imprint|Transcription|Gutenberg|Copyright)\b", s):
                continue
            if re.search(r"\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\b|[’']s?,? \d{4}", s):
                continue
            s = re.sub(rf"^({PLACE}),? (?=[A-Z])(?!and )", r"\1: ", s)
            return re.sub(rf",? ({YEAR})$", r", \1", s)
    return ""


def main():
    books = json.loads((ROOT / "catalog.json").read_text())
    out = {str(b["id"]): t for b in books if (t := tidy(b.get("edition_check")))}
    lines = ",\n".join(f"  {json.dumps(k)}: {json.dumps(v, ensure_ascii=False)}" for k, v in out.items())
    (ROOT / "book-editions.js").write_text("// Made by tools/build-book-editions.py from catalog.json.\nexport const bookEditions={\n" + lines + "\n};\n")
    print(len(out), "of", len(books), "books have an edition line")


if __name__ == "__main__":
    main()
