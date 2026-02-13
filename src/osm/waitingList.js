import { osmRequest } from './osmApi.js';

function envInt(name) {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env var: ${name}`);
  const n = Number(v);
  if (!Number.isFinite(n)) throw new Error(`Env var not a number: ${name}`);
  return n;
}

async function getCustomData(sectionId, scoutid) {
  const { data } = await osmRequest({
    method: 'GET',
    url: '/ext/customdata/',
    params: {
      action: 'getData',
      section_id: sectionId,
      associated_id: scoutid,
      associated_type: 'member',
      context: 'members',
      group_order: 'section',
    },
  });
  return data;
}

function findColumnIdByVarname(customDataResponse, groupIdentifier, varname) {
  const groups = customDataResponse?.data || [];
  const group = groups.find(g => g.identifier === groupIdentifier);
  if (!group) return null;
  const col = (group.columns || []).find(c => c.varname === varname);
  return col ? col.column_id : null;
}

/**
 * Create a new waiting list member
 * NOTE: OSM often expects application/x-www-form-urlencoded. We'll send form-encoded by default.
 */
async function newMember(sectionId, record) {
  const form = new URLSearchParams();
  // These key names are the most likely. If OSM complains, we’ll tweak based on your real payload.
  form.set('sectionid', String(sectionId));
  form.set('firstname', record.childFirstName);
  form.set('lastname', record.childLastName);
  form.set('dob', record.dob);                 // YYYY-MM-DD
  form.set('started', record.started);         // YYYY-MM-DD
  if (record.startedsection) form.set('startedsection', record.startedsection);

  const { data } = await osmRequest({
    method: 'POST',
    url: '/ext/members/contact/actions/',
    params: { action: 'newMember' },
    data: form.toString(),
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  });

  if (!data?.scoutid) {
    throw new Error(`newMember did not return scoutid: ${JSON.stringify(data).slice(0, 300)}`);
  }
  return Number(data.scoutid);
}

/**
 * Update a custom data GROUP (eg contact_primary_1, contact_primary_member)
 */
async function updateCustomGroup(sectionId, scoutid, groupIdentifier, fields) {
  // Many OSM endpoints accept x-www-form-urlencoded; some accept JSON.
  // We’ll use form-encoded for safety.
  const form = new URLSearchParams();
  form.set('associated_id', String(scoutid));
  form.set('associated_type', 'member');
  form.set('identifier', groupIdentifier); // common pattern; if OSM expects group_identifier, adjust
  // fields are by varname, eg firstname, lastname, postcode
  for (const [k, v] of Object.entries(fields)) {
    if (v === undefined || v === null) continue;
    form.set(k, String(v));
  }

  const { data } = await osmRequest({
    method: 'POST',
    url: '/ext/customdata/',
    params: { action: 'update', section_id: sectionId },
    data: form.toString(),
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  });

  if (data?.status !== true) {
    throw new Error(`customdata update failed: ${JSON.stringify(data).slice(0, 300)}`);
  }
  return data;
}

/**
 * Update a SINGLE custom column by column_id (eg cf_joining_comments)
 */
async function updateCustomColumn(sectionId, scoutid, columnId, value) {
  const form = new URLSearchParams();
  form.set('associated_id', String(scoutid));
  form.set('associated_type', 'member');
  form.set('column_id', String(columnId));
  form.set('value', value ?? '');

  const { data } = await osmRequest({
    method: 'POST',
    url: '/ext/customdata/',
    params: { action: 'updateColumn', section_id: sectionId },
    data: form.toString(),
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  });

  if (data?.status !== true) {
    throw new Error(`customdata updateColumn failed: ${JSON.stringify(data).slice(0, 300)}`);
  }
  return data;
}

export async function pushToOsmWaitingList(record) {
  const sectionId = envInt('JOIN_OSM_SECTION_ID');
  const notesVarname = process.env.JOIN_JOINING_NOTES_VARNAME || 'cf_joining_comments';

  // 1) Create member
  const scoutid = await newMember(sectionId, record);

  // 2) Update Primary Contact 1
  await updateCustomGroup(sectionId, scoutid, 'contact_primary_1', {
    firstname: record.pc1FirstName,
    lastname: record.pc1LastName,
    email1: record.pc1Email1,
    phone1: record.pc1Phone1,
    phone1_sms: record.pc1Phone1Sms ? 'yes' : '', // your observed response uses "yes"
  });

  // 3) Update member postcode (stored on contact_primary_member)
  if (record.memberPostcode) {
    await updateCustomGroup(sectionId, scoutid, 'contact_primary_member', {
      postcode: record.memberPostcode,
    });
  }

  // 4) Update joining comments using varname -> column_id
  if (record.joiningComments) {
    const customData = await getCustomData(sectionId, scoutid);
    const columnId = findColumnIdByVarname(customData, 'customisable_data', notesVarname);

    if (!columnId) {
      // Not fatal — but log it; different groups may not have that field
      console.warn(`[join-intake] Could not find column_id for ${notesVarname} in customisable_data`);
    } else {
      await updateCustomColumn(sectionId, scoutid, columnId, record.joiningComments);
    }
  }

  return { scoutid };
}
