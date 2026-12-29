# A taula

App web per apuntar restaurants, japos, cafeteries i matchas: visites, notes per aspectes, plats, fotos, llista de pendents, receptes, resum i wrapped de cada any. Funciona sense connexió i es pot afegir a la pantalla d'inici de l'iPhone.

| Fitxer | Què hi ha |
| --- | --- |
| `index.html` | Estructura de la pàgina |
| `estil.css` | Colors i estils |
| `app.js` | Dades, formularis i pantalles. Els pesos de la nota són a `PES` |
| `autolloc.js` | Omple un lloc a partir de l'enllaç de Google Maps i en busca el preu |
| `grup.js` | Grup d'amigues: comptes, visites compartides, etiquetes i comentaris |
| `config.js` | Adreça i clau **pública** del projecte de Supabase. Mai la clau secreta |
| `receptes.js` | Receptes: fitxa, racions, mode cuina i formulari |
| `wrapped.js` | El wrapped de cada any i la imatge per compartir |
| `sw.js` | Funcionament sense connexió |

Quan canviïs algun fitxer, apuja el número de `CACHE` a `sw.js`.

Les dades i les fotos es desen al dispositiu. Si s'entra en un grup, les visites que no són privades també es desen a Supabase, on només les pot llegir qui en forma part. Aquest repositori no conté cap dada: no hi pugis les còpies de seguretat, perquè és públic.
