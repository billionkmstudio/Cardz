// Email alert for new abuse reports, sent through Resend (https://resend.com).
// Needs the RESEND_API_KEY secret. Optional: REPORT_TO (default info@billionstudio.app),
// REPORT_FROM (default "Cardz <alerts@billionstudio.app>", must be on a domain verified in Resend).
// The email holds only the reason, card ID and links – never the reporter's details or email.
const LABEL = {
  fraud: 'Scam or impersonating an organisation 詐騙或冒充機構',
  illegal: 'Illegal goods or services 違法交易',
  impersonation: 'Impersonating the reporter 冒充本人',
  image: 'Inappropriate photo 不當相片',
  other: 'Other 其他'
};

export async function notifyReport(env, origin, r) {
  if (!env.RESEND_API_KEY) return;
  const when = new Date(r.at).toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
  const text = [
    'A new report has been submitted on Cardz.',
    '',
    `Reason: ${LABEL[r.reason] || r.reason}`,
    `Card ID: ${r.id}`,
    `Time: ${when}`,
    `Details provided: ${r.details ? 'yes' : 'no'} · Reply email provided: ${r.email ? 'yes' : 'no'}`,
    '',
    `View the card: ${origin}/#k=${r.id}`,
    `Review and act (reports inbox): ${origin}/stats.html`,
    '',
    'Priority: same day for child sexual abuse, terrorism or threats to life; otherwise within 24 hours.'
  ].join('\n');
  try {
    const res = await fetch(env.RESEND_ENDPOINT || 'https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        from: env.REPORT_FROM || 'Cardz <alerts@billionstudio.app>',
        to: [env.REPORT_TO || 'info@billionstudio.app'],
        subject: `[Cardz] New report: ${r.reason} (${r.id})`,
        text
      })
    });
    if (!res.ok) console.log('notify failed', res.status, (await res.text()).slice(0, 200));
  } catch (e) { console.log('notify error', e && e.message); }
}
