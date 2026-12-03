# Serova patient portal

A patient portal for Gordon Freeman, built from the supplied case.

Live: https://serova-patient-portal.vercel.app

## Trying both paths

1. The report is accessible from multiple CTAs: main notification on overview, the calendar, and the scan section on the results page. After submitting your response, those sections also reflect awaiting review.
2. When you reset, then answer "No, I need help getting it" and send. The sections will say help was requested.

The files for testing submission + resetting the demo live in the footer.

## Stack

Figma / Next.js / React / TypeScript / Tailwind / d3 / Vitest / Claude / Cursor

## Approach

Some patients read everything, some are too tired to. Each page starts with a plain sentence, and the deails on charts are one click in.

- **Overview** goes in order of urgency: what's needed from me, what my team said, three figures, then a calendar of care so far and what's planned. Care team at the end of the page. I wasn't sure about contact or messaging, so I left it out.
- **Results** holds the blood, immune and scan results. Charts are open here, since anyone on this page came for the measurements.
- **Molecular profile** is quite distinct from the other results, so I gave it its own page. Gene activity and the cell map sit behind a toggle. Gene activity is the default because the T cell charts link to it. I tried a 3D cell map with the clusters layered on top of each other but decided against it. Happy to show you if you're curious.
- **The scan report is a task, not a page.** It sits at the top of Overview in orange, the one color kept for it, and opens a short flow: one question, that path's fields, a check screen, done. Once it's sent, the orange goes.

- One font weight and no red or green on results, so no number reads as good, bad or alarming.

- The palette starts from the brand's slate and warm off-white, and I added to it instead of using the brand's ochre and coral. Orange is the main addition: it says "this needs you" without the alarm of red, and it sits well beside the slate. It appears only while the request is open.

## Tradeoffs

- Overview shows one measurement, the latest blood result. It's the number a patient looks for first (assumption, would like to confirm) but it's seen without its chart, so Dr. Kleiner's note sits right above it.
- Mobile didn't get as much love due to time constraint.
- Only the seven largest cell types get a filter button. The rest are still on the map and in the table.

## What I'd do next

- Learn more about the science and back end process so I could explain this to a 5 year old. 
- Request history, so a patient can look back at what they were asked and what they sent.
- A way to contact/message the care team that isn't a request.
- Test the wording with patients and a clinician, especially the lines about what a result doesn't mean.
- The Serova side of the request. Someone has to receive it.