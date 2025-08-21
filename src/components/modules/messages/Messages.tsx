/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";

import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";

import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import {
  Download,
  File,
  FileImage,
  MoreHorizontal,
  Paperclip,
  Search,
  Send,
  Smile,
  Video,
  X,
} from "lucide-react";

import { Textarea } from "@/components/ui/textarea";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSocket } from "@/contexts/socketContext";
import { sendMessageToConversation } from "@/services/conversation";
import { useUser } from "@/contexts/userContext";

import { MessagePayload } from "@/types/message";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import Image from "next/image";
import { toast } from "sonner";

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
  const [replyingTo, setReplyingTo] = useState<MessagePayload | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const { user } = useUser();

  const { onMessage, userStatuses, onUserStatus } = useSocket();
  const activeConversation =
    conversation.find((u) => u.id === activeId) || conversation[0];

  // console.log("user:", user);

  const otherUserId = activeConversation.otherParticipant.id;
  const status = userStatuses[otherUserId] || "offline";

  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll to bottom
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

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
      if (payload.userId === otherUserId) {
        console.log(
          `Chat partner ${otherUserId} status changed to: ${payload.status}`
        );
      }
    };

    // Register listener and get cleanup function
    const cleanup = onUserStatus(handleStatusChange);

    // Cleanup when effect unmounts or dependencies change
    return cleanup;
  }, [onUserStatus, otherUserId]);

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
    return cleanup;
  }, [activeId, onMessage]);

  const handleSendMessage = async () => {
    if (!composer.trim() && !files.length) return;

    const formData = new FormData();

    const newMessage = {
      content: composer.trim(),
      ...(replyingTo && { replyToId: replyingTo.message.id }),
    };

    formData.append("data", JSON.stringify(newMessage));

    // append files
    files.forEach((file) => {
      formData.append("attachments", file); // "files" matches backend field name
    });

    console.log("before sending message");
    console.log("Form Data:");
    formData.forEach((value, key) => {
      console.log(`${key}:`, value);
    });

    const savedMessage = await sendMessageToConversation(activeId, formData);
    console.log("Message sent:", savedMessage);

    setMessages((prevMessages) => [...prevMessages, savedMessage.data]);
    setReplyingTo(null); // Clear reply state after sending
    setComposer("");
  };

  interface FileSelectEvent extends React.ChangeEvent<HTMLInputElement> {
    target: HTMLInputElement & { files: FileList | null };
  }

  const handleFileSelect = (event: FileSelectEvent): void => {
    const selectedFiles = Array.from(event.target.files || []) as File[];
    const validFiles: File[] = selectedFiles.filter((file: File) => {
      // File type validation
      const allowedTypes: string[] = [
        "image/jpeg",
        "image/png",
        "image/gif",
        "image/webp",
        "video/mp4",
        "video/webm",
        "video/ogg",
        "audio/mpeg",
        "audio/wav",
        "audio/ogg",
        "application/pdf",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "application/vnd.ms-excel",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "text/plain",
      ];

      // Size validation (100MB)
      const maxSize: number = 100 * 1024 * 1024;

      if (!allowedTypes.includes(file.type)) {
        alert(`File type ${file.type} is not supported`);
        return false;
      }

      if (file.size > maxSize) {
        alert(`File ${file.name} is too large. Maximum size is 100MB`);
        return false;
      }

      return true;
    });

    setFiles((prev: File[]) => [...prev, ...validFiles]);
    // Clear input to allow selecting same file again
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const getFileIcon = ({ fileType }: { fileType: string }) => {
    if (!fileType) return <File className="h-4 w-4 text-black" />;
    if (fileType.startsWith("image/")) {
      return <FileImage className="h-4 w-4 text-black" />;
    }
    if (fileType.startsWith("video/")) {
      return <Video className="h-4 w-4 text-black" />;
    }
    return <File className="h-4 w-4 text-black" />;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  if (!activeConversation) {
    return (
      <main className="h-[calc(100vh-65px)] bg-neutral-100 p-6">
        <div className="mx-auto flex h-full max-w-[1200px] items-center justify-center rounded-2xl bg-white">
          <p className="text-neutral-500">No conversations yet.</p>
        </div>
      </main>
    );
  }

  const handleDownload = async (attachment: any) => {
    try {
      if (!attachment.downloadLink) {
        toast.error("Download link not available");
        return;
      }

      // Fetch the file as a blob
      const response = await fetch(attachment.downloadLink);
      if (!response.ok) throw new Error("Failed to fetch file");

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);

      // Create a temporary link
      const link = document.createElement("a");
      link.href = url;
      link.download = attachment.fileName || "file";
      document.body.appendChild(link);
      link.click();

      console.log("File processing:", attachment.fileName);

      // Clean up
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast.info("Download started");
    } catch (err) {
      console.error(err);
      toast.error(
        "Download failed: An error occurred while downloading the file"
      );
    }
  };

  return (
    <main className="h-[calc(100vh-65px)] bg-neutral-100 md:p-6 p-3">
      <div className="mx-auto h-full max-w-[1200px] rounded-2xl bg-white shadow-sm ring-1 ring-black/5 overflow-hidden">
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
          <section className="flex min-h-[720px] max-h-[calc(100vh-8rem)] flex-col">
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

            {/* Messages - Takes remaining height */}
            <ScrollArea className="h-[calc(100%-12rem)] md:h-[655px] overflow-y-auto">
              <div className="flex-1 overflow-y-auto px-4 md:px-8 py-6 space-y-4 bg-neutral-50/40">
                {messages.map((m: any) => (
                  <div
                    key={m.id}
                    className={cn(
                      "flex group",
                      m.senderId === user?.userId
                        ? "justify-end"
                        : "items-end gap-2"
                    )}
                    id={`message-${m.id}`}
                  >
                    {m.senderId !== user?.userId && (
                      <Avatar className="h-8 w-8 mt-1 flex-shrink-0">
                        <AvatarImage
                          src="/placeholder.svg?height=64&width=64"
                          alt="Sender avatar"
                        />
                        <AvatarFallback>
                          {activeConversation.otherParticipant.name.slice(0, 2)}
                        </AvatarFallback>
                      </Avatar>
                    )}
                    <div className="relative max-w-[720px] space-y-1">
                      <div className="flex items-center gap-2">
                        {/* Main message bubble - keeping original UI structure */}
                        <div
                          className={cn(
                            "max-w-[720px] rounded-2xl border bg-white px-5 py-4 text-neutral-800 shadow-sm",
                            m.senderId !== user?.userId && "bg-neutral-100/70"
                          )}
                        >
                          {m.replyTo && (
                            <div className="mb-3">
                              <p className="text-sm font-medium text-neutral-800">
                                Replied to
                              </p>
                              <div
                                className="mt-2 rounded-xl bg-neutral-100 text-neutral-600 text-sm px-4 py-3 cursor-pointer hover:bg-neutral-200 transition-colors"
                                onClick={() => {
                                  // Scroll to original message (if implemented)
                                  const originalMessage =
                                    document.getElementById(
                                      `message-${m.replyTo.id}`
                                    );
                                  originalMessage?.scrollIntoView({
                                    behavior: "smooth",
                                    block: "center",
                                  });
                                }}
                              >
                                <div className="whitespace-pre-wrap break-words">
                                  {m.replyTo.content}
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Message content */}
                          <p className="text-[15px] leading-6 whitespace-pre-wrap break-words">
                            {m.content}
                          </p>

                          {/* Attachments section */}
                          {m.attachments && m.attachments.length > 0 && (
                            <>
                              <p className="mt-5 text-xs font-semibold tracking-wide text-neutral-700">
                                ATTACHMENTS
                              </p>
                              {/* <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                {m.attachments.map((attachment: any) => (
                                  <AttachmentTile
                                    key={attachment.id}
                                    attachment={attachment}
                                  />
                                ))}
                              </div> */}

                              <div className="mb-3 flex flex-wrap gap-2">
                                {m.attachments.map((attachment: any) => (
                                  <div
                                    key={attachment.id}
                                    className="flex items-center gap-2 rounded-lg border bg-gray-50 px-3 py-2 text-sm"
                                  >
                                    {getFileIcon({
                                      fileType: attachment.fileType,
                                    })}
                                    <span className="max-w-32 truncate text-black">
                                      {attachment.fileName}
                                    </span>
                                    <span className="text-gray-500">
                                      ({formatFileSize(attachment.size)})
                                    </span>
                                    <Button
                                      type="button"
                                      size="icon"
                                      variant="ghost"
                                      className="h-8 w-8 rounded-full flex-shrink-0"
                                      onClick={() => handleDownload(attachment)}
                                    >
                                      <Download className="h-4 w-4" />
                                      <span className="sr-only">Download</span>
                                    </Button>
                                  </div>
                                ))}
                              </div>
                            </>
                          )}

                          <div className="mt-3 text-right text-xs text-neutral-500">
                            {m.createdAt
                              ? new Date(m.createdAt).toLocaleTimeString([], {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })
                              : m.timestamp}
                          </div>
                        </div>
                        {/* Reply button on hover */}
                        <button
                          onClick={() => {
                            setReplyingTo({ message: m });
                            setTimeout(() => textareaRef.current?.focus(), 0);
                          }}
                          className="hidden group-hover:inline-flex text-xs text-neutral-500 hover:text-neutral-800 px-2 py-1 rounded transition-colors"
                          title="Reply to this message (Ctrl+R for last message)"
                        >
                          Reply
                        </button>
                      </div>
                    </div>
                  </div>
                ))}

                <div ref={messagesEndRef} />
              </div>
            </ScrollArea>

            {/* Composer */}
            <footer className="border-t bg-white px-3 md:px-6 py-3">
              {/* Reply preview above composer */}
              {replyingTo && (
                <div className="flex items-center justify-between bg-neutral-100 border-l-4 border-emerald-500 px-3 py-2 rounded-md mb-2">
                  <div className="text-sm text-neutral-700 truncate max-w-[80%]">
                    Replying to
                    <span className="font-medium">
                      {replyingTo.message.senderId === user?.userId
                        ? "yourself"
                        : activeConversation.otherParticipant.name}
                    </span>
                    : {replyingTo.message.content}
                  </div>
                  <button
                    onClick={() => setReplyingTo(null)}
                    className="text-neutral-500 hover:text-neutral-800 text-xs"
                  >
                    ✕
                  </button>
                </div>
              )}

              {files.length > 0 && (
                <div>
                  <div className="text-sm font-medium text-blue-700 flex items-center gap-2">
                    <Paperclip className="h-4 w-4" />
                    {files.length} file{files.length > 1 ? "s" : ""} attached
                  </div>
                  <div className="mb-3 flex flex-wrap gap-2">
                    {files.map((file, index) => (
                      <div
                        key={index}
                        className="flex items-center gap-2 rounded-lg border bg-gray-50 px-3 py-2 text-sm"
                      >
                        {getFileIcon({ fileType: file.type })}
                        <span className="max-w-32 truncate text-black">
                          {file.name}
                        </span>
                        <span className="text-gray-500">
                          ({formatFileSize(file.size)})
                        </span>
                        <Button
                          variant="secondary"
                          size="sm"
                          className="h-6 w-6 p-0"
                          onClick={() => removeFile(index)}
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2 rounded-xl border bg-neutral-50 px-3 py-2">
                <Textarea
                  ref={textareaRef}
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
                  placeholder={
                    files.length > 0
                      ? "Add a caption ..."
                      : "Send a message...."
                  }
                  rows={1}
                  className="border-1 bg-transparent focus-visible:ring-0 text-black placeholder:text-neutral-500 flex-1 resize-none max-h-20"
                />
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="icon" className="rounded-full">
                    <Smile className="h-5 w-5 text-neutral-700" />
                    <span className="sr-only">Add emoji</span>
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="rounded-full"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={loading}
                  >
                    <Paperclip className="h-5 w-5 text-neutral-700" />
                    <span className="sr-only">Attach file</span>
                  </Button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.txt"
                    onChange={handleFileSelect}
                    className="hidden"
                  />

                  <Button
                    onClick={handleSendMessage}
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

// Helper function to format file size
const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return (
    Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i]
  );
};

// Helper function to get file type icon or preview
const getFilePreview = (attachment: any) => {
  if (attachment.fileType?.startsWith("image/") && attachment.fileUrl) {
    // Convert Google Drive URL to direct view link
    if (attachment.fileUrl.includes("drive.google.com")) {
      const fileIdMatch = attachment.fileUrl.match(/\/d\/([a-zA-Z0-9_-]+)/);
      if (fileIdMatch) {
        return `https://drive.google.com/uc?export=view&id=${fileIdMatch[1]}`;
      }
    }
    return attachment.fileUrl;
  }
  return null;
};

function AttachmentTile({ attachment }: { attachment: any }) {
  const isImage = attachment.fileType?.startsWith("image/");

  const handleDownload = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      if (attachment.downloadLink) {
        // Create a temporary link and trigger download
        const link = document.createElement("a");
        link.href = attachment.downloadLink;
        link.download = attachment.fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        toast.info("Download started");
      } else {
        toast.error("Download failed: Download link not available");
      }
    } catch (error) {
      toast.error(
        "Download failed: An error occurred while downloading the file"
      );
    }
  };

  return (
    <div className="overflow-hidden rounded-xl border bg-white">
      {isImage ? (
        <Dialog>
          <DialogTrigger asChild>
            <button className="group block w-full">
              <div className="relative aspect-[7/4] w-full overflow-hidden bg-neutral-100">
                <Image
                  src={
                    getFilePreview(attachment) ||
                    "/placeholder.svg?height=160&width=280"
                  }
                  alt={attachment.fileName}
                  width={280}
                  height={160}
                  className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                />
              </div>
              <div className="flex items-center justify-between px-4 py-3">
                <div className="flex-1 min-w-0">
                  <span className="truncate text-sm text-neutral-800 block">
                    {attachment.fileName}
                  </span>
                  <span className="text-xs text-neutral-500">
                    {formatFileSize(attachment.fileSize)}
                  </span>
                </div>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 rounded-full flex-shrink-0"
                  onClick={handleDownload}
                >
                  <Download className="h-4 w-4" />
                  <span className="sr-only">Download</span>
                </Button>
              </div>
            </button>
          </DialogTrigger>
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle className="text-base">
                {attachment.fileName}
              </DialogTitle>
            </DialogHeader>
            <div className="relative w-full overflow-hidden rounded-lg bg-neutral-100">
              <Image
                src={getFilePreview(attachment) || "/placeholder.svg"}
                alt={attachment.fileName}
                width={800}
                height={600}
                className="h-auto w-full"
              />
            </div>
          </DialogContent>
        </Dialog>
      ) : (
        // Non-image file
        <div className="p-4">
          <div className="flex items-center gap-3">
            <div className="flex-shrink-0 w-10 h-10 bg-neutral-200 rounded-lg flex items-center justify-center">
              <Paperclip className="h-5 w-5 text-neutral-600" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-neutral-900 truncate">
                {attachment.fileName}
              </p>
              <p className="text-xs text-neutral-500">
                {formatFileSize(attachment.fileSize)}
              </p>
            </div>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="h-8 w-8 rounded-full flex-shrink-0"
              onClick={handleDownload}
            >
              <Download className="h-4 w-4" />
              <span className="sr-only">Download</span>
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
