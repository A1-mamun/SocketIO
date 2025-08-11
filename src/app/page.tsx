"use client";

import { Button } from "@/components/ui/button";
import { useSocket } from "@/contexts/socketContext";
import { useUser } from "@/contexts/userContext";

const Home = () => {
  const { sendMessage } = useSocket();

  const handleSendMessage = () => {
    sendMessage("Hello from the client!");
  };

  const { user } = useUser();

  console.log("Current User:", user);

  return (
    <div className="flex items-center justify-center h-screen">
      <h2 className="text-2xl font-bold">Hello socket IO</h2>
      <Button onClick={handleSendMessage}>Send Message</Button>
    </div>
  );
};

export default Home;
