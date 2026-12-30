# DLSU Term GPA Calculator

A single-term GPA calculator and Dean's List checker for De La Salle University (DLSU) undergraduate students. You can open it straight in your browser, save it as an offline app on your phone or laptop, or install it locally on Windows or Mac with no coding tools required.

- Open online: https://jiasten05.github.io/dlsu-gpa-calculator/
- Direct local download (Windows and Mac, 5.7 MB): https://github.com/Jiasten05/dlsu-gpa-calculator/releases/download/v2.2.0/DLSU-GPA-Calculator-v2.2.0.zip
- Current version: `v2.2.0` ([Changelog](CHANGELOG.md), [All Releases](https://github.com/Jiasten05/dlsu-gpa-calculator/releases))

## Option 1: Use online or install from your browser (easiest)

You do not need to download any files from GitHub to use this.

1. Open https://jiasten05.github.io/dlsu-gpa-calculator/ on your laptop or phone.
2. Save it as an offline app (optional):
   - Chrome or Edge on a laptop: click `Install App` in the top bar, or click the small install icon on the right side of the address bar.
   - Safari on iPhone or iPad: tap the Share button at the bottom, scroll down, and tap `Add to Home Screen`.
   - Chrome on Android: tap the three-dot menu in the top right and tap `Install app` or `Add to Home screen`.

After your first visit, the calculator works even without internet, including screenshot scanning and receipt export.

## Option 2: Install locally on a Windows PC (step-by-step)

Use this option if you want a permanent Desktop shortcut and faster screenshot scanning powered by Windows' built-in OCR. You do not need Node.js or any programming software.

1. Download the app package: click [DLSU-GPA-Calculator-v2.2.0.zip](https://github.com/Jiasten05/dlsu-gpa-calculator/releases/download/v2.2.0/DLSU-GPA-Calculator-v2.2.0.zip).
2. Unzip the folder:
   - Open your `Downloads` folder.
   - Right-click `DLSU-GPA-Calculator-v2.2.0.zip` and click `Extract All...`.
   - Click `Extract`. Windows will create a normal folder next to the ZIP file.
   - Important: always open the extracted folder, not the `.zip` file itself. You can move the extracted folder anywhere you like (for example, `Documents`).
3. Open the extracted folder (`DLSU-GPA-Calculator-v2.2.0`) and double-click `Open Calculator.cmd`.
4. If Windows shows a blue "Windows protected your PC" pop-up on the first run:
   - Click `More info`.
   - Click `Run anyway`.
   - Windows shows this warning for scripts downloaded from the internet that do not carry a paid software certificate.
5. Wait two or three seconds. Your web browser will open the calculator automatically, and a `DLSU GPA Calculator` shortcut will be placed on your Desktop.
6. Leave the small black window open while you scan screenshots. When you finish, close both the browser tab and that window. Next time, double-click the `DLSU GPA Calculator` shortcut on your Desktop.

## Option 3: Install locally on a Mac (step-by-step)

1. Download [DLSU-GPA-Calculator-v2.2.0.zip](https://github.com/Jiasten05/dlsu-gpa-calculator/releases/download/v2.2.0/DLSU-GPA-Calculator-v2.2.0.zip).
2. Open your `Downloads` folder and double-click the ZIP file to unzip it.
3. Open the unzipped folder, right-click (or Control-click) `Launch Calculator.command`, and click `Open`.
4. If macOS asks whether you are sure you want to open it, click `Open` again. Your browser will open the calculator automatically.

## Common questions

Do I need Node.js or programming tools to run the local version?
No. On Windows 10 and 11, `Open Calculator.cmd` uses Node.js if you happen to have it, and otherwise switches automatically to Windows' built-in PowerShell server (`local-server.ps1`).

Are my grades sent to any server?
No. Every calculation, screenshot scan, and receipt export stays on your own device. Your entered courses are saved only inside your browser.

How do I scan my ArchersHub grades?
Click `Scan Grades` in the top bar. Drop a screenshot of your ArchersHub grades table, press `Ctrl+V` to paste a screenshot directly, or switch to the `Paste Text` tab. Check the detected rows (the banner automatically cross-checks your SGPA if it appears in the screenshot) and click `Replace` or `Append`.

How do I uninstall the local version?
Delete the extracted `DLSU-GPA-Calculator-v2.2.0` folder and delete the `DLSU GPA Calculator` shortcut on your Desktop.

## What it does

- Calculates Term GPA on the DLSU 4.0 grading scale (`4.0` to `0.0` in `0.5` steps), plus `W` (Withdrawn) and `P`/`F` (non-academic Pass/Fail).
- Computes the intermediate GPA to 4 decimal places and rounds the final result to 3 decimal places.
- Checks Dean's List eligibility for First Honors (`>= 3.400`) and Second Honors (`3.000` to `3.399`) using the 12-unit academic minimum, the `2.0` grade floor, and the non-academic Pass/Fail rule. Disciplinary standing is not checked.
- Shows a step-by-step calculation breakdown and a threshold gauge that updates as you type.
- Imports grades from ArchersHub or My.LaSalle screenshots or pasted text using multi-pass browser OCR (high-accuracy model cached locally with offline `vendor/ocr/` fallback and SGPA cross-checking) or Windows Native OCR through the local server.
- Exports a thermal receipt JPEG and supports printing, rendered offline with HTML5 canvas.
- Saves entered courses in browser `localStorage` and includes Dark and Light modes.

## For developers

To run the local server from the command line:

```bash
# Node.js
node server.mjs --open
```

```powershell
# Windows PowerShell (no Node.js needed)
powershell -ExecutionPolicy Bypass -File .\local-server.ps1 -Open
```

Run the unit tests (26 tests covering GPA math, rounding, Dean's List rules, receipt output, and ArchersHub OCR parsing):

```bash
node --test tests/gpa.test.mjs
```
