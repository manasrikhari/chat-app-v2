// In server.js, replace your entire socket.on("message", ...) handler

socket.on("message", async (data) => {
  try {
    // ✅ 1. Immediately create the message object for broadcasting.
    // We use the client's optimistic ID and a server-generated timestamp.
    const messageForBroadcast = {
      id: data.optimisticId, // Use the client's ID for instant UI updates
      user: socket.username,
      userId: socket.userId,
      text: data.text,
      timestamp: new Date(), // Use server time for consistency
      type: "TEXT",
      replyTo: completeMessage.replyTo
          ? {
              id: completeMessage.replyTo.id,
              content: completeMessage.replyTo.content,
              authorId: completeMessage.replyTo.authorId,
              user:
                completeMessage.replyTo.author?.username ||
                (completeMessage.replyTo.type === "AI_RESPONSE"
                  ? "collab"
                  : "Unknown"),
              author: {
                username:
                  completeMessage.replyTo.author?.username ||
                  (completeMessage.replyTo.type === "AI_RESPONSE"
                    ? "collab"
                    : "Unknown"),
              },
              isAI: completeMessage.replyTo.type === "AI_RESPONSE",
            }
          : null,
    };

    // ✅ 2. Broadcast the message to all users in the room INSTANTLY.
    // This makes the message feel immediate for everyone.
    socket.to(data.room).emit("message", messageForBroadcast);
    console.log(`⚡️ Instantly broadcasted message ${data.optimisticId} to room ${data.room}`);

    // ✅ 3. Perform all slow/heavy tasks in the background AFTER broadcasting.
    // The user experience is no longer blocked by these operations.

    // A) Save the message to the database
    const savedMessage = await messageService.saveMessage({
      content: data.text,
      type: "TEXT",
      authorId: socket.userId,
      roomId: data.room,
      replyToId: data.replyToId || null,
    });

    // B) Send a confirmation event back to the ORIGINAL SENDER.
    // The client can use this to update the message from a "sending" state to "sent".
    socket.emit("message-confirmed", {
      optimisticId: data.optimisticId,
      realId: savedMessage.id, // Provide the final database ID
      timestamp: savedMessage.createdAt, // Provide the final database timestamp
    });
    console.log(`✅ Confirmed message save: ${data.optimisticId} -> ${savedMessage.id}`);

    // C) Handle AI response (this was already non-blocking)
    if (!data.skipAI) {
      handleAIResponse(
        data.room,
        data.text,
        socket.userId,
        null,
        data.replyToId
      );
    }

    // D) Handle smart room naming (this was also non-blocking)
    setImmediate(async () => {
      try {
        const room = await roomService.getRoomById(data.room);
        if (room && (room.name === "New Chat" || room.name.includes("New Chat"))) {
          const messages = await messageService.getRoomMessages(data.room, 1, 5);
          const firstUserMessage = messages.find(msg => msg.type === "TEXT" && msg.authorId);
          if (firstUserMessage) {
            const smartName = await generateSmartRoomName(firstUserMessage.content, aiProvider);
            if (smartName) {
              await prisma.room.update({
                where: { id: data.room },
                data: { name: smartName },
              });
              io.to(data.room).emit("room-name-updated", {
                roomId: data.room,
                newName: smartName,
              });
            }
          }
        }
      } catch (nameError) {
        console.error("❌ Smart naming trigger error:", nameError);
      }
    });

  } catch (error) {
    console.error("❌ Error during message processing:", error);
    // ✅ 5. Inform the sender if their message failed to save.
    if (data.optimisticId) {
      socket.emit("message-error", {
        optimisticId: data.optimisticId,
        error: "Failed to save message to the database.",
      });
    }
  }
});
  
  
  
  
  
  // ✅ ENHANCED MESSAGE HANDLER with context management
  socket.on("message", async (data) => {
    try {
      console.log(`📨 Processing message from ${socket.username}:`, {
        room: data.room,
        text: data.text.slice(0, 50),
        skipAI: data.skipAI,
        optimisticId: data.optimisticId,
      });

      // ✅ PARALLEL EXECUTION - DB save and AI response simultaneously
      const promises = [];

      // 1. Save message to database (async)
      promises.push(
        messageService.saveMessage({
          content: data.text,
          type: "TEXT",
          authorId: socket.userId,
          roomId: data.room,
          replyToId: data.replyToId || null,
        })
      );

      if (!data.skipAI) {
        handleAIResponse(
          data.room,
          data.text,
          socket.userId,
          null,
          data.replyToId
        );
      }

      // 2. Trigger enhanced AI response if not skipped (async)
      // if (!data.skipAI) {
      //   console.log("🚀 ENHANCED AI TRIGGER - Frontend approved");
      //   promises.push(handleAIResponse(data.room, data.text, socket.userId));
      // } else {
      //   console.log("🚫 AI response skipped by frontend decision");
      // }

      // 3. Wait for database save to complete
      const [savedMessage] = await Promise.all(promises);

      // ✅ Rest of your existing message broadcasting logic remains the same
      const completeMessage = await prisma.message.findUnique({
        where: { id: savedMessage.id },
        include: {
          author: { select: { id: true, username: true } },
          replyTo: {
            include: {
              author: { select: { id: true, username: true } },
            },
          },
        },
      });

      const messageData = {
        id: completeMessage.id,
        user: socket.username,
        userId: socket.userId,
        text: data.text,
        timestamp: completeMessage.createdAt,
        type: "TEXT",
        replyTo: completeMessage.replyTo
          ? {
              id: completeMessage.replyTo.id,
              content: completeMessage.replyTo.content,
              authorId: completeMessage.replyTo.authorId,
              user:
                completeMessage.replyTo.author?.username ||
                (completeMessage.replyTo.type === "AI_RESPONSE"
                  ? "collab"
                  : "Unknown"),
              author: {
                username:
                  completeMessage.replyTo.author?.username ||
                  (completeMessage.replyTo.type === "AI_RESPONSE"
                    ? "collab"
                    : "Unknown"),
              },
              isAI: completeMessage.replyTo.type === "AI_RESPONSE",
            }
          : null,
      };

      socket.to(data.room).emit("message", messageData);
      socket.emit("message-confirmed", {
        optimisticId: data.optimisticId,
        realId: completeMessage.id,
        timestamp: completeMessage.createdAt,
      });

      // In server.js, inside the socket.on("message", ...) handler,
      // replace the entire `setImmediate` block with this one.

      setImmediate(async () => {
        try {
          const room = await roomService.getRoomById(data.room);

          // ✅ More robust check: trigger if the room is still named "New Chat".
          if (
            room &&
            (room.name === "New Chat" || room.name.includes("New Chat"))
          ) {
            console.log(
              `[Smart Name Check] Room '${room.name}' is eligible for renaming.`
            );

            const messages = await messageService.getRoomMessages(
              data.room,
              1, // page 1
              5 // limit to last 5 messages
            );

            // Find the first message sent by a human user in this room.
            const firstUserMessage = messages.find(
              (msg) => msg.type === "TEXT" && msg.authorId
            );

            if (firstUserMessage) {
              console.log(
                `[Smart Name Check] Found first user message: "${firstUserMessage.content.slice(
                  0,
                  30
                )}"`
              );

              // Call the simplified naming function
              const smartName = await generateSmartRoomName(
                firstUserMessage.content,
                aiProvider
              );

              if (smartName) {
                // Final check to prevent race conditions if it was somehow renamed already.
                const finalCheckRoom = await roomService.getRoomById(data.room);
                if (
                  finalCheckRoom.name === "New Chat" ||
                  finalCheckRoom.name.includes("New Chat")
                ) {
                  await prisma.room.update({
                    where: { id: data.room },
                    data: { name: smartName },
                  });

                  console.log(
                    `[Smart Name Success] Renamed room ${data.room} to "${smartName}"`
                  );

                  io.to(data.room).emit("room-name-updated", {
                    roomId: data.room,
                    newName: smartName,
                  });
                } else {
                  console.log(
                    `[Smart Name Skip] Room was already renamed to "${finalCheckRoom.name}".`
                  );
                }
              } else {
                console.log(
                  "[Smart Name Check] AI did not return a valid name."
                );
              }
            } else {
              console.log(
                "[Smart Name Check] No user message found yet to generate a name from."
              );
            }
          }
        } catch (nameError) {
          console.error("❌ Smart naming trigger error:", nameError);
        }
      });
    } catch (error) {
      console.error("❌ Enhanced message handler error:", error);
      if (data.optimisticId) {
        socket.emit("message-error", {
          optimisticId: data.optimisticId,
          error: "Failed to save message",
        });
      }
    }
  });