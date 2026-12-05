// Rule-based German gross → net estimate (Lohnsteuer, Solidaritätszuschlag, Kirchensteuer and the
// employee share of social insurance) for tax years 2025 and 2026. No external services.
//
// Sources: § 32a EStG (tariff as amended by the Steuerfortentwicklungsgesetz 2024), § 3 SolZG,
// § 39b EStG (Steuerklassen V/VI), the BMF "Programmablaufplan für die maschinelle Berechnung der
// Lohnsteuer" (structure of the Vorsorgepauschale) and the Sozialversicherungs-Rechengrößen-
// verordnungen 2025/2026. The result is an ESTIMATE: the official PAP rounds per payroll period and
// knows details this model leaves out (Midijob/Übergangsbereich, Altersentlastungsbetrag,
// Freibeträge on the tax card, exact PKV base tariff share). Expect deviations of a few euros.
// Assumptions: 12 equal monthly payments, children counted are under 25, no other income.

export const YEARS = {
  2025: {
    tariff: (x) =>
      x <= 12096 ? 0
      : x <= 17443 ? (932.3 * ((x - 12096) / 1e4) + 1400) * ((x - 12096) / 1e4)
      : x <= 68480 ? (176.64 * ((x - 17443) / 1e4) + 2397) * ((x - 17443) / 1e4) + 1015.13
      : x <= 277825 ? 0.42 * x - 10911.92
      : 0.45 * x - 19246.67,
    soliFreigrenze: 19950, // per person; doubled for Steuerklasse III (splitting)
    kinderfreibetrag: 9600, // per child, both parents (6,672 + 2,928)
    w: [13785, 34240, 222260], // W1STKL5..W3STKL5
    bbgRv: 96600, bbgKv: 66150, avgZusatz: 2.5,
    mindestVorsorge: true, // 12 % Mindestvorsorgepauschale (abolished from 2026)
  },
  2026: {
    tariff: (x) =>
      x <= 12348 ? 0
      : x <= 17799 ? (914.51 * ((x - 12348) / 1e4) + 1400) * ((x - 12348) / 1e4)
      : x <= 69878 ? (173.1 * ((x - 17799) / 1e4) + 2397) * ((x - 17799) / 1e4) + 1034.87
      : x <= 277825 ? 0.42 * x - 11135.63
      : 0.45 * x - 19470.38,
    soliFreigrenze: 20350,
    kinderfreibetrag: 9756, // 6,828 + 2,928
    w: [14071, 34939, 222260],
    bbgRv: 101400, bbgKv: 69750, avgZusatz: 2.9,
    mindestVorsorge: false,
  },
};

export const BUNDESLAENDER = {
  BW: "Baden-Württemberg", BY: "Bayern", BE: "Berlin", BB: "Brandenburg", HB: "Bremen", HH: "Hamburg", HE: "Hessen",
  MV: "Mecklenburg-Vorpommern", NI: "Niedersachsen", NW: "Nordrhein-Westfalen", RP: "Rheinland-Pfalz", SL: "Saarland",
  SN: "Sachsen", ST: "Sachsen-Anhalt", SH: "Schleswig-Holstein", TH: "Thüringen",
};

const RATES = { rv: 0.186, av: 0.026, kv: 0.146, kvReduced: 0.14, pv: 0.036, pvChildless: 0.006, pvChildDiscount: 0.0025, pvSachsenExtra: 0.005 };
const ANP = 1230; // Arbeitnehmer-Pauschbetrag
const SAP = 36; // Sonderausgaben-Pauschbetrag
const ENTLASTUNG = 4260; // Alleinerziehende (Steuerklasse II), + 240 per further child

export const DEFAULT_SETTINGS = {
  tax_year: 2026, steuerklasse: 1, bundesland: "RP", church: false, kv_type: "gkv", kv_zusatz: 2.9,
  pkv_premium: 0, age: 30, children: 0, rv_insured: true, av_insured: true,
};

const floor = Math.floor;
const round2 = (n) => Math.round(n * 100) / 100;

/** Income tax for a taxable income zvE in the given Steuerklasse (annual, whole euros). */
export function incomeTax(zvE, klasse, year) {
  const Y = YEARS[year];
  const x = Math.max(0, floor(zvE));
  if (klasse === 3) return floor(2 * Y.tariff(floor(x / 2)));
  if (klasse === 5 || klasse === 6) return taxKlasse56(x, Y);
  return floor(Y.tariff(x));
}

// § 39b Abs. 2 Satz 7 EStG, as in the PAP (MST5_6 / UP5_6)
function taxKlasse56(zzx, Y) {
  const [W1, W2, W3] = Y.w;
  const up56 = (zx) => {
    const st1 = floor(Y.tariff(floor(zx * 1.25)));
    const st2 = floor(Y.tariff(floor(zx * 0.75)));
    return Math.max((st1 - st2) * 2, floor(zx * 0.14));
  };
  if (zzx > W2) {
    let st = up56(W2);
    if (zzx > W3) return floor(st + (W3 - W2) * 0.42 + (zzx - W3) * 0.45);
    return floor(st + (zzx - W2) * 0.42);
  }
  const st = up56(zzx);
  if (zzx > W1) {
    const hoch = floor(up56(W1) + (zzx - W1) * 0.42);
    return Math.min(hoch, st);
  }
  return st;
}

