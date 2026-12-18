import { io } from 'socket.io-client';

const baseUrl = process.env.WS_URL ?? 'http://localhost:3000';
const email = process.env.WS_EMAIL ?? 'admin@test.com';
const password = process.env.WS_PASSWORD ?? 'admin@123';

const response = await fetch(`${baseUrl}/auth/login`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ email, password }),
});

if (!response.ok) {
  console.error(`Login failed: ${response.status} ${await response.text()}`);
  process.exit(1);
}

const { data } = await response.json();
const socket = io(baseUrl, { auth: { token: data.accessToken }, transports: ['websocket'] });

console.log(`Listening as ${email}...`);

socket.on('connect', () => console.log('connected', socket.id));
socket.on('notifications:connected', (info) => console.log('notifications:connected', info));
socket.on('notifications:error', (error) => console.error('notifications:error', error));
socket.on('request:awaiting-approval', (request) => console.log('request:awaiting-approval', request));
socket.on('request:approved', (request) => console.log('request:approved', request));
socket.on('connect_error', (error) => console.error('connect_error', error.message));
