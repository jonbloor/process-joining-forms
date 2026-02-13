import { ImapFlow } from 'imapflow';
import { simpleParser } from 'mailparser';

function env(name, fallback = null) {
  const v = process.env[name];
  return (v === undefined || v === '') ? fallback : v;
}

export async function fetchUnseenEmails() {
  const client = new ImapFlow({
    host: env('JOIN_IMAP_HOST'),
    port: Number(env('JOIN_IMAP_PORT', 993)),
    secure: true,
    auth: { user: env('JOIN_IMAP_USER'), pass: env('JOIN_IMAP_PASS') },
  });

  await client.connect();
  await client.mailboxOpen(env('JOIN_IMAP_MAILBOX', 'INBOX'));

  const out = [];

  for await (const msg of client.fetch({ seen: false }, { uid: true, envelope: true, source: true })) {
    const parsed = await simpleParser(msg.source);
    const messageId = parsed.messageId || msg.envelope?.messageId || `uid:${msg.uid}`;

    out.push({
      uid: msg.uid,
      messageId,
      subject: parsed.subject || '',
      from: parsed.from?.text || '',
      date: parsed.date || new Date(),
      text: (parsed.text || '').trim(),
      _markSeen: async () => client.messageFlagsAdd(msg.uid, ['\\Seen'], { uid: true }),
    });
  }

  await client.logout();
  return out;
}
