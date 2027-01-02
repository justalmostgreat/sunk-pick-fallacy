# Game of Thrones design previews

Five looks for the home page on live data, for the commissioner to choose from. **Don't merge this folder.**
Once one is picked, it moves into the real pages and `app/looks` and `public/looks` are deleted.

To see them: `npm run dev -- --port 3111`, then open `/looks/court`, `/looks/wall`, `/looks/scroll`, `/looks/map` or `/looks/houses`.

- `data.ts`: the shared live data, plus the quote labels (`moments`) that fire from real scores and seeds.
- `parts.tsx`: pieces every look shares. Each look is one `.tsx` and one `.css`.
- `houses.tsx` `HOUSE`: each team's sigil and draft house words, by Sleeper roster id.
- `art/`: the Python that cut out, colored or drew the artwork (numpy, Pillow, opencv-python-headless). Working files with local paths.

## Art

Everything is public domain or drawn for this site. Nothing comes from the show or the books.

| Used for | Source |
| --- | --- |
| The king, the monk, the old scholar, the H, I and P capitals | Howard Pyle, *The Story of King Arthur and His Knights*, 1903. Internet Archive `storyofkingarthu00pylerich`, leaves 25, 279, 179, 53, 65, 251 |
| Cat, phoenix, worm, bomb, anchor, raven, ladder, axe, beacon and other small icons | A. C. Fox-Davies, *A Complete Guide to Heraldry*, 1909. Internet Archive `completeguidetoh00foxduoft` |
| Dragons and sea beasts | John Vinycomb, *Fictitious & Symbolic Creatures in Art*, 1906. Internet Archive `fictitioussymbol00vinyuoft` |
| The large raven | Thomas Bewick, *History of British Birds*, 1797. Internet Archive `historyofbritish11797bewi`, leaf 103 |
| The wall of ice | Gustave Doré for Tennyson's *Vivien*, 1860s, retouched and dithered. Project Gutenberg 53722 |
| Sword throne, football, map, Wall, scroll rods, wax seal, and the heart, crystal ball, lotus, schedule, samurai and ghost sigils | Drawn for this site by the scripts in `art/` |
