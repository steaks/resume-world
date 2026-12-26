# Resume World

My resume as a small 3D adventure game that runs in the browser. Explore three islands, squash the bugs, and open
chests to fill in the resume one entry at a time.

In a hurry? The game has a "Just show me the resume" button.

## Controls

| Key               | Action                         |
| ----------------- | ------------------------------ |
| W A S D or arrows | Walk                           |
| Shift             | Run                            |
| Space             | Jump                           |
| F                 | Attack                         |
| E or Enter        | Open a chest, talk or continue |
| M                 | Map                            |
| T                 | Treasures                      |
| N                 | Sound on or off                |
| Esc               | Close                          |

On a phone or tablet, there is a thumbstick on the left to walk, or to run by pushing it further, and a button on the
right to attack. Everything else is a tap.

## Running it

```sh
npm install
npm run dev      # development server
npm run build    # type check, then build into dist/
npm run preview  # serve the build
```

The build is a static site with no backend.

## Deploying

The site runs on Google Cloud Run. Put your project ID in `config.mk`, which is not committed:

```make
PROJECT := your-project-id
```

Create a Docker repository named `resume-world` in Artifact Registry, then run `make deploy`. `make` lists the other
commands.

## How it is put together

Built with React, [three.js](https://threejs.org/) through
[React Three Fiber](https://github.com/pmndrs/react-three-fiber), and [Zustand](https://github.com/pmndrs/zustand).
There are no model, image or audio files: everything is made from simple shapes and synthesized sound.

- `resources/` holds the resume. The game reads its text from `resume.md`, and the button opens `resume.pdf`, so
  update both together.
- `src/data/` describes the islands, places, people and bugs. Each place in `landmarks.ts` names the heading in
  `resume.md` that its chest fills in, so renaming a heading means updating it there too.
- `src/game/` is the 3D world. `world.ts` decides where everything goes and what is solid. `bugBrain.ts` is how bugs
  fight.
- `src/audio/` makes the music and sound effects.
- `src/ui/` is everything drawn over the world.
- `src/store.ts` is the game's state, and the rules for moving between screens.
