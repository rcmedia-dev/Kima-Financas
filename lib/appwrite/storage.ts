import { ID, Permission, Role } from "appwrite";
import { getAppwriteBrowserServices } from "./client";
import { appwriteConfig } from "./config";

export async function uploadAttachment(
  file: File,
  userId: string,
  teamId?: string,
): Promise<{ fileId: string; fileName: string }> {
  const { storage } = getAppwriteBrowserServices();
  const permissions = [
    Permission.read(Role.user(userId)),
    Permission.update(Role.user(userId)),
    Permission.delete(Role.user(userId)),
  ];
  if (teamId) {
    permissions.push(
      Permission.read(Role.team(teamId)),
      Permission.update(Role.team(teamId)),
      Permission.delete(Role.team(teamId)),
    );
  }
  const created = await storage.createFile({
    bucketId: appwriteConfig.buckets.attachments,
    fileId: ID.unique(),
    file,
    permissions,
  });
  return { fileId: created.$id, fileName: file.name };
}

export async function deleteAttachment(fileId: string): Promise<void> {
  if (!fileId) return;
  const { storage } = getAppwriteBrowserServices();
  await storage.deleteFile({
    bucketId: appwriteConfig.buckets.attachments,
    fileId,
  });
}

export function getAttachmentViewUrl(fileId: string): string {
  const { storage } = getAppwriteBrowserServices();
  return storage.getFileView({
    bucketId: appwriteConfig.buckets.attachments,
    fileId,
  });
}
