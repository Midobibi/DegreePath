# DegreePath | Task 6 front end

DegreePath helps a computer science student check prerequisites, send a semester plan to an advisor and request an advising date. This version uses a fictional student named Noor. The three workspace buttons simulate roles. Plans and appointments are saved in the current browser. The back end is a later project stage.

## Run locally

Download the repository as a ZIP, extract it, and open **Open_DegreePath.html** in a desktop browser. Choose **Open student demo**. Use **Switch workspace** to change roles in the same tab. **Reset demo** on the entry screen clears the example and lets you repeat it.

If your browser restricts local file storage, serve the modular version from the repository folder with `python -m http.server 8000 --bind 127.0.0.1 --directory dist` (on Windows, `py` also works). Open http://127.0.0.1:8000. Stay in the same browser and at the same address for both roles.

## Two journeys to try

1. **Get a course plan approved.** As Student, open Course planner, add Database Systems and select Submit for review. Switch to Advisor, select Review plan, enter an optional note and choose Approve plan. Switch back to Student and open the planner to see Approved and the note.
2. **Confirm an appointment.** As Student, open Policy guide and choose the registration deadline question. Follow Request an appointment. Try Send request with the date empty, then enter today’s date or a later date and send it. Switch to Advisor, open Appointments and choose Confirm date. Switch back to Student and check the date and status under Appointments.

The Department workspace has a separate rules form. It checks course codes, circular prerequisites and the official source URL before publishing a sample curriculum edition.

## Project files

| File or folder | Purpose |
| --- | --- |
| Open_DegreePath.html | Self-contained copy for offline use |
| dist/app.js | Screens, navigation, form events and focus |
| dist/ui.js | Shared cards, buttons, fields and status labels |
| dist/app.css and dist/index.html | Responsive layout and page structure |
| dist/fixture.js and dist/service.js | Fictional curriculum, validation and browser storage |
| tests/frontend.test.js | Five front-end tests |
| docs/screenshots/ | Student and advisor screen captures, including mobile |

Run `node --test tests/frontend.test.js` with Node 20 or later. No package installation is needed. After a source change, run `python portable.py` to rebuild the offline copy.

## References

- [LIU Computer Science curriculum](https://admincmssas.liu.edu.lb/uploads/userPdf/CSCI.pdf)
- [LIU academic advising](https://liu.edu.lb/NewLIU2022/SAS/respAcademic.php)
- [LIU registration overview](https://liu.edu.lb/cms26/public/page.php?slug=overview)

The nine-credit cap is a classroom setting. Approval records an advising decision. Students use the university system for actual registration.
