// node --test jobx/web/test
import { test } from "node:test";
import assert from "node:assert/strict";
import { grossToNet, incomeTax, netRange, pvEmployeeRate, settingsHash, YEARS } from "../public/lib/tax.mjs";
import { nextStatus, isValidTransition } from "../public/lib/status.mjs";
import { applyFilters, sortJobs, paginate, activeFilterCount, toggleSort, toCSV, DEFAULT_FILTERS } from "../public/lib/filters.mjs";

// ---------------------------------------------------------------- salary calculator
test("tariff: no tax up to the basic allowance, continuous at zone borders", () => {
  assert.equal(incomeTax(12096, 1, 2025), 0);
  assert.equal(incomeTax(12348, 1, 2026), 0);
  assert.ok(incomeTax(12349 + 100, 1, 2026) > 0);
  for (const year of [2025, 2026]) {
    const T = YEARS[year].tariff;
    for (const border of year === 2025 ? [17443, 68480, 277825] : [17799, 69878, 277825]) {
      assert.ok(Math.abs(T(border) - T(border + 1)) < 1, `${year} continuity at ${border}`);
    }
  }
});

test("tariff: known values of § 32a EStG", () => {
  // 2025: zvE 46,764 → 9,561 € (zone 3); 2026: zvE 100,000 → 0.42·x − 11,135.63
  assert.equal(incomeTax(46764, 1, 2025), 9561);
  assert.equal(incomeTax(100000, 1, 2026), Math.floor(42000 - 11135.63));
  assert.equal(incomeTax(300000, 1, 2026), Math.floor(135000 - 19470.38));
});

test("Steuerklasse III uses splitting, V is higher than I, VI has no allowances", () => {
  const z = 50000;
  assert.equal(incomeTax(z, 3, 2026), Math.floor(2 * YEARS[2026].tariff(25000)), "PAP: multiply by 2, then round down");
  assert.ok(incomeTax(z, 5, 2026) > incomeTax(z, 1, 2026));
  assert.ok(grossToNet(40000, { steuerklasse: 6 }).lohnsteuer > grossToNet(40000, { steuerklasse: 1 }).lohnsteuer);
});

test("2025 reference case: 60,000 € gross, class I, 2.5 % Zusatzbeitrag, childless, no church", () => {
  const r = grossToNet(60000, { tax_year: 2025, steuerklasse: 1, kv_zusatz: 2.5, age: 30, children: 0, bundesland: "RP" });
  // social: RV 5,580 + AV 780 + KV 5,130 + PV 1,440 = 12,930
  assert.equal(r.social.total, 12930);
  assert.equal(r.lohnsteuer, 9561);
  assert.equal(r.soli, 0);
  assert.equal(r.netMonthly, 3125.75);
});

test("Soli: zero below the Freigrenze, phased in above it, full 5.5 % far above", () => {
  assert.equal(grossToNet(70000).soli, 0);
  const mid = grossToNet(120000);
  assert.ok(mid.soli > 0 && mid.soli < mid.lohnsteuer * 0.055);
  const high = grossToNet(400000);
  assert.ok(Math.abs(high.soli - high.lohnsteuer * 0.055) < 1);
});

test("church tax: 8 % in Bayern and Baden-Württemberg, 9 % elsewhere", () => {
  const by = grossToNet(60000, { church: true, bundesland: "BY" });
  const nw = grossToNet(60000, { church: true, bundesland: "NW" });
  assert.ok(Math.abs(by.kirchensteuer - by.lohnsteuer * 0.08) < 0.01);
  assert.ok(Math.abs(nw.kirchensteuer - nw.lohnsteuer * 0.09) < 0.01);
  assert.equal(grossToNet(60000, { church: false }).kirchensteuer, 0);
});

test("social insurance is capped at the contribution ceilings", () => {
  const a = grossToNet(200000).social, b = grossToNet(300000).social;
  assert.equal(a.total, b.total);
  assert.equal(a.rv, Math.round(YEARS[2026].bbgRv * 0.093 * 100) / 100);
});

