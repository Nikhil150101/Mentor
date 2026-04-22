const fetch = require('node-fetch'); // or global fetch if node > 18
async function run() {
  const reg = await fetch('http://localhost:3000/api/v1/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: `test${Date.now()}@example.com`,
      password: 'password123',
      firstName: 'Test',
      lastName: 'User',
      role: 'MENTOR'
    })
  });
  const data = await reg.json();
  console.log('Register:', data);
  if (!data.accessToken) return;

  const getBookings = await fetch('http://localhost:3000/api/v1/bookings', {
    headers: { Authorization: `Bearer ${data.accessToken}` }
  });
  console.log('Bookings:', await getBookings.text());

  const getMessages = await fetch('http://localhost:3000/api/v1/conversations/message', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${data.accessToken}` },
    body: JSON.stringify({ recipientId: 'cmnxeerwc0000q6cihx2uipaa', content: 'test' })
  });
  console.log('Messages:', await getMessages.text());
}
run();
