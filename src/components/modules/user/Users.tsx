/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { Button } from "@/components/ui/button";
import { initiateConversation } from "@/services/conversation";
import { useRouter } from "next/navigation";

const Users = ({ user }: { user: any }) => {
  const router = useRouter();
  const conversationInit = async (id: string) => {
    console.log("Initiating conversation with ID:", id);
    // Logic to initiate conversation can be added here
    const conversation = await initiateConversation({ id });
    console.log("Conversation initiated:", conversation);
    if (conversation) {
      router.push(`/messages/${conversation.data.id}`); // Redirect to the conversation page
    }
  };
  return (
    <div key={user.id}>
      <div className="flex items-center space-x-4 p-4 border-b">
        <p>{user.name}</p>
        <p>{user.email}</p>
        <p>{user.role}</p>
        <Button
          onClick={() => conversationInit(user.id)}
          variant="outline"
          className="ml-auto"
        >
          Message
        </Button>
      </div>
    </div>
  );
};

export default Users;