test("Pflegeversicherung: childless surcharge from 23, child discount from the 2nd child, Sachsen", () => {
  assert.equal(pvEmployeeRate({ age: 22, children: 0, bundesland: "RP" }), 0.018);
  assert.ok(Math.abs(pvEmployeeRate({ age: 30, children: 0, bundesland: "RP" }) - 0.024) < 1e-9);
  assert.equal(pvEmployeeRate({ age: 30, children: 1, bundesland: "RP" }), 0.018);
  assert.ok(Math.abs(pvEmployeeRate({ age: 30, children: 3, bundesland: "RP" }) - 0.013) < 1e-9);
  assert.ok(Math.abs(pvEmployeeRate({ age: 30, children: 1, bundesland: "SN" }) - 0.023) < 1e-9);
});

test("private health insurance replaces statutory KV/PV contributions", () => {
  const gkv = grossToNet(90000, { kv_type: "gkv" });
  const pkv = grossToNet(90000, { kv_type: "pkv", pkv_premium: 700 });
  assert.equal(pkv.social.pv, 0);
  assert.equal(pkv.social.kv, 700 * 12 / 2);
  assert.notEqual(gkv.net, pkv.net);
});

test("netRange never invents values", () => {
  assert.deepEqual(netRange(null, null, {}), { min: null, max: null });
  const r = netRange(50000, null, {});
  assert.ok(r.min > 0);
  assert.equal(r.max, null);
  assert.notEqual(settingsHash({ steuerklasse: 1 }), settingsHash({ steuerklasse: 3 }));
});

// ---------------------------------------------------------------- status
test("three-state checkbox cycles none → selected → applied → none", () => {
  assert.equal(nextStatus(0), 1);
  assert.equal(nextStatus(1), 2);
  assert.equal(nextStatus(2), 0);
  assert.ok(isValidTransition(0, 1) && isValidTransition(1, 2) && isValidTransition(2, 0));
  assert.ok(!isValidTransition(0, 2) && !isValidTransition(1, 0) && !isValidTransition(2, 1));
  assert.throws(() => nextStatus(5));
});

// ---------------------------------------------------------------- filters
const now = Date.parse("2026-12-05T12:00:00Z");
const day = (n) => new Date(now - n * 86400000).toISOString();
const JOBS = [
  { id: 1, title: "Senior Backend Engineer", company: "DocuWare", location: "Merzig", platform: "stepstone", platforms: ["stepstone", "linkedin"], status: 0, ignored: false, archived: false, is_repost: false, seen_at: null, salary_min: 70000, salary_max: 85000, net_month_min: 3500, experience_years: 5, languages: [{ lang: "en", level: "C1" }], employment_type: "full_time", workplace: "hybrid", published_at: day(3), created_at: day(1) },
  { id: 2, title: "Softwareentwickler (m/w/d)", company: "SoftExpress GmbH", location: "Greimerath", platform: "stepstone", status: 1, ignored: false, archived: false, is_repost: true, seen_at: day(0), salary_min: null, salary_max: null, experience_years: null, languages: [{ lang: "de", level: null }], employment_type: "full_time", workplace: null, published_at: null, created_at: day(10) },
  { id: 3, title: "AI Engineer", company: "Deuba", location: "Trier", platform: "kleinanzeigen", status: 2, ignored: false, archived: false, is_repost: false, seen_at: day(2), salary_min: 50000, salary_max: null, experience_years: 2, languages: [], employment_type: "part_time", workplace: "remote", published_at: day(20), created_at: day(5), notes: "Interview Montag" },
  { id: 4, title: "Data Analyst", company: "IONOS", location: "Köln", platform: "indeed", status: 0, ignored: true, archived: false, is_repost: false, seen_at: null, created_at: day(2), languages: [] },
  { id: 5, title: "Old job", company: "X", location: "Trier", platform: "linkedin", status: 0, ignored: false, archived: true, is_repost: false, seen_at: null, created_at: day(40), languages: [] },
];
const ids = (rows) => rows.map((r) => r.id);
const F = (o) => ({ ...DEFAULT_FILTERS, ...o });

