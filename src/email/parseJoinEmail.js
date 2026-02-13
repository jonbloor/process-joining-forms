function pickLineValue(text, label) {
  const re = new RegExp(`(?:^|\\n)${label}\\s*:\\s*([^\\n]+)`, 'i');
  const m = text.match(re);
  return m ? m[1].trim() : '';
}

function pickMessageBlock(text) {
  const m = text.match(/(?:^|\n)Message:\s*\n([\s\S]+)$/i);
  return m ? m[1].trim() : '';
}

export function parseJoinEmail({ subject, text }) {
  if (!/New youth application/i.test(subject)) {
    throw new Error('Not a join email (subject mismatch)');
  }

  const enquiryDate = pickLineValue(text, 'Date');
  const adultName = pickLineValue(text, 'Name of adult');
  const adultEmail = pickLineValue(text, 'Email');
  const adultMobile = pickLineValue(text, 'Mobile');
  const postcode = pickLineValue(text, 'Postcode');

  const childName = pickLineValue(text, 'Name of child');
  const childAge = pickLineValue(text, 'Age of child');
  const childDob = pickLineValue(text, 'DoB of child');

  const message = pickMessageBlock(text);

  if (!enquiryDate || !adultEmail || !childName || !childDob) {
    throw new Error('Missing required fields: Date, Email, Name of child, DoB of child');
  }

  return { enquiryDate, adultName, adultEmail, adultMobile, postcode, childName, childAge, childDob, message };
}
