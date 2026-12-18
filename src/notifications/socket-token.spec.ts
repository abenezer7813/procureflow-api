import { extractSocketToken } from './socket-token.js';

describe('extractSocketToken', () => {
  it('reads socket.auth.token', () => {
    expect(extractSocketToken({ auth: { token: 'jwt-123' } })).toBe('jwt-123');
  });

  it('reads and strips Authorization: Bearer', () => {
    expect(extractSocketToken({ headers: { authorization: 'Bearer jwt-456' } })).toBe('jwt-456');
  });

  it('returns null when no token is present', () => {
    expect(extractSocketToken({})).toBeNull();
    expect(extractSocketToken({ auth: {}, headers: {} })).toBeNull();
  });
});
