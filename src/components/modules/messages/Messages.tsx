/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";

import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";

import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { MoreHorizontal, Paperclip, Search, Send, Smile } from "lucide-react";

import { Textarea } from "@/components/ui/textarea";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useSocket } from "@/contexts/socketContext";
import { sendMessageToConversation } from "@/services/conversation";
import { useUser } from "@/contexts/userContext";

import { MessagePayload } from "@/types/message";

const Messages = ({
  conversation,
  id,
  messages: initialMessages,
}: {
  conversation: any[];
  id?: string;
  messages: any[];
}) => {
  const [messages, setMessages] = useState(initialMessages);
  const [composer, setComposer] = useState("");
  const [activeId, setActiveId] = useState(id || conversation[0]?.id);
  const [lastSeenTimes, setLastSeenTimes] = useState<Record<string, Date>>({});

  const { onMessage, userStatuses, onUserStatus } = useSocket();
  const activeConversation =
    conversation.find((u) => u.id === activeId) || conversation[0];

  // console.log("user:", user);
  const { user } = useUser();

  const otherUserId = activeConversation.otherParticipant.id;
  const status = userStatuses[otherUserId] || "offline";

  useEffect(() => {
    const handleStatusChange = (payload: {
      userId: string;
      status: string;
    }) => {
      if (payload.status === "offline") {
        setLastSeenTimes((prev) => ({
          ...prev,
          [payload.userId]: new Date(),
        }));
      }
    };

    // Register listener and get cleanup function
    const cleanup = onUserStatus(handleStatusChange);

    // Cleanup when effect unmounts or dependencies change
    return cleanup;
  }, [onUserStatus]);

  const getRelativeTime = (date: Date) => {
    const now = new Date();
    const diffInMinutes = Math.floor(
      (now.getTime() - date.getTime()) / (1000 * 60)
    );

    if (diffInMinutes < 1) return "Just now";
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
    return `${Math.floor(diffInMinutes / 1440)}d ago`;
  };

  const getStatusDisplay = (userId: string) => {
    const status = userStatuses[userId] || "offline";

    if (status === "online") {
      return {
        text: "Online",
        color: "text-green-600",
        dotColor: "bg-green-500",
      };
    } else {
      const lastSeen = lastSeenTimes[userId];
      const lastSeenText = lastSeen ? getRelativeTime(lastSeen) : "Offline";

      return {
        text: lastSeenText,
        color: "text-neutral-500",
        dotColor: "bg-gray-400",
      };
    }
  };

  useEffect(() => {
    const handler = (msg: MessagePayload) => {
      if (msg.message.conversationId === activeId) {
        setMessages((prevMessages) => [...prevMessages, msg.message]);
        console.log("New Message:", msg.message);
        console.log("Hello from on Message");
      }
    };

    // Call onMessage and store the cleanup function
    const cleanup = onMessage(handler);

    // Return the cleanup function
    return cleanup;
  }, [activeId, onMessage]);

  const handleSendMessage = async () => {
    if (!composer.trim()) return;

    const newMessage = {
      conversationId: activeId,
      message: composer,
    };

    const savedMessage = await sendMessageToConversation(newMessage);
    console.log("Saved Message:", savedMessage);

    setMessages((prevMessages) => [...prevMessages, savedMessage.data]);
    // console.log("Messages:", messages);
    setComposer("");
  };

  return (
    <main className="min-h-screen bg-neutral-100 md:p-6 p-3">
      <div className="mx-auto max-w-[1200px] rounded-2xl bg-white shadow-sm ring-1 ring-black/5 overflow-hidden">
        <div className="grid grid-cols-1 md:grid-cols-[320px_1fr]">
          {/* Sidebar */}
          <aside className="border-r border-neutral-200 bg-neutral-50/40">
            <div className="p-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-500" />
                <Input
                  placeholder="Search messages"
                  className="pl-9 rounded-xl bg-white text-black"
                />
              </div>
            </div>
            <Separator />
            <ScrollArea className="h-[calc(100vh-12rem)] md:h-[700px]">
              <ul className="px-2 py-2 ">
                {conversation.map((t: any) => {
                  const statusInfo = getStatusDisplay(t.otherParticipant.id);

                  return (
                    <li className="mb-3" key={t.otherParticipant.id}>
                      <Link href={`/messages/${t.id}`}>
                        <button
                          onClick={() => setActiveId(t.id)}
                          className={cn(
                            "w-full rounded-xl px-3 py-3 text-left hover:bg-neutral-100 focus:outline-none focus:ring-2 focus:ring-neutral-300",
                            activeId === t.id && "bg-neutral-100"
                          )}
                        >
                          <div className="flex items-center gap-3">
                            <div className="relative">
                              <Avatar className="h-10 w-10 ring-2 ring-white shadow-sm">
                                <AvatarImage
                                  src={t.avatar || "/placeholder.svg"}
                                  alt={`${t.otherParticipant.name} avatar`}
                                />
                                <AvatarFallback>
                                  {t.otherParticipant.name.slice(0, 2)}
                                </AvatarFallback>
                              </Avatar>
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-col items-left">
                                <p className="truncate text-sm font-semibold text-neutral-900">
                                  {t.otherParticipant.name}
                                </p>
                                <span
                                  className={`text-left text-xs ${statusInfo.color}`}
                                >
                                  {statusInfo.text}
                                </span>
                              </div>
                            </div>
                          </div>
                        </button>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </ScrollArea>
          </aside>

          {/* Conversation */}
          <section className="flex min-h-[720px] flex-col">
            {/* Header */}
            <header className="flex items-center gap-3 px-6 py-4 border-b">
              <div className="flex-1">
                <h2 className="text-lg font-semibold text-neutral-900">
                  {activeConversation.otherParticipant.name}
                </h2>
                <div className="mt-0.5 flex items-center gap-2 text-sm text-neutral-600">
                  <span
                    className={cn(
                      "inline-flex h-2 w-2 rounded-full",
                      status === "online" ? "bg-emerald-500" : "bg-gray-400"
                    )}
                    aria-hidden="true"
                  />
                  {status === "online" ? "Active now" : "Offline"}
                </div>
              </div>
              <Button variant="ghost" size="icon" className="rounded-full">
                <MoreHorizontal className="h-5 w-5" />
                <span className="sr-only">Conversation menu</span>
              </Button>
            </header>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-4 md:px-8 py-6 space-y-4 bg-neutral-50/40">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={cn(
                    "flex",
                    m.senderId === user?.userId
                      ? "justify-end"
                      : "items-start gap-2"
                  )}
                >
                  {m.senderId === otherUserId && (
                    <Avatar className="h-8 w-8 mt-1">
                      <AvatarImage
                        src="/placeholder.svg?height=64&width=64"
                        alt="Sender avatar"
                      />
                      <AvatarFallback>
                        {activeConversation.otherParticipant.name.slice(0, 2)}
                      </AvatarFallback>
                    </Avatar>
                  )}
                  <div
                    className={cn(
                      "max-w-[720px] rounded-2xl border bg-white px-5 py-4 text-neutral-800 shadow-sm",
                      m.senderId === activeConversation.otherParticipant.id &&
                        "bg-neutral-100/70"
                    )}
                  >
                    <p className="text-[15px] leading-6">{m.content}</p>
                    <div className="mt-3 text-right text-xs text-neutral-500">
                      {m.createdAt
                        ? new Date(m.createdAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : null}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Composer */}
            <footer className="border-t bg-white px-3 md:px-6 py-3">
              <div className="flex items-center gap-2 rounded-xl border bg-neutral-50 px-3 py-2">
                <Textarea
                  value={composer}
                  onChange={(e) => setComposer(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage();
                    }
                    // Enter alone will insert a newline by default
                  }}
                  onInput={(e) => {
                    const el = e.currentTarget;
                    el.style.height = "0px";
                    el.style.height = el.scrollHeight + "px";
                  }}
                  placeholder="Send a message...."
                  rows={1}
                  className="border-1 bg-transparent focus-visible:ring-0 text-black placeholder:text-neutral-500 flex-1 resize-none max-h-20"
                />
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="icon" className="rounded-full">
                    <Smile className="h-5 w-5 text-neutral-700" />
                    <span className="sr-only">Add emoji</span>
                  </Button>
                  <Button variant="ghost" size="icon" className="rounded-full">
                    <Paperclip className="h-5 w-5 text-neutral-700" />
                    <span className="sr-only">Attach file</span>
                  </Button>
                  <Button
                    // onClick={sendMessage}
                    className="rounded-full bg-neutral-900 text-white hover:bg-neutral-800"
                    size="icon"
                  >
                    <Send className="h-4 w-4" />
                    <span className="sr-only">Send</span>
                  </Button>
                </div>
              </div>
            </footer>
          </section>
        </div>
      </div>
    </main>
  );
};

export default Messages;
