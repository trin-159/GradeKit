# Chrome Web Store listing: GradeKit

Upload `gradekit-extension.zip`. Everything below is ready to paste.

## Store listing tab

**Name:** GradeKit: GPA & Grade Calculator

**Summary (max 132 characters):**
GPA on your university's official scale, what you need on your final, and your current grade pulled from McGill myCourses.

**Category:** Education
**Language:** English

**Description:**

GradeKit is a grade calculator built for Canadian university students.

COURSE GRADE
Open a course's Grades page in McGill myCourses and GradeKit reads your scores and weights for you. Your current grade is worked out from the work you've done so far, and you can edit anything or add items that aren't posted yet.

FINAL EXAM
Enter your current grade, the final's weight and the grade you want. GradeKit tells you exactly what you need on the final, or tells you when it isn't possible.

GPA
Pick your university and enter your grades. GradeKit uses your school's official scale: McGill's 4.0 (truncated, the way Minerva shows it), McMaster's and Laurier's 12-point, York's 9-point, uOttawa's 10-point, Queen's 4.3, and more. 25 Canadian universities are supported, and each scale comes from the school's own grading policy.

PRIVATE BY DESIGN
• Your grades are saved only in your browser.
• GradeKit never sees your password and never sends your grades anywhere.
• The only page it reads is the myCourses Grades page, and only when you open it.

More free tools, including a class schedule to Google Calendar converter, are at gradekit.org.

GradeKit is an independent project and is not affiliated with McGill University or any other university.

**Graphic assets:**
- Icon: `icons/icon128.png` (inside the zip)
- Screenshots (1280×800): `screenshot-1-course.png`, `screenshot-2-final.png`, `screenshot-3-gpa.png`
- Small promo tile (440×280): `promo-small-440x280.png`

**Official URL / Homepage:** https://gradekit.org
**Support:** hello@gradekit.org (make sure this address receives mail, or use your own)

## Privacy practices tab

**Single purpose:**
Calculate university grades and GPAs: a course's current grade, the grade needed on a final exam, and a GPA on the student's university's official scale.

**Permission justifications:**
- `storage`: saves the user's entered grades and the grades read from their myCourses page so they're still there the next time the popup opens. Stored locally in the browser only.
- Host access via content script on `https://mycourses2.mcgill.ca/d2l/lms/grades/my_grades/*`: reads the grades table on the student's own myCourses Grades page so the course calculator can be filled in automatically. It runs on no other page.

**Remote code:** No, I am not using remote code. (All scripts are in the package.)

**Data usage:**
- Check **"Personally identifiable information"**? No.
- Check **"Student records / grades"**: there's no exact category. The closest is *"Website content"* (the grades table read from the page). Tick **Website content** and nothing else.
- Certify all three statements: not sold to third parties; not used for unrelated purposes; not used for creditworthiness or lending.

**Privacy policy URL:** https://gradekit.org/privacy/ (it already has a section on the extension)

## Distribution tab

Visibility: Public. Regions: all regions (or Canada only, if you prefer).
