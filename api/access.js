import { accessIsConfigured, clearAccess, grantAccess, hasAccess, matchesAccessCode } from './_access.js';

export default function handler(request, response) {
  if (request.method === 'GET') {
    if (!accessIsConfigured()) return response.status(503).json({ error: 'access_not_configured' });
    return hasAccess(request) ? response.status(200).json({ authenticated: true }) : response.status(401).json({ error: 'access_required' });
  }

  if (request.method === 'DELETE') {
    clearAccess(response);
    return response.status(204).end();
  }

  if (request.method !== 'POST') return response.status(405).json({ error: 'method_not_allowed' });
  if (!accessIsConfigured()) return response.status(503).json({ error: 'access_not_configured' });
  if (!matchesAccessCode(request.body?.code)) return response.status(401).json({ error: 'invalid_access_code' });
  grantAccess(response);
  return response.status(204).end();
}
