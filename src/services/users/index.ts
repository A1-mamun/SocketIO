/* eslint-disable @typescript-eslint/no-explicit-any */
import { cookies } from "next/headers";
export const getAllUsers = async () => {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_BASE_API}/auth/users`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${(await cookies()).get("accessToken")?.value}`,
        "Content-Type": "application/json",
      },
    });

    const result = await res.json();
    return result;
  } catch (error: any) {
    return Error(error);
  }
};
