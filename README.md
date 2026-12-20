# Matthew Rod Tejano

[Portfolio](https://justanotherpips.github.io/) · [Résumé](Matthew_Rod_Tejano_Resume.pdf) · [GitHub](https://github.com/JustAnotherPips)

The homepage lets visitors start with a task. The résumé links directly to [the contact section](https://justanotherpips.github.io/#contact). Project links select a relevant task type, give an example and set the subject of the fallback email link. The offer covers an initial review and suggested next steps.

## Contact form

The form in index.html uses contact.mjs. It sends a single multipart POST to the supplied Formspree endpoint on submission only when running at https://justanotherpips.github.io. The fields include name, email for replies, optional company, category, message, a category-based subject and an empty honeypot. No private API key is required. Check the origin gate if you change domains.

The form checks required fields and disables repeat submissions while waiting. A successful response replaces the fields with an inline acknowledgment. Errors leave the draft in the form. Visitors can use the email address directly even if JavaScript is unavailable. The page does not save drafts to local storage.

All local copies simulate the submission and display a preview notice. The separate single-file preview opens at the contact section, embeds the résumé, removes the endpoint and blocks outbound form requests. Test with fictional information. Local checks cannot verify Formspree activation, filtering or delivery to the intended inbox.

## Selected work

- **GOM Marketplace** shows the Android app for a gaming marketplace. Use the arrows, swipe, or pick a screen to explore listing creation and safety guides. Select the center phone to enlarge it.
- **GOM Post Desk** illustrates a private automation prototype with a fictional listing. A rule can queue a Discord job when its checks pass. The simulation starts with one announcement after those checks. Lower the price from ₱2,500 to ₱2,250, mark the listing sold and try an older update. The same message, M-07, loses its price and listing link when sold. In this example, the late price update was older than the simulated sale and was ignored. The bike shop is a possible adaptation. The demo sends no requests to a model, account or posting service. Select any step or use the action buttons. The steps also read in order without JavaScript.
- **Call of Debug** includes an illustrated turn from a multiplayer thesis project in development. The browser exercise checks a limited SELECT query against sample scores using JavaScript. It never connects to a database. The optional timing chart covers one earlier local test of the C# code runner.

## Local preview

From the extracted directory containing `index.html`, run `python -m http.server 8000 --bind 127.0.0.1` and open http://127.0.0.1:8000/ in a browser. The source uses JavaScript modules. It needs a static server and no build step, API key or package installation. GitHub Pages can serve the files from the repository root.

## Interactions

The gallery and project examples stay on the selected screen until the visitor chooses another. The pixel tabby in `companion.mjs` follows the section dividers on scroll. It uses the margins or a gap in the phone header when changing sections. The cat walks from its current position, turns if you reverse direction and hops onto the contact divider. On desktop it approaches through the gap beside the form. Select the cat to pet it, give it a treat or let it nap. A tap, stationary press or small movement inside the original button keeps the cat grounded. Drag beyond the button and its small buffer to pick it up. The buffer is four pixels for a mouse or pen and nine for touch. The cat stays in the hanging pose until release, even if you move back inside. Drag with a mouse or finger, or focus the cat and use the arrow keys to move it. The cat stays where it lands until scrolling resumes. It moves clear of links and buttons when possible. To resume, return to the first divider and select Follow me. Escape closes the bubble. In the contact section the tabby sleeps on the middle divider, wakes on focus and uses a laptop while someone types. It reacts to input events without reading any text. It rests after a pause. On small screens it uses the navigation gap if the divider scrolls away. The cat stays at the first divider when reduced motion is enabled.

## Assets

The screenshots show GOM for Android. The board illustration represents a sample turn. The pixel tabby has four resting and reaction poses, a four-frame walk cycle and a separate pickup sprite. Font licenses are included in `fonts/`.
