export interface User {
  id: string;
  username: string;
  email: string;
  role: string;
  //wallet balance - a Prisma Decimal, so the API usually sends it as a string
  balance?: string | number;
  // Add other user properties here
}

export interface UserState {
  data?: User;
}

export interface UserResponse {
    data: User;
  }  

export interface UpdateUserData {
  // Define the shape of data to be updated
  name?: string;
  email?: string;
  // other fields
}
