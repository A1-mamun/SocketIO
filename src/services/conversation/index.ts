/* eslint-disable @typescript-eslint/no-explicit-any */
"use server";
import { cookies } from "next/headers";
export const initiateConversation = async ({ id }: { id: string }) => {
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_BASE_API}/conversation/initiate/${id}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${
            (await cookies()).get("accessToken")?.value
          }`,
          "Content-Type": "application/json",
        },
      }
    );

    const result = await res.json();
    return result;
  } catch (error: any) {
    return Error(error);
  }
};

export const getAllConversations = async () => {
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_BASE_API}/conversation/conversations`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${
            (await cookies()).get("accessToken")?.value
          }`,
          "Content-Type": "application/json",
        },
      }
    );

    const result = await res.json();
    return result;
  } catch (error: any) {
    return Error(error);
  }
};

export const getConversationById = async (id: string) => {
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_BASE_API}/conversation/${id}/messages`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${
            (await cookies()).get("accessToken")?.value
          }`,
          "Content-Type": "application/json",
        },
      }
    );

    const result = await res.json();
    return result;
  } catch (error: any) {
    return Error(error);
  }
};

export const sendMessageToConversation = async (
  conversationId: string,
  formData: FormData
) => {
  try {
    console.log("Conversation ID:", conversationId);
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_BASE_API}/conversation/${conversationId}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${
            (await cookies()).get("accessToken")?.value
          }`,
        },
        body: formData,
      }
    );

    // if (!res.ok) {
    //   throw new Error("Failed to send message");
    // }

    console.log("Response Status:", res.status);

    const result = await res.json();
    return result;
  } catch (error: any) {
    return Error(error);
  }
};
