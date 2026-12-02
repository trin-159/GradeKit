// Packages the Chrome extension into dist-extension/ and gradekit-extension.zip. Run: node build-extension.js
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");
const cfg = require("./config");

const OUT = path.join(__dirname, "dist-extension");
fs.rmSync(OUT, { recursive: true, force: true });
fs.cpSync(path.join(__dirname, "extension"), OUT, { recursive: true });
// Share the exact same grading scales and math as the website.
for (const f of ["calc.js", "schools.js"]) fs.copyFileSync(path.join(__dirname, "src", f), path.join(OUT, f));
// Point footer links at your real domain.
const popup = path.join(OUT, "popup.html");
fs.writeFileSync(popup, fs.readFileSync(popup, "utf8").replaceAll("https://gradekit.ca", cfg.siteUrl).replace(">gradekit.ca<", `>${cfg.siteUrl.replace(/^https?:\/\//, "")}<`));

const zip = path.join(__dirname, "gradekit-extension.zip");
fs.rmSync(zip, { force: true });
execSync(`cd "${OUT}" && zip -qr "${zip}" .`);
console.log("Extension built in dist-extension/ and zipped to gradekit-extension.zip");
