const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function check() {
  const bookingId = 'cmnxgcrrx000yoj352qsmxuzy';
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: {
      user: true,
      mentor: { include: { user: true } }
    }
  });
  
  if (!booking) { console.log('Booking not found'); return; }
  
  console.log('Booking ID:', booking.id);
  console.log('Student User ID:', booking.userId);
  console.log('Mentor Profile ID:', booking.mentorId);
  console.log('Mentor User ID:', booking.mentor.userId);
}
check();