/** Employee social insurance contributions for an annual gross salary. */
export function socialContributions(gross, s, Y) {
  const rvBase = Math.min(gross, Y.bbgRv);
  const kvBase = Math.min(gross, Y.bbgKv);
  const rv = s.rv_insured ? rvBase * RATES.rv / 2 : 0;
  const av = s.av_insured ? rvBase * RATES.av / 2 : 0;
  let kv = 0, pv = 0, kvForVsp = 0, pvRate = 0;
  if (s.kv_type === "pkv") {
    // employer subsidy: half the premium, capped at half of the statutory maximum (general rate + average Zusatz)
    const premium = (Number(s.pkv_premium) || 0) * 12;
    const maxSubsidy = Y.bbgKv * ((RATES.kv + Y.avgZusatz / 100) / 2 + RATES.pv / 2);
    const subsidy = Math.min(premium / 2, maxSubsidy);
    kv = premium - subsidy;
    kvForVsp = kv; // approximation: whole premium treated as basic cover
  } else {
    const zusatz = (Number(s.kv_zusatz) || 0) / 100;
    kv = kvBase * (RATES.kv + zusatz) / 2;
    pvRate = pvEmployeeRate(s);
    pv = kvBase * pvRate;
    kvForVsp = kvBase * (RATES.kvReduced + zusatz) / 2 + pv;
  }
  return { rv, av, kv, pv, total: rv + av + kv + pv, kvForVsp, pvRate };
}

export function pvEmployeeRate(s) {
  let rate = RATES.pv / 2;
  if (s.bundesland === "SN") rate += RATES.pvSachsenExtra;
  const children = Number(s.children) || 0;
  if (children === 0 && (Number(s.age) || 0) >= 23) rate += RATES.pvChildless;
  if (children >= 2) rate -= RATES.pvChildDiscount * Math.min(children - 1, 4);
  return rate;
}

/** Vorsorgepauschale (§ 39b Abs. 4 EStG) as used for the Lohnsteuer. */
function vorsorgepauschale(gross, s, Y, sv) {
  const rvPart = s.rv_insured ? Math.min(gross, Y.bbgRv) * RATES.rv / 2 : 0;
  let kvPart = sv.kvForVsp;
  if (Y.mindestVorsorge && s.kv_type !== "pkv") {
    const min = Math.min(gross * 0.12, s.steuerklasse === 3 ? 3000 : 1900);
    kvPart = Math.max(kvPart, min);
  }
  return Math.ceil(rvPart + kvPart);
}

/**
 * Full annual estimate. Returns { gross, lohnsteuer, soli, kirchensteuer, social, net, netMonthly, ... }.
 * Nothing is invented: gross must come from the advertisement.
 */
export function grossToNet(grossAnnual, settings = DEFAULT_SETTINGS) {
  const s = { ...DEFAULT_SETTINGS, ...settings };
  s.steuerklasse = Number(s.steuerklasse);
  const year = YEARS[s.tax_year] ? Number(s.tax_year) : 2026;
  const Y = YEARS[year];
  const gross = Math.max(0, Number(grossAnnual) || 0);
  const k = s.steuerklasse;
  const children = Number(s.children) || 0;

  const sv = socialContributions(gross, s, Y);
  const vsp = vorsorgepauschale(gross, s, Y, sv);
  const anp = k === 6 ? 0 : Math.min(ANP, gross);
  const sap = k === 6 ? 0 : SAP;
  const entl = k === 2 && children > 0 ? ENTLASTUNG + 240 * (children - 1) : 0;
  const zvE = Math.max(0, floor(gross - anp - sap - vsp - entl));

  const lohnsteuer = incomeTax(zvE, k, year);

  // Soli and church tax are computed with child allowances (Kinderfreibeträge)
  const kfbFactor = k === 4 ? 0.5 : k <= 3 ? 1 : 0;
  const zvEKids = Math.max(0, zvE - floor(children * kfbFactor * Y.kinderfreibetrag));
  const baseTax = children > 0 ? incomeTax(zvEKids, k, year) : lohnsteuer;
  const freigrenze = Y.soliFreigrenze * (k === 3 ? 2 : 1);
  const soli = baseTax <= freigrenze ? 0 : Math.min(baseTax * 0.055, (baseTax - freigrenze) * 0.119);
  const churchRate = s.bundesland === "BY" || s.bundesland === "BW" ? 0.08 : 0.09;
  const kirchensteuer = s.church ? baseTax * churchRate : 0;

  const net = gross - lohnsteuer - soli - kirchensteuer - sv.total;
  return {
    year, gross: round2(gross), zvE, vorsorgepauschale: vsp,
    lohnsteuer: round2(lohnsteuer), soli: round2(soli), kirchensteuer: round2(kirchensteuer),
    social: { rv: round2(sv.rv), av: round2(sv.av), kv: round2(sv.kv), pv: round2(sv.pv), total: round2(sv.total) },
    net: round2(net), netMonthly: round2(net / 12), grossMonthly: round2(gross / 12),
  };
}

/** Monthly net range for an advertised annual gross range; null where the ad has no value. */
export function netRange(min, max, settings) {
  const f = (v) => (v == null || v === "" || !(Number(v) > 0) ? null : grossToNet(Number(v), settings).netMonthly);
  return { min: f(min), max: f(max) };
}

/** Stable hash of the settings that influence the estimate (to know when to recompute). */
export function settingsHash(s) {
  const keys = ["tax_year", "steuerklasse", "bundesland", "church", "kv_type", "kv_zusatz", "pkv_premium", "age", "children", "rv_insured", "av_insured"];
  return keys.map((k) => `${k}=${s?.[k] ?? ""}`).join(";");
}
