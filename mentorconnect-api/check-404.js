const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function check() {
  const id = 'cmnxgcrrx000yoj352qsmxuzy';
  const sessionById = await prisma.session.findUnique({ where: { id } });
  const sessionByBooking = await prisma.session.findUnique({ where: { bookingId: id } });
  const booking = await prisma.booking.findUnique({ where: { id } });
  
  console.log('Search ID:', id);
  console.log('Booking found:', !!booking);
  console.log('Session found by ID:', !!sessionById);
  console.log('Session found by Booking ID:', !!sessionByBooking);
}
check();
