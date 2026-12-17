interface SocketHandshakeLike {
  auth?: Record<string, unknown>;
  headers?: Record<string, string | string[] | undefined>;
}

/** Accepts either socket.auth.token or Authorization: Bearer <token>. */
export function extractSocketToken(handshake: SocketHandshakeLike): string | null {
  const authToken = handshake.auth?.token;
  if (typeof authToken === 'string' && authToken) {
    return authToken.replace(/^Bearer\s+/i, '');
  }

  const header = handshake.headers?.authorization;
  const headerValue = Array.isArray(header) ? header[0] : header;
  if (typeof headerValue === 'string' && headerValue) {
    return headerValue.replace(/^Bearer\s+/i, '');
  }

  return null;
}
