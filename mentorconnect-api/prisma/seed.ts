import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create Admin user
  const adminPassword = await bcrypt.hash('Admin@123', 12);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@mentorconnect.com' },
    update: {},
    create: {
      email: 'admin@mentorconnect.com',
      passwordHash: adminPassword,
      firstName: 'Admin',
      lastName: 'User',
      role: Role.ADMIN,
      isVerified: true,
    },
  });
  console.log(`  ✅ Admin: ${admin.email}`);

  // Create sample mentor
  const mentorPassword = await bcrypt.hash('Mentor@123', 12);
  const mentorUser = await prisma.user.upsert({
    where: { email: 'mentor@mentorconnect.com' },
    update: {},
    create: {
      email: 'mentor@mentorconnect.com',
      passwordHash: mentorPassword,
      firstName: 'Jane',
      lastName: 'Expert',
      role: Role.MENTOR,
      isVerified: true,
    },
  });

  const mentorProfile = await prisma.mentorProfile.upsert({
    where: { userId: mentorUser.id },
    update: {},
    create: {
      userId: mentorUser.id,
      bio: 'Senior Java developer with 10+ years of experience. Expert in Spring Boot, microservices, and system design.',
      hourlyRate: 5000, // $50.00
      applicationStatus: 'APPROVED',
      isOnline: true,
      skills: {
        create: [
          { name: 'Java', category: 'Programming' },
          { name: 'Spring Boot', category: 'Programming' },
          { name: 'System Design', category: 'Programming' },
          { name: 'Microservices', category: 'Programming' },
        ],
      },
    },
  });
  console.log(`  ✅ Mentor: ${mentorUser.email}`);

  // Create sample user
  const userPassword = await bcrypt.hash('User@123', 12);
  const user = await prisma.user.upsert({
    where: { email: 'user@mentorconnect.com' },
    update: {},
    create: {
      email: 'user@mentorconnect.com',
      passwordHash: userPassword,
      firstName: 'John',
      lastName: 'Student',
      role: Role.USER,
      isVerified: true,
      interests: ['Programming', 'System Design'],
    },
  });
  console.log(`  ✅ User: ${user.email}`);

  // Create sample availability for mentor
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(0, 0, 0, 0);

  const slots = [
    { startTime: '09:00', endTime: '09:30' },
    { startTime: '09:30', endTime: '10:00' },
    { startTime: '10:00', endTime: '10:30' },
    { startTime: '10:30', endTime: '11:00' },
    { startTime: '14:00', endTime: '14:30' },
    { startTime: '14:30', endTime: '15:00' },
  ];

  for (const slot of slots) {
    await prisma.availability.create({
      data: {
        mentorId: mentorProfile.id,
        date: tomorrow,
        startTime: slot.startTime,
        endTime: slot.endTime,
      },
    });
  }
  console.log(`  ✅ Created ${slots.length} availability slots for tomorrow`);

  console.log('\n🎉 Seed completed!');
  console.log('\nDefault credentials:');
  console.log('  Admin:  admin@mentorconnect.com / Admin@123');
  console.log('  Mentor: mentor@mentorconnect.com / Mentor@123');
  console.log('  User:   user@mentorconnect.com / User@123');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
