# Charmi Padh — Portfolio

Personal portfolio site. React 19 + TypeScript + Vite 7, styled with Tailwind CSS v4.

## Layout

```
.
├── README.md
├── .gitignore
└── client/                     # the web app (all app code lives here)
    ├── index.html
    ├── package.json
    ├── vite.config.ts
    ├── eslint.config.js
    ├── tsconfig.json           # solution file → app + node configs
    ├── tsconfig.app.json       # src/ (browser)
    ├── tsconfig.node.json      # vite.config.ts (node)
    ├── public/                 # static assets served from /
    │   ├── achievements/
    │   ├── resume/
    │   └── og.jpg              # image shown when the site link is shared
    └── src/
        ├── main.tsx            # entry point
        ├── App.tsx             # picks the page for the address
        ├── data.ts             # all site content
        ├── index.css           # colours, layout and scroll effects
        ├── lib/                # router, settings (dark mode, pause), canvas helpers
        ├── components/         # Nav, Footer, CommandMenu, PaintCanvas, ...
        ├── hero/               # point clouds in the page headers
        ├── pages/              # one file per page, plus CaseStudy for each project
        ├── gallery/            # the 3D gallery on the home page
        └── story/              # the animated day in the footer
```

Every page has its own address, colour, header animation and scroll effect. The pause button in the menu stops every automatic movement, and visitors who ask
their system for less motion start with it paused. Ctrl or ⌘ K opens the search.

The figure on the bench in the gallery is modelled in `src/gallery/sitter.ts`.

Charmi's photo is `client/public/charmi.jpg`. The drawn version in `src/story/girl.ts` is used only for the footer story.

The home page is a walk through six 3D rooms (three.js). Scrolling moves the visitor from the salon,
down the stairs and through the doors: holograms for projects, a library for research, a plasma ring
for experience, a turning stage for certificates and a garden for contact. Wall lamps can be clicked.
Browsers without WebGL get a plain list. The rooms are in `src/gallery/room.ts`, the holograms in
`src/gallery/holograms.ts`, and what is shown where is in `src/gallery/works.ts`, mostly taken
from `src/data.ts`.

The footer story is drawn live on one canvas and loops in under three minutes. Scenes, their
order, length and captions are in `src/story/scenes.ts`; the character is in `girl.ts`. It
runs only while it is on screen.

## Getting started

All commands run from `client/`.

```bash
cd client
npm install
npm run dev
```

## Scripts

| Script              | Does                                          |
| ------------------- | --------------------------------------------- |
| `npm run dev`       | Vite dev server with HMR                      |
| `npm run build`     | `tsc -b` typecheck, then production build     |
| `npm run typecheck` | Typecheck only                                |
| `npm run lint`      | ESLint (typescript-eslint + React rules)      |
| `npm run preview`   | Serve the production build locally            |

## Content

Edit `src/data.ts`; the pages update from it. A paper with a `doi` shows as published, one
without shows as under review. Each project becomes a case study at `/projects/<slug>`. Leave
out `dataset`, `metrics` or `chart` until there are real numbers: the page hides that part.
Photo paths are relative to `client/public/`.

## Picture credits

The pictures in `client/public/gallery` illustrate the topics; they are not output of the projects.

- Oak, plaster, walnut, wool and jersey surfaces, the armchair, coffee table, vase, tea set and plants, the park behind the garden (panorama `lilienstein`), the leaves and bark of its tree, and the bust, cake, camera and covered car models: [Poly Haven](https://polyhaven.com), CC0. The other 3D objects, the mosaics and all screens were made for this site.
- Paintings and mirror-work plates on the art wall (`gallery/works/art-*.jpg`): Charmi Padh, all rights reserved.
- `road`: rawpixel, CC0. `voice`: rafabendo, Wikimedia Commons, CC0.
- `windows` also shows a night photo by D Coetzee, Flickr, CC0.
- `plasma`: U.S. Department of Energy, public domain.
