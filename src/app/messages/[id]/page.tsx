import Messages from "@/components/modules/messages/Messages";
import {
  getAllConversations,
  getConversationById,
} from "@/services/conversation";
import { getCurrentUser } from "@/services/login";

const ConversationPage = async ({ params }: { params: { id: string } }) => {
  const { id } = await params;

  console.log("id:", id);

  const conversation = await getAllConversations();
  const conversationsData = conversation.data;

  const conversationMessages = await getConversationById(id);

  console.log("Conversations Data:", conversationsData);
  console.log("Conversation Messages:", conversationMessages);

  return (
    <Messages
      conversation={conversationsData}
      messages={conversationMessages.data}
      id={id}
    />
  );
};

export default ConversationPage;
