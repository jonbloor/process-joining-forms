import 'dotenv/config';
import { openDb } from '../db/db.js';
import { fetchUnseenEmails } from '../email/imapIngest.js';
import { parseJoinEmail } from '../email/parseJoinEmail.js';
import { normaliseJoinRecord } from '../normalise/normaliseJoinRecord.js';
import { pushToOsmWaitingList } from '../osm/waitingList.js';
import { sendAcknowledgement } from '../email/sendAck.js';

const db = openDb();

const hasProcessed = db.prepare('SELECT 1 FROM processed_emails WHERE message_id = ?');
const mark = db.prepare(`
  INSERT INTO processed_emails (message_id, received_at, osm_scoutid, status, error)
  VALUES (?, ?, ?, ?, ?)
`);

const DRY_RUN = process.env.DRY_RUN === 'true';
const SEND_ACK = process.env.SEND_ACK === 'true';

async function main() {
  const emails = await fetchUnseenEmails();
  console.log(`[join-intake] found ${emails.length} unseen email(s)`);

  for (const e of emails) {
    // Dedupe by message id
    if (hasProcessed.get(e.messageId)) {
      console.log(`[join-intake] already processed: ${e.messageId}`);
      // optional: mark seen so it stops reappearing
      await e._markSeen();
      continue;
    }

    try {
      const extracted = parseJoinEmail({ subject: e.subject, text: e.text });
      const record = normaliseJoinRecord(extracted);

      console.log('[join-intake] parsed record:', JSON.stringify(record, null, 2));

      if (DRY_RUN) {
        console.log('[join-intake] DRY_RUN=true → not pushing to OSM and not sending ack');
        mark.run(e.messageId, e.date.toISOString(), null, 'dry_run_parsed', null);
        await e._markSeen();
        continue;
      }

      const { scoutid } = await pushToOsmWaitingList(record);

      mark.run(e.messageId, e.date.toISOString(), String(scoutid), 'pushed', null);

      if (SEND_ACK) {
        await sendAcknowledgement({
          to: record.pc1Email1,
          childFirstName: record.childFirstName,
        });
        console.log('[join-intake] acknowledgement sent');
      } else {
        console.log('[join-intake] SEND_ACK!=true → ack not sent');
      }

      await e._markSeen();
      console.log(`[join-intake] done: ${e.messageId} → scoutid ${scoutid}`);
    } catch (err) {
      const msg = String(err?.message || err);
      console.error(`[join-intake] error for ${e.messageId}:`, msg);

      // Record the failure, but DON'T mark seen (so you can retry after fixing)
      mark.run(e.messageId, e.date.toISOString(), null, 'error', msg);
    }
  }
}

main().catch(err => {
  console.error('[join-intake] fatal:', err);
  process.exit(1);
});
