/* eslint-disable @typescript-eslint/no-explicit-any */
"use server";
import Users from "@/components/modules/user/Users";
import { getAllUsers } from "@/services/users";

const UsersPage = async () => {
  const users = await getAllUsers();
  const usersData = users.data || [];

  return (
    <div>
      {usersData.map((user: any) => (
        <Users key={user.id} user={user} />
      ))}
    </div>
  );
};

export default UsersPage;
