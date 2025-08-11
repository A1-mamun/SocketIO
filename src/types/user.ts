export interface IUser {
  userId: string;
  name: string;
  role: "INFLUENCER" | "ADMIN" | "BRAND";
  iat?: number;
  exp?: number;
}
