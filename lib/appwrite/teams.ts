import { AppwriteException, ID } from "appwrite";
import { getAppwriteBrowserServices } from "./client";
import { appwriteConfig } from "./config";
import { buildDocumentPermissions } from "./database";

export type TeamMember = {
  id: string;
  userId: string;
  name: string;
  email: string;
  roles: string[];
  confirm: boolean;
  invitedAt: string;
};

function mapMembership(m: {
  $id: string;
  userId: string;
  userName: string;
  userEmail: string;
  roles: string[];
  confirm: boolean;
  invited: string;
  $createdAt: string;
}): TeamMember {
  return {
    id: m.$id,
    userId: m.userId,
    name: m.userName || m.userEmail,
    email: m.userEmail,
    roles: m.roles,
    confirm: m.confirm,
    invitedAt: (m.invited || m.$createdAt || "").slice(0, 10),
  };
}

export async function ensureCompanyTeam(
  companyId: string,
  companyName: string,
  userId: string,
  existingTeamId?: string,
): Promise<string> {
  const { teams, databases } = getAppwriteBrowserServices();
  if (existingTeamId) {
    try {
      await teams.get({ teamId: existingTeamId });
      return existingTeamId;
    } catch (err) {
      if (!(err instanceof AppwriteException && err.code === 404)) throw err;
    }
  }

  let teamId = companyId;
  try {
    const created = await teams.create({
      teamId: companyId,
      name: companyName || "Kima Finance",
    });
    teamId = created.$id;
  } catch (err) {
    if (err instanceof AppwriteException && err.code === 409) {
      const created = await teams.create({
        teamId: ID.unique(),
        name: companyName || "Kima Finance",
      });
      teamId = created.$id;
    } else {
      throw err;
    }
  }

  await databases.updateDocument({
    databaseId: appwriteConfig.databaseId,
    collectionId: appwriteConfig.collections.companies,
    documentId: companyId,
    data: { teamId },
    permissions: buildDocumentPermissions(userId, teamId),
  });

  return teamId;
}

export async function listCompanyTeamMembers(teamId: string): Promise<TeamMember[]> {
  const { teams } = getAppwriteBrowserServices();
  const res = await teams.listMemberships({ teamId });
  return res.memberships.map(mapMembership);
}

export async function inviteCompanyAccountant(
  teamId: string,
  name: string,
  email: string,
): Promise<TeamMember> {
  const { teams } = getAppwriteBrowserServices();
  const redirectUrl = typeof window !== "undefined" ? `${window.location.origin}/accept-invite` : "http://localhost:3000/accept-invite";
  const created = await teams.createMembership({
    teamId,
    roles: ["accountant"],
    email: email.trim().toLowerCase(),
    name: name.trim(),
    url: redirectUrl,
  });
  return mapMembership(created);
}

export async function removeCompanyMember(teamId: string, membershipId: string): Promise<void> {
  const { teams } = getAppwriteBrowserServices();
  await teams.deleteMembership({ teamId, membershipId });
}

export async function acceptCompanyInvite(
  teamId: string,
  membershipId: string,
  userId: string,
  secret: string,
): Promise<void> {
  const { teams } = getAppwriteBrowserServices();
  await teams.updateMembershipStatus({
    teamId,
    membershipId,
    userId,
    secret,
  });
}
