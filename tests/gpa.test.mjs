import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const HTML_PATH = path.resolve(__dirname, '../index.html');

function loadEngine() {
  const html = fs.readFileSync(HTML_PATH, 'utf8');
  const match = html.match(/<script\s+id=["']dlsu-gpa-engine["'][^>]*>([\s\S]*?)<\/script>/i);
  assert.ok(match, 'Expected <script id="dlsu-gpa-engine"> in index.html');
  const sandbox = { globalThis: {} };
  sandbox.globalThis = sandbox;
  vm.runInNewContext(match[1], sandbox, { filename: 'dlsu-gpa-engine.js' });
  assert.ok(sandbox.DlsuGpaEngine, 'Expected DlsuGpaEngine on globalThis');
  return sandbox.DlsuGpaEngine;
}

test('parseUnits accepts valid integers and 0.5 decimals between 0 and 12 and rejects invalid inputs', () => {
  const engine = loadEngine();
  assert.equal(engine.parseUnits('3'), 3);
  assert.equal(engine.parseUnits(' 1.5 '), 1.5);
  assert.equal(engine.parseUnits(0), 0);
  assert.equal(engine.parseUnits('12'), 12);
  assert.equal(engine.parseUnits(''), null);
  assert.equal(engine.parseUnits('   '), null);
  assert.equal(engine.parseUnits('-1'), null);
  assert.equal(engine.parseUnits('13'), null);
  assert.equal(engine.parseUnits('abc'), null);
  assert.equal(engine.parseUnits(Number.NaN), null);
});

test('roundDlsuGpa computes to 4 decimals then rounds to 3 decimals at Dean\'s List boundaries', () => {
  const engine = loadEngine();
  assert.equal(engine.roundDlsuGpa(3.3996), 3.4);
  assert.equal(engine.roundDlsuGpa(3.3994), 3.399);
  assert.equal(engine.roundDlsuGpa(2.9996), 3.0);
  assert.equal(engine.roundDlsuGpa(2.9994), 2.999);
  assert.equal(engine.roundDlsuGpa(3.3666666), 3.367);
});

test('calculateTermGpa returns pending state for empty or unselected rows', () => {
  const engine = loadEngine();
  const result = engine.calculateTermGpa(engine.createDefaultRows());
  assert.equal(result.gpa, null);
  assert.equal(result.gpaFormatted, '—');
  assert.equal(result.academicUnits, 0);
  assert.equal(result.deansList.tier, 'pending');
  assert.equal(result.deansList.label, 'Pending');
});

test('blank/unselected rows mixed with graded rows do not pull GPA to 0.0 or trigger floor fail', () => {
  const engine = loadEngine();
  const rows = [
    { id: '1', subject: 'CCPROG1', units: '3', grade: '4.0' },
    { id: '2', subject: 'GEMATMW', units: '3', grade: '3.5' },
    { id: '3', subject: 'GEPCOMM', units: '3', grade: '3.5' },
    { id: '4', subject: 'LCLSONE', units: '3', grade: '3.0' },
    { id: '5', subject: '', units: '3', grade: '' },
    { id: '6', subject: 'UNGRADED', units: '3', grade: '' },
  ];
  const result = engine.calculateTermGpa(rows);
  assert.equal(result.academicUnits, 12);
  assert.equal(result.gpaFormatted, '3.500');
  assert.equal(result.deansList.tier, 'first');
  assert.equal(result.deansList.criteria.floor.status, 'pass');
});

test('First Honors awarded for GPA >= 3.400, >= 12 academic units, no grade < 2.0, no failed non-acad', () => {
  const engine = loadEngine();
  const rows = [
    { id: '1', subject: 'CCPROG1', units: '3', grade: '4.0' },
    { id: '2', subject: 'GEMATMW', units: '3', grade: '3.5' },
    { id: '3', subject: 'GEPCOMM', units: '3', grade: '3.5' },
    { id: '4', subject: 'LCLSONE', units: '3', grade: '3.5' },
    { id: '5', subject: 'NSTP101', units: '0', grade: 'P' },
  ];
  const result = engine.calculateTermGpa(rows);
  assert.equal(result.gpaFormatted, '3.625');
  assert.equal(result.academicUnits, 12);
  assert.equal(result.nonAcademicPassed, 1);
  assert.equal(result.deansList.tier, 'first');
  assert.equal(result.deansList.label, 'First Honors');
  assert.equal(result.deansList.criteria.gpa.status, 'pass');
  assert.equal(result.deansList.criteria.units.status, 'pass');
  assert.equal(result.deansList.criteria.floor.status, 'pass');
  assert.equal(result.deansList.criteria.nonAcademic.status, 'pass');
});

test('Second Honors awarded for GPA 3.000 to 3.399 with >= 12 academic units and all grades >= 2.0', () => {
  const engine = loadEngine();
  const rows = [
    { id: '1', subject: 'SUB1', units: '3', grade: '3.5' },
    { id: '2', subject: 'SUB2', units: '3', grade: '3.0' },
    { id: '3', subject: 'SUB3', units: '3', grade: '3.0' },
    { id: '4', subject: 'SUB4', units: '3', grade: '3.0' },
  ];
  const result = engine.calculateTermGpa(rows);
  assert.equal(result.gpaFormatted, '3.125');
  assert.equal(result.deansList.tier, 'second');
  assert.equal(result.deansList.label, 'Second Honors');
});

test('boundary rounding handles 0.5-unit courses and exact threshold transitions', () => {
  const engine = loadEngine();
  // 10 * 3.5 + 2.5 * 3.0 = 42.5 / 12.5 = 3.400 exact -> First Honors
  const firstBoundary = engine.calculateTermGpa([
    { id: '1', subject: 'A', units: '5', grade: '3.5' },
    { id: '2', subject: 'B', units: '5', grade: '3.5' },
    { id: '3', subject: 'C', units: '2.5', grade: '3.0' },
  ]);
  assert.equal(firstBoundary.academicUnits, 12.5);
  assert.equal(firstBoundary.gpaFormatted, '3.400');
  assert.equal(firstBoundary.deansList.tier, 'first');

  // 3.3994 -> 3.399 -> Second Honors (test raw boundary through 10000-weighted vs fractional)
  // 9 * 3.5 + 3.5 * 3.0 = 42 / 12.5 = 3.360 -> Second Honors
  const secondBoundary = engine.calculateTermGpa([
    { id: '1', subject: 'A', units: '9', grade: '3.5' },
    { id: '2', subject: 'B', units: '3.5', grade: '3.0' },
  ]);
  assert.equal(secondBoundary.gpaFormatted, '3.360');
  assert.equal(secondBoundary.deansList.tier, 'second');

  // 2.999 -> Not Eligible: 3 * 3.5 + 9 * 2.5 = 33 / 12 = 2.750
  // Even closer: 3.5 * 1 + 3.0 * 11 = 36.5/12 = 3.042; 3.5*3 + 2.5*10 = 35.5/13 = 2.731
  // 4.0*1 + 3.0*5 + 2.5*6 = 34/12 = 2.833 -> Not Eligible
  const notEligible = engine.calculateTermGpa([
    { id: '1', subject: 'A', units: '3', grade: '3.5' },
    { id: '2', subject: 'B', units: '3', grade: '3.0' },
    { id: '3', subject: 'C', units: '6', grade: '2.5' },
  ]);
  assert.equal(notEligible.gpaFormatted, '2.875');
  assert.equal(notEligible.deansList.tier, 'ineligible');
});

test('high GPA with fewer than 12 academic units is Not Eligible', () => {
  const engine = loadEngine();
  const result = engine.calculateTermGpa([
    { id: '1', subject: 'A', units: '3', grade: '4.0' },
    { id: '2', subject: 'B', units: '3', grade: '3.5' },
    { id: '3', subject: 'C', units: '3', grade: '3.5' },
  ]);
  assert.equal(result.gpaFormatted, '3.667');
  assert.equal(result.academicUnits, 9);
  assert.equal(result.deansList.tier, 'ineligible');
  assert.equal(result.deansList.criteria.units.status, 'fail');
});

test('high GPA with >= 12 units and one grade below 2.0 is Not Eligible and names the subject', () => {
  const engine = loadEngine();
  const result = engine.calculateTermGpa([
    { id: '1', subject: 'CSMATH1', units: '3', grade: '4.0' },
    { id: '2', subject: 'CSMATH2', units: '3', grade: '4.0' },
    { id: '3', subject: 'CCPROG1', units: '3', grade: '4.0' },
    { id: '4', subject: 'CCPROG2', units: '3', grade: '4.0' },
    { id: '5', subject: 'GEWORLD', units: '3', grade: '1.5' },
  ]);
  assert.equal(result.gpaFormatted, '3.500');
  assert.equal(result.academicUnits, 15);
  assert.equal(result.deansList.tier, 'ineligible');
  assert.equal(result.deansList.criteria.floor.status, 'fail');
  assert.match(result.deansList.criteria.floor.detail, /GEWORLD/);
});

test('Withdrawn (W) and Non-academic (P/F) rows are excluded from GPA and academic units; F disqualifies Dean\'s List', () => {
  const engine = loadEngine();
  // Dropping from 12 to 9 academic units via W fails the 12-unit minimum
  const withdrawnDrop = engine.calculateTermGpa([
    { id: '1', subject: 'A', units: '3', grade: '4.0' },
    { id: '2', subject: 'B', units: '3', grade: '4.0' },
    { id: '3', subject: 'C', units: '3', grade: '4.0' },
    { id: '4', subject: 'DROPPED', units: '3', grade: 'W' },
    { id: '5', subject: 'NSTP101', units: '3', grade: 'P' },
  ]);
  assert.equal(withdrawnDrop.academicUnits, 9);
  assert.equal(withdrawnDrop.withdrawnCount, 1);
  assert.equal(withdrawnDrop.gpaFormatted, '4.000');
  assert.equal(withdrawnDrop.deansList.tier, 'ineligible');
  assert.equal(withdrawnDrop.deansList.criteria.units.status, 'fail');

  // Non-academic F disqualifies Dean's List even with 4.000 GPA and 12 academic units
  const nonAcadFail = engine.calculateTermGpa([
    { id: '1', subject: 'A', units: '3', grade: '4.0' },
    { id: '2', subject: 'B', units: '3', grade: '4.0' },
    { id: '3', subject: 'C', units: '3', grade: '4.0' },
    { id: '4', subject: 'D', units: '3', grade: '4.0' },
    { id: '5', subject: 'LASARE2', units: '2', grade: 'F' },
  ]);
  assert.equal(nonAcadFail.academicUnits, 12);
  assert.equal(nonAcadFail.gpaFormatted, '4.000');
  assert.equal(nonAcadFail.deansList.tier, 'ineligible');
  assert.equal(nonAcadFail.deansList.criteria.nonAcademic.status, 'fail');
  assert.match(nonAcadFail.deansList.criteria.nonAcademic.detail, /LASARE2/);
});

test('invalid unit values are ignored cleanly without NaN or Infinity', () => {
  const engine = loadEngine();
  const result = engine.calculateTermGpa([
    { id: '1', subject: 'GOOD', units: '3', grade: '3.5' },
    { id: '2', subject: 'NEG', units: '-3', grade: '4.0' },
    { id: '3', subject: 'HIGH', units: '20', grade: '4.0' },
    { id: '4', subject: 'TEXT', units: 'abc', grade: '4.0' },
  ]);
  assert.equal(result.academicUnits, 3);
  assert.equal(result.gpaFormatted, '3.500');
  assert.equal(result.invalidUnitCount, 3);
});

test('formatPlainTextSummary produces readable summary omitting blank rows', () => {
  const engine = loadEngine();
  const rows = [
    { id: '1', subject: 'CCPROG1', units: '3', grade: '4.0' },
    { id: '2', subject: 'NSTP101', units: '0', grade: 'P' },
    { id: '3', subject: '', units: '3', grade: '' },
  ];
  const result = engine.calculateTermGpa(rows);
  const summary = engine.formatPlainTextSummary(rows, result);
  assert.match(summary, /Term GPA: 4\.000/);
  assert.match(summary, /Dean's List: Not Eligible/);
  assert.match(summary, /Academic Units: 3/);
  assert.match(summary, /CCPROG1 — 3 units — 4\.0/);
  assert.match(summary, /NSTP101 — P \(Non-acad\)/);
  assert.doesNotMatch(summary, /Subject 3/);
});

test('loadRows and saveRows persist valid rows and fall back cleanly on corrupt or blocked storage', () => {
  const engine = loadEngine();
  const defaults = engine.createDefaultRows();
  assert.equal(defaults.length, 3);
  assert.equal(defaults[0].units, '3');
  assert.equal(defaults[0].grade, '');

  const memory = new Map();
  const goodStorage = {
    getItem: (k) => (memory.has(k) ? memory.get(k) : null),
    setItem: (k, v) => memory.set(k, v),
  };

  const sample = [
    { id: 'r1', subject: 'CCPROG1', units: '3', grade: '4.0' },
  ];
  assert.equal(engine.saveRows(goodStorage, sample), true);
  const restored = engine.loadRows(goodStorage);
  assert.equal(restored.length, 1);
  assert.equal(restored[0].subject, 'CCPROG1');

  const corruptStorage = {
    getItem: () => '{bad json',
    setItem: () => {},
  };
  assert.equal(engine.loadRows(corruptStorage).length, 3);

  const throwingStorage = {
    getItem: () => { throw new Error('SecurityError'); },
    setItem: () => { throw new Error('SecurityError'); },
  };
  assert.equal(engine.loadRows(throwingStorage).length, 3);
  assert.equal(engine.saveRows(throwingStorage, sample), false);
});

test('calculateTermGpa breakdown exposes empty state safely when 0 graded academic units', () => {
  const engine = loadEngine();
  const result = engine.calculateTermGpa(engine.createDefaultRows());
  assert.ok(result.breakdown, 'Expected breakdown object');
  assert.deepEqual(JSON.parse(JSON.stringify(result.breakdown.academicItems)), []);
  assert.deepEqual(JSON.parse(JSON.stringify(result.breakdown.excludedItems)), []);
  assert.equal(result.breakdown.rawQuotient, null);
  assert.equal(result.breakdown.fourDecimalFormatted, '—');
  assert.equal(result.breakdown.threeDecimalFormatted, '—');
  assert.equal(result.breakdown.lowestAcademicGrade, null);
  assert.ok(typeof result.breakdown.verdictExplanation === 'string' && result.breakdown.verdictExplanation.length > 0);
});

test('calculateTermGpa breakdown lists academic honor points and 4-to-3 rounding accurately', () => {
  const engine = loadEngine();
  const rows = [
    { id: '1', subject: 'CCPROG1', units: '3', grade: '4.0' },
    { id: '2', subject: 'GEMATMW', units: '3', grade: '3.5' },
    { id: '3', subject: 'GEPCOMM', units: '3', grade: '3.5' },
    { id: '4', subject: 'LCLSONE', units: '3', grade: '3.5' },
  ];
  const result = engine.calculateTermGpa(rows);
  assert.equal(result.breakdown.academicItems.length, 4);
  assert.deepEqual(JSON.parse(JSON.stringify(result.breakdown.academicItems[0])), {
    subject: 'CCPROG1',
    units: 3,
    unitsFormatted: '3',
    grade: '4.0',
    gradeValue: 4,
    honorPoints: 12,
    honorPointsFormatted: '12.00',
  });
  assert.equal(result.totalHonorPoints, 43.5);
  assert.equal(result.breakdown.fourDecimalFormatted, '3.6250');
  assert.equal(result.breakdown.threeDecimalFormatted, '3.625');
  assert.equal(result.breakdown.lowestAcademicGrade, 3.5);

  // Two-step rounding check: 50.5 / 15 = 3.366666... -> 3.3667 -> 3.367
  const roundingRows = [
    { id: 'a', subject: 'SUB1', units: '12', grade: '3.5' },
    { id: 'b', subject: 'SUB2', units: '2', grade: '3.0' },
    { id: 'c', subject: 'SUB3', units: '1', grade: '2.5' },
  ];
  const roundRes = engine.calculateTermGpa(roundingRows);
  assert.equal(roundRes.breakdown.fourDecimalFormatted, '3.3667');
  assert.equal(roundRes.breakdown.threeDecimalFormatted, '3.367');
  assert.equal(roundRes.breakdown.lowestAcademicGrade, 2.5);
});

test('calculateTermGpa breakdown classifies W, P, F, and invalid units into excludedItems and omits blank rows', () => {
  const engine = loadEngine();
  const rows = [
    { id: '1', subject: 'CCPROG1', units: '3', grade: '4.0' },
    { id: '2', subject: 'DROPPED', units: '3', grade: 'W' },
    { id: '3', subject: 'NSTP101', units: '0', grade: 'P' },
    { id: '4', subject: 'LASARE2', units: '1', grade: 'F' },
    { id: '5', subject: 'BADUNIT', units: '-2', grade: '3.5' },
    { id: '6', subject: '', units: '3', grade: '' },
  ];
  const result = engine.calculateTermGpa(rows);
  assert.equal(result.breakdown.academicItems.length, 1);
  assert.equal(result.breakdown.excludedItems.length, 4);
  assert.deepEqual(
    JSON.parse(JSON.stringify(result.breakdown.excludedItems.map((item) => [item.subject, item.reason]))),
    [
      ['DROPPED', 'Withdrawn'],
      ['NSTP101', 'Non-academic pass'],
      ['LASARE2', 'Non-academic fail'],
      ['BADUNIT', 'Invalid units'],
    ]
  );
});

test('buildReceiptModel formats items, fallbacks, custom termLabel, criteria, and deterministic barcode', () => {
  const engine = loadEngine();
  const rows = [
    { id: '1', subject: 'CCPROG1', units: '3', grade: '4.0' },
    { id: '2', subject: '', units: '3', grade: '3.5' },
    { id: '3', subject: 'NSTP101', units: '0', grade: 'P' },
    { id: '4', subject: 'GEETHIC', units: '3', grade: 'W' },
    { id: '5', subject: '', units: '3', grade: '' },
  ];
  const result = engine.calculateTermGpa(rows);
  const generatedAt = new Date(2026, 11, 14, 23, 15, 0);
  const receipt = engine.buildReceiptModel(rows, result, {
    termLabel: '  Term 1, AY 2026-2027  ',
    generatedAt,
  });

  assert.equal(receipt.termLabel, 'Term 1, AY 2026-2027');
  assert.match(receipt.timestampText, /DEC 14, 2026/);
  assert.ok(typeof receipt.receiptNumber === 'string' && receipt.receiptNumber.startsWith('DLSU-'));
  assert.equal(receipt.items.length, 4);
  assert.equal(receipt.items[0].ptsText, '12.00');
  assert.equal(receipt.items[1].subject, 'Subject 2');
  assert.equal(receipt.items[2].ptsText, 'PASS');
  assert.equal(receipt.items[3].ptsText, 'WDRN');
  assert.equal(receipt.academicUnitsFormatted, '6');
  assert.equal(receipt.gpaFormatted, '3.750');
  assert.equal(receipt.stampTier, 'ineligible');
  assert.equal(receipt.criteriaLines.length, 4);
  assert.ok(Array.isArray(receipt.barcodeBars) && receipt.barcodeBars.length >= 48);
  assert.ok(receipt.barcodeBars.every((b) => b === 0 || b === 1));

  // Deterministic across calls with same inputs
  const receiptAgain = engine.buildReceiptModel(rows, result, {
    termLabel: 'Term 1, AY 2026-2027',
    generatedAt,
  });
  assert.deepEqual(receiptAgain.barcodeBars, receipt.barcodeBars);
});

test('getGaugePercent maps 0.0-4.0 GPA to 0-100 and clamps out-of-range or null safely', () => {
  const engine = loadEngine();
  assert.equal(engine.getGaugePercent(null), 0);
  assert.equal(engine.getGaugePercent(undefined), 0);
  assert.equal(engine.getGaugePercent(Number.NaN), 0);
  assert.equal(engine.getGaugePercent(0), 0);
  assert.equal(engine.getGaugePercent(2.0), 50);
  assert.equal(engine.getGaugePercent(3.0), 75);
  assert.equal(engine.getGaugePercent(3.4), 85);
  assert.equal(engine.getGaugePercent(4.0), 100);
  assert.equal(engine.getGaugePercent(-0.5), 0);
  assert.equal(engine.getGaugePercent(4.5), 100);
});

test('parseArchersHubText parses ArchersHub ERP and My.LaSalle grade table rows accurately', () => {
  const engine = loadEngine();
  const sample = `
    Archer's Hub - View Grades
    Term 1, AY 2026-2027
    Course Code   Course Description                Section  Units  Grade  Remarks
    1  CCPROG1    Computer Programming 1            S12      3.00   4.0    PASSED
    2  CSMATH1    Differential Calculus             S11      3.0    3.5    PASSED
    3  LBYEC72    Computer Fundamentals Lab         EA1      1.0    3.0    PASSED
    4  GEETHIC    Ethics                            Y04      3      2.5    PASSED
    5  NSTP101    National Service Training 1       N02      (3.0)  P      PASSED
    6  LASARE1    Lasallian Recollection 1          L01      0.0    F      FAILED
    7  GEWORLD    The Contemporary World            G03      3.0    W      WITHDRAWN
    Term GPA: 3.400   Total Units: 10.0
  `;

  const parsed = engine.parseArchersHubText(sample);
  assert.equal(parsed.length, 7);
  assert.deepEqual(
    JSON.parse(JSON.stringify(parsed.map(({ subject, units, grade }) => ({ subject, units, grade })))),
    [
      { subject: 'CCPROG1', units: '3', grade: '4.0' },
      { subject: 'CSMATH1', units: '3', grade: '3.5' },
      { subject: 'LBYEC72', units: '1', grade: '3.0' },
      { subject: 'GEETHIC', units: '3', grade: '2.5' },
      { subject: 'NSTP101', units: '0', grade: 'P' },
      { subject: 'LASARE1', units: '0', grade: 'F' },
      { subject: 'GEWORLD', units: '3', grade: 'W' },
    ]
  );
});

test('parseArchersHubText handles OCR quirks (comma decimals, O-for-0, wrapped lines) and ignores headers/totals', () => {
  const engine = loadEngine();
  const noisyOcr = `
    DE LA SALLE UNIVERSITY
    COURSE CODE | UNITS | GRADE
    CCPROG2
    Introduction to C Programming
    S14   3,0   3.O
    STT101A   Elementary Statistics   3.00   3,50
    PE1CRDO   Physical Fitness   2.0   4.O
    MTH101A   Foundation Math   5   2.00
    Term GPA 3.250
    Total Academic Units 13.0
  `;

  const parsed = engine.parseArchersHubText(noisyOcr);
  assert.equal(parsed.length, 4);
  assert.deepEqual(
    JSON.parse(JSON.stringify(parsed.map(({ subject, units, grade }) => ({ subject, units, grade })))),
    [
      { subject: 'CCPROG2', units: '3', grade: '3.0' },
      { subject: 'STT101A', units: '3', grade: '3.5' },
      { subject: 'PE1CRDO', units: '2', grade: '4.0' },
      { subject: 'MTH101A', units: '5', grade: '2.0' },
    ]
  );
});

test('parseArchersHubText deduplicates identical codes and returns empty array for blank or non-grade text', () => {
  const engine = loadEngine();
  assert.deepEqual(JSON.parse(JSON.stringify(engine.parseArchersHubText(''))), []);
  assert.deepEqual(JSON.parse(JSON.stringify(engine.parseArchersHubText('Hello world\nNo courses here'))), []);

  const dup = engine.parseArchersHubText(`
    CCPROG1   S11   3.0   4.0
    CCPROG1   S11   3.0   4.0
    GEMATMW   S12   3.0   3.5
  `);
  assert.equal(dup.length, 2);
  assert.equal(dup[0].subject, 'CCPROG1');
  assert.equal(dup[1].subject, 'GEMATMW');
});

test('parseArchersHubText handles real ArchersHub CODE-TITLE format, pill-bordered grades, and exact SGPA 3.029', () => {
  const engine = loadEngine();
  const realArchersHub = `
    *Academic Session
    AY 2026-2027 Term 1 - Trimester 7
    Registered Credits : 17   Earn Credits : 17   CGPA : 2.320   SGPA : 3.029
    Course                                         Credits   Overall Grade
    CCINFOM-INFORMATION MANAGEMENT                 3.00      (4.00)
    ISENTAR-ENTERPRISE ARCHITECTURE                3.00      C3.00)
    [SOPRES-INTRODUCTION TO OPERATIONS RESEARCH    3.00      2.50)
    [SSYSAD-SYSTEMS ADMINISTRATION                 3.00      (2.00
    PE2FTEX-FUNCTIONAL EXERCISE                    2.00      4.00
    SOLLDTI-DIGITAL TRANSFORMATION FOR EXECUTIVE   3.00      3.00
  `;

  const parsed = engine.parseArchersHubText(realArchersHub);
  assert.equal(parsed.length, 6);
  assert.deepEqual(
    JSON.parse(JSON.stringify(parsed.map(({ subject, units, grade }) => ({ subject, units, grade })))),
    [
      { subject: 'CCINFOM', units: '3', grade: '4.0' },
      { subject: 'ISENTAR', units: '3', grade: '3.0' },
      { subject: 'ISOPRES', units: '3', grade: '2.5' },
      { subject: 'ISSYSAD', units: '3', grade: '2.0' },
      { subject: 'PE2FTEX', units: '2', grade: '4.0' },
      { subject: 'SOLLDT1', units: '3', grade: '3.0' },
    ]
  );

  // Verify the parsed rows reproduce the screenshot's exact SGPA (3.029) & Second Honors
  const calc = engine.calculateTermGpa(parsed.map((r, i) => ({ id: String(i), ...r })));
  assert.equal(calc.academicUnits, 17);
  assert.equal(calc.gpaFormatted, '3.029');
  assert.equal(calc.deansList.tier, 'second');

  // Verify term label and SGPA/credits cross-check extraction
  assert.equal(engine.extractTermLabelFromText(realArchersHub), 'AY 2026-2027 Term 1 - Trimester 7');
  assert.deepEqual(
    JSON.parse(JSON.stringify(engine.extractExpectedSummaryFromText(realArchersHub))),
    { sgpa: '3.029', credits: 17 }
  );
});

test('parseArchersHubText pairs column-split OCR output and reconstructOcrRowsFromWords aligns wide tables by Y-coordinate', () => {
  const engine = loadEngine();

  // Case 1: Wide table reconstructed from word bounding boxes
  const words = [
    { text: 'CCINFOM-INFORMATION', bbox: { x0: 20, y0: 200, x1: 220, y1: 218 } },
    { text: 'MANAGEMENT', bbox: { x0: 226, y0: 200, x1: 340, y1: 218 } },
    { text: '3.00', bbox: { x0: 920, y0: 201, x1: 960, y1: 217 } },
    { text: '(4.00)', bbox: { x0: 1120, y0: 199, x1: 1170, y1: 219 } },
    { text: 'PE2FTEX-FUNCTIONAL', bbox: { x0: 20, y0: 260, x1: 210, y1: 278 } },
    { text: 'EXERCISE', bbox: { x0: 216, y0: 260, x1: 295, y1: 278 } },
    { text: '2.00', bbox: { x0: 920, y0: 262, x1: 960, y1: 277 } },
    { text: '4.00', bbox: { x0: 1122, y0: 260, x1: 1168, y1: 278 } },
  ];
  const reconstructed = engine.reconstructOcrRowsFromWords(words);
  const fromWords = engine.parseArchersHubText(reconstructed);
  assert.equal(fromWords.length, 2);
  assert.deepEqual(
    JSON.parse(JSON.stringify(fromWords.map(({ subject, units, grade }) => ({ subject, units, grade })))),
    [
      { subject: 'CCINFOM', units: '3', grade: '4.0' },
      { subject: 'PE2FTEX', units: '2', grade: '4.0' },
    ]
  );

  // Case 2: Column-split raw text fallback (courses block then credits/grades block)
  const columnSplit = `
    Course
    CCINFOM-INFORMATION MANAGEMENT
    ISENTAR-ENTERPRISE ARCHITECTURE
    PE2FTEX-FUNCTIONAL EXERCISE

    Credits   Overall Grade
    3.00      4.00
    3.00      3.00
    2.00      4.00
  `;
  const fromSplit = engine.parseArchersHubText(columnSplit);
  assert.equal(fromSplit.length, 3);
  assert.deepEqual(
    JSON.parse(JSON.stringify(fromSplit.map(({ subject, units, grade }) => ({ subject, units, grade })))),
    [
      { subject: 'CCINFOM', units: '3', grade: '4.0' },
      { subject: 'ISENTAR', units: '3', grade: '3.0' },
      { subject: 'PE2FTEX', units: '2', grade: '4.0' },
    ]
  );
});

test('parseArchersHubText fixes 2-decimal O-for-0, colon/spaced decimals, O-in-digit codes, and extra pill borders', () => {
  const engine = loadEngine();
  const noisyBrowserOcr = `
    CCINFOM-INFORMATION MANAGEMENT   3.OO   ©4.OO
    ISENTAR-ENTERPRISE ARCHITECTURE  3:00   G3.5O
    CSMATH1-DIFFERENTIAL CALCULUS    3.00   Q3 . 00
    GEDANCE-RHYTHMIC ACTIVITIES      2.00   2;50
    GEWORLD-CONTEMPORARY WORLD       3.00   I.5O
    NSTP1O1-CIVIC WELFARE TRAINING   0.00   P
    SAS3OOO-STUDENT AFFAIRS SEMINAR  0.00   P
    PHYSELE-ELECTIVE PHYSICS         3.00   O.00
  `;

  const parsed = engine.parseArchersHubText(noisyBrowserOcr);
  assert.deepEqual(
    JSON.parse(JSON.stringify(parsed.map(({ subject, units, grade }) => ({ subject, units, grade })))),
    [
      { subject: 'CCINFOM', units: '3', grade: '4.0' },
      { subject: 'ISENTAR', units: '3', grade: '3.5' },
      { subject: 'CSMATH1', units: '3', grade: '3.0' },
      { subject: 'GEDANCE', units: '2', grade: '2.5' },
      { subject: 'GEWORLD', units: '3', grade: '1.5' },
      { subject: 'NSTP101', units: '0', grade: 'P' },
      { subject: 'SAS3000', units: '0', grade: 'P' },
      { subject: 'PHYSELE', units: '3', grade: '0.0' },
    ]
  );
});

test('pickBestOcrResult prefers exact SGPA and credits match across multi-pass browser OCR candidates', () => {
  const engine = loadEngine();
  const expected = { sgpa: '3.029', credits: 17 };

  const pass1WrongGrade = {
    label: 'pass1',
    rawText: 'pass 1 text',
    rows: [
      { subject: 'CCINFOM', units: '3', grade: '4.0', needsReview: false },
      { subject: 'ISENTAR', units: '3', grade: '3.5', needsReview: false }, // misread 3.0 as 3.5 -> SGPA 3.118
      { subject: 'ISOPRES', units: '3', grade: '2.5', needsReview: false },
      { subject: 'ISSYSAD', units: '3', grade: '2.0', needsReview: false },
      { subject: 'PE2FTEX', units: '2', grade: '4.0', needsReview: false },
      { subject: 'SOLLDT1', units: '3', grade: '3.0', needsReview: false },
    ],
  };

  const pass2Exact = {
    label: 'pass2',
    rawText: 'pass 2 text',
    rows: [
      { subject: 'CCINFOM', units: '3', grade: '4.0', needsReview: false },
      { subject: 'ISENTAR', units: '3', grade: '3.0', needsReview: false }, // exact -> SGPA 3.029
      { subject: 'ISOPRES', units: '3', grade: '2.5', needsReview: false },
      { subject: 'ISSYSAD', units: '3', grade: '2.0', needsReview: false },
      { subject: 'PE2FTEX', units: '2', grade: '4.0', needsReview: false },
      { subject: 'SOLLDT1', units: '3', grade: '3.0', needsReview: false },
    ],
  };

  const winner = engine.pickBestOcrResult([pass1WrongGrade, pass2Exact], expected);
  assert.equal(winner.label, 'pass2');
  assert.equal(winner.exactMatch, true);

  // Without an expected summary, prefer more clean rows over fewer or review-flagged rows
  const sparse = {
    label: 'sparse',
    rawText: '',
    rows: [{ subject: 'CCINFOM', units: '3', grade: '4.0', needsReview: true }],
  };
  const richer = {
    label: 'richer',
    rawText: '',
    rows: [
      { subject: 'CCINFOM', units: '3', grade: '4.0', needsReview: false },
      { subject: 'ISENTAR', units: '3', grade: '3.0', needsReview: false },
    ],
  };
  const noSummaryWinner = engine.pickBestOcrResult([sparse, richer], { sgpa: null, credits: null });
  assert.equal(noSummaryWinner.label, 'richer');
});

test('mergeOcrRowSets recovers missing courses from secondary pass and replaces review-flagged rows', () => {
  const engine = loadEngine();
  const primary = [
    { subject: 'CCINFOM', units: '3', grade: '4.0', needsReview: false },
    { subject: 'ISENTAR', units: '3', grade: '3.0', needsReview: true },
  ];
  const secondary = [
    { subject: 'ISENTAR', units: '3', grade: '3.0', needsReview: false },
    { subject: 'PE2FTEX', units: '2', grade: '4.0', needsReview: false },
  ];

  const merged = engine.mergeOcrRowSets(primary, secondary);
  assert.deepEqual(
    JSON.parse(JSON.stringify(merged)),
    [
      { subject: 'CCINFOM', units: '3', grade: '4.0', needsReview: false },
      { subject: 'ISENTAR', units: '3', grade: '3.0', needsReview: false },
      { subject: 'PE2FTEX', units: '2', grade: '4.0', needsReview: false },
    ]
  );
});


