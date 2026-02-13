function addMonthsUTC(date, months) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  d.setUTCMonth(d.getUTCMonth() + months);
  return d;
}

function addYearsFractionalUTC(dob, yearsFloat) {
  const months = Math.round(yearsFloat * 12);
  return addMonthsUTC(dob, months);
}

function nextTermStartUTC(onOrAfter) {
  const y = onOrAfter.getUTCFullYear();
  const terms = [
    new Date(Date.UTC(y, 0, 1)),
    new Date(Date.UTC(y, 3, 1)),
    new Date(Date.UTC(y, 8, 1)),
    new Date(Date.UTC(y + 1, 0, 1)),
    new Date(Date.UTC(y + 1, 3, 1)),
    new Date(Date.UTC(y + 1, 8, 1)),
  ];
  return terms.find(t => t.getTime() >= onOrAfter.getTime());
}

function ageYearsAt(dob, at) {
  return (at.getTime() - dob.getTime()) / (365.2425 * 24 * 60 * 60 * 1000);
}

function pickSectionByAgeYears(ageYears) {
  if (ageYears < 4) return null;
  if (ageYears < 5.75) return 'Squirrels';
  if (ageYears < 7.6) return 'Beavers';
  if (ageYears < 10) return 'Cubs';
  if (ageYears < 14) return 'Scouts';
  return 'Explorers';
}

const THRESHOLD = {
  Squirrels: 4.0,
  Beavers: 5.75,
  Cubs: 7.6,
  Scouts: 10.0,
  Explorers: 14.0,
};

export function computeTargetJoinDateISO({ dobISO, enquiryUTC }) {
  const dobUTC = new Date(dobISO + 'T00:00:00Z');
  const age = ageYearsAt(dobUTC, enquiryUTC);
  const section = pickSectionByAgeYears(age);

  if (!section) return { section: null, startedsectionISO: null };

  const eligibleUTC = addYearsFractionalUTC(dobUTC, THRESHOLD[section]);
  const eligibilityUTC = enquiryUTC.getTime() > eligibleUTC.getTime() ? enquiryUTC : eligibleUTC;

  const startedsectionISO = nextTermStartUTC(eligibilityUTC).toISOString().slice(0, 10);
  return { section, startedsectionISO };
}