test("views", () => {
  assert.deepEqual(ids(applyFilters(JOBS, F({ view: "all" }), now)), [1, 2, 3]);
  assert.deepEqual(ids(applyFilters(JOBS, F({ view: "new" }), now)), [1]);
  assert.deepEqual(ids(applyFilters(JOBS, F({ view: "selected" }), now)), [2]);
  assert.deepEqual(ids(applyFilters(JOBS, F({ view: "not_applied" }), now)), [1, 2]);
  assert.deepEqual(ids(applyFilters(JOBS, F({ view: "applied" }), now)), [3]);
  assert.deepEqual(ids(applyFilters(JOBS, F({ view: "ignored" }), now)), [4]);
  assert.deepEqual(ids(applyFilters(JOBS, F({ view: "reposted" }), now)), [2]);
  assert.deepEqual(ids(applyFilters(JOBS, F({ view: "archived" }), now)), [5]);
});

test("combined filters", () => {
  assert.deepEqual(ids(applyFilters(JOBS, F({ q: "softexpress" }), now)), [2]);
  assert.deepEqual(ids(applyFilters(JOBS, F({ q: "interview" }), now)), [3], "search includes notes");
  assert.deepEqual(ids(applyFilters(JOBS, F({ location: "trier" }), now)), [3]);
  assert.deepEqual(ids(applyFilters(JOBS, F({ platforms: ["linkedin"] }), now)), [1], "secondary sources count");
  assert.deepEqual(ids(applyFilters(JOBS, F({ salaryMin: 60000 }), now)), [1]);
  assert.deepEqual(ids(applyFilters(JOBS, F({ salaryMin: 40000, salaryMax: 55000 }), now)), [3]);
  assert.deepEqual(ids(applyFilters(JOBS, F({ expMax: 3 }), now)), [2, 3], "unknown experience stays visible");
  assert.deepEqual(ids(applyFilters(JOBS, F({ language: "de" }), now)), [2]);
  assert.deepEqual(ids(applyFilters(JOBS, F({ employment: ["part_time"] }), now)), [3]);
  assert.deepEqual(ids(applyFilters(JOBS, F({ workplace: ["remote", "hybrid"] }), now)), [1, 3]);
  assert.deepEqual(ids(applyFilters(JOBS, F({ publishedDays: 7 }), now)), [1], "missing publication date is not replaced");
  assert.deepEqual(ids(applyFilters(JOBS, F({ addedDays: 3 }), now)), [1]);
  assert.deepEqual(ids(applyFilters(JOBS, F({ company: "docu", workplace: ["hybrid"], salaryMin: 80000 }), now)), [1]);
});

test("sorting: both directions, missing values last", () => {
  const rows = applyFilters(JOBS, F({}), now);
  assert.deepEqual(ids(sortJobs(rows, { key: "salary", dir: "desc" })), [1, 3, 2]);
  assert.deepEqual(ids(sortJobs(rows, { key: "salary", dir: "asc" })), [3, 1, 2]);
  assert.deepEqual(ids(sortJobs(rows, { key: "title", dir: "asc" })), [3, 1, 2]);
  assert.deepEqual(ids(sortJobs(rows, { key: "published_at", dir: "desc" })), [1, 3, 2]);
  assert.deepEqual(ids(sortJobs(rows, { key: "published_at", dir: "asc" })), [3, 1, 2]);
  assert.deepEqual(toggleSort({ key: "title", dir: "asc" }, "title"), { key: "title", dir: "desc" });
  assert.deepEqual(toggleSort({ key: "title", dir: "asc" }, "salary"), { key: "salary", dir: "desc" });
});

test("pagination and filter indicator", () => {
  const p = paginate(Array.from({ length: 120 }, (_, i) => i), 3, 50);
  assert.equal(p.pages, 3);
  assert.equal(p.rows.length, 20);
  assert.equal(paginate([], 4).page, 1);
  assert.equal(activeFilterCount(F({})), 0);
  assert.equal(activeFilterCount(F({ q: "x", platforms: ["indeed"], salaryMin: 1, salaryMax: 2 })), 3);
});

test("CSV export escapes quotes, commas and newlines", () => {
  const csv = toCSV([{ id: 1, status: 2, title: 'Dev, "Senior"', notes: "a\nb", languages: [{ lang: "de", level: "C1" }] }]);
  assert.ok(csv.startsWith("﻿id,status,title"));
  assert.ok(csv.includes('"Dev, ""Senior"""'));
  assert.ok(csv.includes('"a\nb"'));
  assert.ok(csv.includes("de (C1)"));
});
