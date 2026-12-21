# Matthew Rod Tejano

[Portfolio](https://justanotherpips.github.io/) · [Résumé](Matthew_Rod_Tejano_Resume.pdf) · [GitHub](https://github.com/JustAnotherPips)

The homepage introduces my web and Android development, debugging and AI automation work. The project index links to three examples. The résumé links directly to [the contact section](https://justanotherpips.github.io/#contact). Project links select a relevant task type, give an example and set the subject of the fallback email link. The offer covers an initial review and suggested next steps.

## Contact form

The form in index.html uses contact.mjs. It sends a single multipart POST to the supplied Formspree endpoint on submission only when running at https://justanotherpips.github.io. The fields include name, email for replies, optional company, category, message, a category-based subject and an empty honeypot. No private API key is required. Check the origin gate if you change domains.

The form checks required fields and disables repeat submissions while waiting. A successful response replaces the fields with an inline acknowledgment. Errors leave the draft in the form. Visitors can use the email address directly even if JavaScript is unavailable. The page does not save drafts to local storage.

All local copies simulate the submission and display a preview notice. The page allows form requests only to the configured Formspree endpoint. Test with fictional information. Local checks cannot verify Formspree activation, filtering or delivery to the intended inbox.

## Selected work

- **GOM Marketplace** pairs real Android screenshots with a walkthrough of browsing, selling and checking account safety. Scroll, swipe or select a screen on the phone. Select the screenshot to enlarge it.
- **GOM Post Desk** simulates one Discord announcement for a fictional listing. A rule can queue a post if its checks pass. Scroll or use the action below the announcement to follow message M-07 as the price drops from ₱2,500 to ₱2,250 and the seller marks it sold. In this example, a late price update dated before the sale was ignored. The demo makes no live AI or posting requests.
- **Post Desk testing** recorded 4 passes, 4 partial results, 3 blocked cases and 1 failure in the original dry run. With AI off, an unrelated question produced a sales draft. The fix was retested in isolation. The original totals still describe the initial run.
- **Call of Debug** includes an illustrated turn from a multiplayer thesis project in development. The browser exercise checks a limited SELECT query against sample scores using JavaScript. It never connects to a database. The optional timing chart covers one earlier local test of the C# code runner.

## Local preview

From the extracted directory containing `index.html`, run `python -m http.server 8000 --bind 127.0.0.1` and open http://127.0.0.1:8000/ in a browser. The source uses JavaScript modules. It needs a static server and no build step, API key or package installation. GitHub Pages can serve the files from the repository root.

## Interactions

The illustrated projects follow the section being read. A manual selection remains until the reader reaches another step. The SQL exercise checks the starter query and lets visitors run their own fixes.

The pixel tabby wanders, looks around, grooms, plays and sleeps. It chooses its next perch after scrolling settles. Tap to pet it, offer a treat or let it nap. Drag outside the original button and its small buffer to pick it up. The buffer is four pixels for a mouse or pen and nine for touch. The cat rests briefly after landing, then resumes exploring. The arrow keys move the focused cat. Escape closes the bubble or calls it back.

At the contact form the cat reacts to typing without reading what visitors enter. Reduced motion keeps the cat still and disables decorative animation.

## Assets

The desk illustration is in `studio.svg`. The Android screenshots and tabby sprites use WebP. Additional cat poses are in `tabby-actions.svg`. The board illustration represents a sample turn. Font licenses are included in `fonts/`.
