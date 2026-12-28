const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

async function requestJson(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  if (!response.ok) {
    let detail = `Request failed (${response.status})`;
    try {
      const data = await response.json();
      if (data?.detail) detail = data.detail;
    } catch {
      // keep default error text
    }
    throw new Error(detail);
  }

  return response.json();
}

export function checkHealth() {
  return requestJson('/health');
}

export function analyzeRequest({ text, projectType }) {
  return requestJson('/api/analyze', {
    method: 'POST',
    body: JSON.stringify({
      text,
      project_type: projectType || null,
    }),
  });
}

export function applyClientReply({ replyText, brief }) {
  return requestJson('/api/apply-reply', {
    method: 'POST',
    body: JSON.stringify({
      reply_text: replyText,
      brief,
    }),
  });
}

export function regenerateChecklist({ projectType, items }) {
  return requestJson('/api/checklist', {
    method: 'POST',
    body: JSON.stringify({
      project_type: projectType,
      items,
    }),
  });
}
