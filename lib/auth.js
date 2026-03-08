import { verifyAccessToken } from './jwt';

export function requireAuth(request) {
  const authHeader = request.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { error: 'Unauthorized', status: 401 };
  }

  try {
    const token = authHeader.split(' ')[1];
    const user = verifyAccessToken(token);
    return { user };
  } catch {
    return { error: 'Invalid or expired token', status: 401 };
  }
}

export function requireAdmin(request) {
  const result = requireAuth(request);
  if (result.error) return result;
  if (result.user.role !== 'admin') {
    return { error: 'Forbidden', status: 403 };
  }
  return result;
}
