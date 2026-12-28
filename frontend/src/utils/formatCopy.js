export function formatDraftBrief(brief) {
  const confirmed = brief.items.filter((i) => i.classification === 'confirmed');
  const unclear = brief.items.filter((i) => i.classification === 'unclear');
  const missing = brief.items.filter((i) => i.classification === 'missing');

  const lines = [
    `BRIEFREADY — DRAFT PROJECT BRIEF (${brief.project_type})`,
    '='.repeat(52),
    '',
    `Summary: ${brief.project_summary}`,
    '',
    `CONFIRMED (${confirmed.length})`,
    ...confirmed.map((it) => {
      const tag = it.is_negated || it.polarity === 'excluded' ? '[EXCLUDED] ' : '';
      const evidence =
        it.evidence_history && it.evidence_history.length > 0
          ? ` (Client confirmed: "${it.evidence_history[it.evidence_history.length - 1].chosen_option_text}")`
          : it.quote
            ? ` (Quote: "${it.quote}")`
            : '';
      return `  - ${tag}${it.field}: ${it.label}${evidence}`;
    }),
    ...(confirmed.length === 0 ? ['  - None yet'] : []),
    '',
    `UNCLEAR — NEEDS CLARIFICATION (${unclear.length})`,
    ...unclear.map((it) => {
      const tag = it.is_tentative ? '[TENTATIVE] ' : '';
      const q = it.quote ? ` (Quote: "${it.quote}")` : '';
      return `  - ${tag}${it.field}: ${it.label}${q} — To be confirmed`;
    }),
    ...(unclear.length === 0 ? ['  - None'] : []),
    '',
    `MISSING — TO BE CONFIRMED (${missing.length})`,
    ...missing.map((it) => `  - ${it.field}: ${it.label || 'To be confirmed'}`),
    ...(missing.length === 0 ? ['  - None'] : []),
    '',
    'DELIVERABLES CHECKLIST',
    ...brief.checklist.map((c) => `  [${c.checked ? 'x' : ' '}] ${c.title} (${c.status_label})`),
  ];

  if (brief.contradictions && brief.contradictions.length > 0) {
    lines.push('', 'CONTRADICTIONS TO REVIEW');
    brief.contradictions.forEach((ctr) => {
      lines.push(
        `  - ${ctr.topic}: Original "${ctr.original_quote}" vs. Reply "${ctr.reply_quote}" [${ctr.resolution}]`
      );
    });
  }

  lines.push(
    '',
    'Note: Automated checks verify quote existence to reduce false confirmations. Please review before sending.'
  );

  return lines.join('\n');
}

export function formatPrioritisedQuestions(questions) {
  const unresolved = questions.filter((q) => !q.resolved_text);
  const target = unresolved.length > 0 ? unresolved : questions;

  const lines = [
    'Hi! To lock down the scope accurately before we start, could you reply with your picks (e.g., "1B, 2A")?',
    '',
  ];

  target.forEach((q) => {
    lines.push(`${q.number}. ${q.question}  [Flagged: "${q.flagged_phrase}"]`);
    q.options.forEach((opt) => {
      const suffix = opt.allows_custom_input ? ' ________' : '';
      lines.push(`   ${opt.key}) ${opt.text}${suffix}`);
    });
    lines.push('');
  });

  lines.push('Feel free to add any other changes or notes at the end of your reply.');
  return lines.join('\n');
}
