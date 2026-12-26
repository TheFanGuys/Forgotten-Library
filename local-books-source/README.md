# Private local EPUB/PDF import
Files stay in local browser storage (OPFS when supported, otherwise IndexedDB chunks). No user files are written to GitHub. Import metadata joins the catalog in the browser only. Persistent imports are separate from 14-day downloaded public-library copies. The importer uses the Recipe Bench archive, storage and reflow engine, original covers, and the physical reader (with loading guards).
Rebuild with esbuild 0.25, fflate 0.8.2 and idb 8.0.3. From this directory with dependencies installed:
```
esbuild parser.ts --bundle --format=esm --minify --target=safari16.4 --outfile=../local-books.js --legal-comments=inline
esbuild reader.ts --bundle --format=esm --minify --target=safari16.4 --outfile=../local-reader.js --legal-comments=inline
```
