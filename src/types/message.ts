// socket.types.ts
export enum MessageStatus {
  SENT,
  DELIVERED,
  SEEN,
  DELETED,
}

export type MessagePayload = {
  message: {
    id: string;
    content: string | null;
    status: MessageStatus;
    createdAt: Date;
    conversationId: string;
    senderId: string;
  };
};
