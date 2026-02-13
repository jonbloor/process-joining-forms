import {
  splitName,
  normaliseUkPhone,
  normaliseUkPostcode,
  isPlausibleEmail,
  parseDobToISO,
  parseEnquiryDateToUTC
} from './ukFormats.js';
import { computeTargetJoinDateISO } from './targetJoinDate.js';

export function normaliseJoinRecord(extracted) {
  const enquiryUTC = parseEnquiryDateToUTC(extracted.enquiryDate);
  if (!enquiryUTC) throw new Error('Could not parse enquiry date');

  const dobISO = parseDobToISO(extracted.childDob);
  if (!dobISO) throw new Error('Could not parse child DOB');

  const adultEmail = String(extracted.adultEmail || '').trim().toLowerCase();
  if (!isPlausibleEmail(adultEmail)) throw new Error('Adult email does not look valid');

  const adult = splitName(extracted.adultName);
  const child = splitName(extracted.childName);

  const phone = normaliseUkPhone(extracted.adultMobile);
  const phoneSms = phone.startsWith('07'); // your assumption

  const { startedsectionISO } = computeTargetJoinDateISO({ dobISO, enquiryUTC });

  return {
    childFirstName: child.firstName,
    childLastName: child.lastName,
    dob: dobISO,
    started: enquiryUTC.toISOString().slice(0, 10),
    startedsection: startedsectionISO,

    pc1FirstName: adult.firstName,
    pc1LastName: adult.lastName,
    pc1Email1: adultEmail,
    pc1Phone1: phone,
    pc1Phone1Sms: phoneSms,

    memberPostcode: normaliseUkPostcode(extracted.postcode),
    joiningComments: (extracted.message || '').trim()
  };
}
