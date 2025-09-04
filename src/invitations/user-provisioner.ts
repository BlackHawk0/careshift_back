export const USER_PROVISIONER = Symbol('USER_PROVISIONER');

export interface UserProvisioner {
  existsByEmail(email: string): Promise<boolean>;
  createUserFromInvite(input: {
    email: string;
    password: string;
    roleSlug?: string | null;
    inviteId: string;
    firstName?: string;
    lastName?: string;
  }): Promise<{ id: string }>;
}
