# NotX Web Design System

## Brand principles

- Mascot artwork supplied by the owner is the sole character/brand mark.
- Do not create a standalone X emblem. X marks that are integral to the owner's original mascot artwork remain untouched.
- Do not alter the mascot face, hood, costume, silhouette, proportions or original colours.
- Keep the mascot static in the workspace. Movement in the separately commissioned product film starts only when the user chooses playback.
- No theme chooser: one fixed dark graphite / controlled crimson system.

## Visual language

Premium operator workstation: near-black canvas, layered graphite surfaces, fine neutral borders, restrained crimson action colour, generous spacing, clear typography, compact metadata and purposeful empty space. Red communicates primary action or meaningful attention, not decoration on every surface.

## Core tokens

| Token | Value |
|---|---|
| Canvas | #08090c |
| Surface | #101216 |
| Elevated surface | #171a20 |
| Border | #292e37 |
| Text | #f2f3f5 |
| Muted text | #9299a5 |
| Crimson | #ef334b |
| Crimson deep | #b81f36 |
| Success | #61c995 |
| Warning | #e7bd68 |
| Danger | #ef6971 |
| Spacing base | 4 px |
| Radius | 12 / 18 / 24 px |

## Layout

- Desktop: fixed navigation rail + flexible content area.
- Tablet: collapsible navigation.
- Mobile: top bar + touch-friendly navigation drawer; content uses one column.
- Minimum touch target 44 px; readable body copy starts at 15–16 px.
- Do not crop important mascot features. Choose the pose that matches the task; never repeat one large artwork in every section simply to fill space.

## Interaction

Every control must have a real local action or an explicit disabled/unavailable state. Focus rings must be visible. Dialogs close with Escape and restore focus. Support prefers-reduced-motion; no automatic mascot animation or decorative motion loops in this phase.

## Content and honesty

No fabricated metrics, testimonials, provider connection states or successful runs. Demo examples must be labelled as demo data. Provider logo/name links open the provider's official website; Configure is a separate local action. Secrets are never persisted in browser storage.


## Launch motion

The launch screen uses a single nine-second halo reveal around the static owner-provided mascot artwork. The animation is not a mascot animation and is disabled under `prefers-reduced-motion`. No looping launch animation or separate X emblem is used.


## Standalone Node workspace

The workspace opens directly at the objective field with quick local actions. The welcome panel links to a separate interactive tour. The same 40-second film is available on demand in either view. Its player uses native controls, captions, a download action and keyboard dismissal. The local client uses Inter for controls and body text, with Instrument Serif Italic reserved for short headline accents. The legacy Python bridge retains its historical layout.
