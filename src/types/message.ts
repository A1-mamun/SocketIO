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
    replyToId?: string | null;

    // Relations
    attachments: {
      id: string;
      fileUrl: string;
      fileType?: string | null;
      fileName?: string | null;
      fileSize?: number | null;
      googleDriveFileId?: string | null;
      downloadLink?: string | null;
      createdAt: Date;
    }[];
  };
};
