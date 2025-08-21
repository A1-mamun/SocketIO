import Messages from "@/components/modules/messages/Messages";
import { getAllConversations } from "@/services/conversation";

const MessagesPage = async () => {
  const conversation = await getAllConversations();
  const conversationsData = conversation.data;

  console.log("Conversations Data:", conversationsData);

  return <Messages conversation={conversationsData} messages={[]} />;
};

export default MessagesPage;
