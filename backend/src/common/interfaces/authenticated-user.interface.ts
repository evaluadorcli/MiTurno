export interface AuthenticatedUser {
  id: string;
  username: string;
  role: string;
  hospitalId: string | null;
}
