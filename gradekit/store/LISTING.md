# Chrome Web Store listing: GradeKit

Upload `gradekit-extension.zip`. Everything below is ready to paste.

## Store listing tab

**Name:** GradeKit: GPA & Grade Calculator

**Summary (max 132 characters):**
Work out your GPA, your current course grade, and what you need on the final exam.

**Category:** Education
**Language:** English

**Description:**

GradeKit is a grade calculator for university students in Canada.

Course grade: open a course's Grades page in McGill myCourses and GradeKit reads your scores and weights for you, then shows your current grade based on the work you've done so far. You can edit any row or add items that aren't posted yet.

Final exam: enter your current grade, how much the final is worth, and the grade you want. GradeKit tells you the score you need, or lets you know when it isn't possible.

GPA: choose your university and enter your grades. GradeKit uses the grade scale from that school's published grading policy, so the result matches the way your school calculates it.

Privacy: your grades are saved only in your browser. GradeKit never sees your password and never sends your grades anywhere. The only page it reads is the myCourses Grades page, and only when you open it.

GradeKit is an independent project and is not affiliated with any university.

**Graphic assets:**
- Icon: `icons/icon128.png` (inside the zip)
- Screenshots (1280×800): `screenshot-1-course.png`, `screenshot-2-final.png`, `screenshot-3-gpa.png`
- Small promo tile (440×280): `promo-small-440x280.png`

**Official URL / Homepage:** https://gradekit.org
**Support URL:** https://gradekit.org/support/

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
