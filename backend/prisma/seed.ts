// prisma/seed.ts

import { PrismaClient, RoomRole, MessageType } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log('🌱 Start seeding...');

    // 1. Clean up the database to ensure a fresh start
    console.log('🧹 Deleting old data...');
    // The order of deletion is important to avoid foreign key constraint errors
    await prisma.roomMember.deleteMany({});
    await prisma.message.deleteMany({});
    await prisma.conversationContext.deleteMany({});
    await prisma.room.deleteMany({});
    await prisma.user.deleteMany({});
    console.log('🗑️ Old data deleted.');

    // 2. Create users
    console.log('👤 Creating users...');
    const alice = await prisma.user.create({
        data: {
            email: 'alice@example.com',
            username: 'Alice',
            avatar: 'https://i.pravatar.cc/150?u=alice',
        },
    });

    const bob = await prisma.user.create({
        data: {
            email: 'bob@example.com',
            username: 'Bob',
            avatar: 'https://i.pravatar.cc/150?u=bob',
        },
    });
    console.log(`Created users: ${alice.username}, ${bob.username}`);

    // 3. Create a public chat room with Alice as the owner and Bob as a member
    console.log('🚪 Creating public room "General Chat"...');
    const generalChat = await prisma.room.create({
        data: {
            name: 'General Chat',
            description: 'A public place for everyone to chat about anything.',
            isPrivate: false,
            // Use 'connect' to link to an existing user record
            creator: {
                connect: { id: alice.id },
            },
            // Use a nested 'create' to create related RoomMember records at the same time
            members: {
                create: [
                    { userId: alice.id, role: RoomRole.OWNER },
                    { userId: bob.id, role: RoomRole.MEMBER },
                ],
            },
        },
    });
    console.log(`Created room: "${generalChat.name}"`);

    // 4. Create a private room with Bob as the owner
    console.log('🔒 Creating private room "Project Phoenix"...');
    const projectPhoenix = await prisma.room.create({
        data: {
            name: 'Project Phoenix',
            description: 'Top secret project discussions.',
            isPrivate: true,
            creator: {
                connect: { id: bob.id },
            },
            members: {
                create: [{ userId: bob.id, role: RoomRole.OWNER }],
            },
        },
    });
    console.log(`Created room: "${projectPhoenix.name}"`);

    // 5. Create messages in the "General Chat" room
    console.log('💬 Seeding conversation in "General Chat"...');
    const aliceMessage = await prisma.message.create({
        data: {
            content: 'Hi everyone! Glad to have you here.',
            type: MessageType.TEXT,
            room: { connect: { id: generalChat.id } },
            author: { connect: { id: alice.id } },
        },
    });

    // Bob replies to Alice's message
    const bobReply = await prisma.message.create({
        data: {
            content: 'Hey Alice! Glad to be here.',
            type: MessageType.TEXT,
            room: { connect: { id: generalChat.id } },
            author: { connect: { id: bob.id } },
            // This creates the reply relationship
            replyTo: { connect: { id: aliceMessage.id } },
        },
    });

    // A system message with no author
    await prisma.message.create({
        data: {
            content: 'Bob has joined the room.',
            type: MessageType.SYSTEM,
            room: { connect: { id: generalChat.id } },
        },
    });
    console.log('💬 Conversation seeded.');

    // 6. Create a conversation context for the "General Chat" room
    console.log('🧠 Creating conversation context...');
    await prisma.conversationContext.create({
        data: {
            roomId: generalChat.id,
            summary: 'This conversation is about welcoming new members to the chat room.',
            priority: 'MEDIUM',
            topicTags: ['welcome', 'greetings', 'community'],
            messageCount: 3,
        },
    });
    console.log('🧠 Context created.');

    console.log('✅ Seeding finished.');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        // Close the database connection
        await prisma.$disconnect();
    });
