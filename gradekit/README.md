# GradeKit: grade calculators for Canadian students

A static website (plain HTML, CSS and JavaScript, no framework) with:

- GPA and average calculators for 10 universities, each using that school's official scale: McGill, U of T, McMaster, Carleton, uOttawa, York, Queen's, Concordia, UBC and Waterloo
- Final grade calculator ("what do I need on my final?")
- Weighted grade calculator
- Quebec R-score (cote R) calculator
- Search-friendly pages: unique titles and descriptions, FAQ markup, sitemap.xml and robots.txt
- Ad slots that switch on when you add your AdSense ID

Everything runs in the visitor's browser, so hosting is free.

## What's new

- **Minerva schedule → Google Calendar** (`/schedule-to-calendar/`): a student pastes a screenshot or the text of their Student Detail Schedule. OCR runs in their browser (Tesseract.js), they check the classes, then download an .ics file. Reading breaks, holidays and makeup days are handled using `src/terms.js`.
- **Chrome extension** (`extension/`): the same calculators in a popup, plus automatic import from myCourses grade pages.

## Project layout

```
config.js         ← site name, domain, email, AdSense ID: edit this first
build.js          ← generates every page into dist/
src/schools.js    ← grading scales: add a university here
src/terms.js      ← McGill term dates, breaks and makeup days: update every year
src/schedule.js   ← Minerva schedule parser + calendar file builder (tested)
src/schedule-app.js ← schedule page behaviour (screenshot reading, review table, export)
extension/        ← Chrome extension source
build-extension.js ← builds dist-extension/ and gradekit-extension.zip
src/calc.js       ← the math (tested)
src/app.js        ← calculator behaviour in the browser
src/style.css     ← design
tests/            ← run: node tests/calc.test.js && node tests/schedule.test.js
dist/             ← the finished website (upload this folder)
```

## Run it locally

You need Node.js 18 or newer.

```bash
node tests/calc.test.js   # check the math
node build.js             # build the site into dist/
cd dist && python3 -m http.server 8000   # open http://localhost:8000
```

## Deploy for free (Cloudflare Pages)

1. Buy a domain. A .ca domain costs about $15/year at Cloudflare or Namecheap.
2. Put this folder on GitHub as a new repository.
3. In Cloudflare, go to **Workers & Pages → Create → Pages → Connect to Git** and pick the repository.
4. Set the build command to `node build.js` and the output directory to `dist`.
5. Add your custom domain under the project's **Custom domains** tab.

Vercel and Netlify work the same way, with the same build command and output folder.

## After it's live

1. Set `siteUrl` in `config.js` to your real domain and push. The canonical links and sitemap use it.
2. Add the site in [Google Search Console](https://search.google.com/search-console) and submit `/sitemap.xml`.
3. Once you have some traffic and content, apply for AdSense. When you're approved, paste your `ca-pub-...` ID into `adsenseClient` in `config.js`. The ad slots and `ads.txt` switch on automatically.

## Add a university

Copy a block in `src/schools.js`, fill in the scale from the school's official calendar, and put the official link in `source`. Then run `node tests/calc.test.js` (it checks for gaps in the percentage ranges) and `node build.js`. Each school you add gives you another page that can rank in search.

## Keep the scales accurate

Recheck every school's source link each August before the new academic year, then update `scalesCheckedOn` in `config.js`. York plans to move from its 9-point scale to a 4.0 scale, with Fall 2027 the expected date, so watch for that.

## Each term: update the schedule dates

Before each term, copy the dates from McGill's Key Academic Dates page (https://www.mcgill.ca/importantdates/) into `src/terms.js`. That means classes begin and end, reading breaks, holidays and closures, and every makeup day along with the weekday it follows. Then run `node tests/schedule.test.js` and `node build.js`.

## Optional: one-click "Add to Google Calendar"

The .ics download works for everyone without setup. For a direct button:
1. In Google Cloud Console, create a project, enable the **Google Calendar API**, and create an **OAuth client ID** (Web application) with your domain as an authorized JavaScript origin.
2. Put the client ID in `googleClientId` in `config.js` and rebuild.
3. Calendar access is a *sensitive* scope. Until Google verifies your app (domain ownership, privacy policy, demo video), it only works for test users you add yourself. Submit for verification once the site is live.

## Chrome extension

Test it locally:
1. Run `node build-extension.js`.
2. Go to `chrome://extensions`, turn on **Developer mode**, click **Load unpacked**, and choose `dist-extension/`.
3. Open a course's **Grades** page in myCourses. A blue GradeKit box should appear in the bottom-right, and the popup's Course tab will list that course.

**Check this on your real myCourses first.** The myCourses reader was built against a mock-up of Brightspace's standard grades table, because I can't log in to McGill. If the box doesn't appear, or the numbers don't match myCourses' own "Final Calculated Grade", save the page (Ctrl/⌘+S) with your grades removed and we'll adjust `extension/mycourses.js`.

Publish:
1. Pay the one-time Chrome Web Store developer fee and upload `gradekit-extension.zip` in the developer dashboard.
2. Use `https://yourdomain/privacy/` as the privacy policy. Under data usage, declare that the extension handles "student grades / educational records", stored locally only.
3. The extension only asks for access to `mycourses2.mcgill.ca` grade pages. Keeping the permissions that narrow makes review faster.
