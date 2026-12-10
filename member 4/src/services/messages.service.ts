import type { RealtimeChannel } from "@supabase/supabase-js";
import type { PortalSupabaseClient } from "../lib/supabase.ts";
import type { Message, Profile } from "../types/database.types.ts";
import { PortalBackendError, requireAuthenticatedUserId, throwIfError, unwrapData } from "./errors.ts";

export interface MessageWithProfiles extends Message {
  sender: Pick<Profile, "id" | "full_name" | "role" | "avatar_url"> | null;
  recipient: Pick<Profile, "id" | "full_name" | "role" | "avatar_url"> | null;
}

export interface SendMessageInput {
  recipientId: string;
  body: string;
  subject?: string;
  assignmentId?: string | null;
}

const MESSAGE_SELECT =
  "*, sender:profiles!messages_sender_id_fkey(id, full_name, role, avatar_url), recipient:profiles!messages_recipient_id_fkey(id, full_name, role, avatar_url)";

export async function listConversation(
  client: PortalSupabaseClient,
  peerUserId: string,
  limit = 100,
): Promise<MessageWithProfiles[]> {
  const userId = await requireAuthenticatedUserId(client);
  return unwrapData(
    await client
      .from("messages")
      .select(MESSAGE_SELECT)
      .or(
        `and(sender_id.eq.${userId},recipient_id.eq.${peerUserId}),and(sender_id.eq.${peerUserId},recipient_id.eq.${userId})`,
      )
      .order("created_at", { ascending: true })
      .limit(limit),
    "Unable to load conversation.",
  ) as unknown as MessageWithProfiles[];
}

export async function listInbox(
  client: PortalSupabaseClient,
  limit = 50,
): Promise<MessageWithProfiles[]> {
  const userId = await requireAuthenticatedUserId(client);
  return unwrapData(
    await client
      .from("messages")
      .select(MESSAGE_SELECT)
      .eq("recipient_id", userId)
      .order("created_at", { ascending: false })
      .limit(limit),
    "Unable to load inbox messages.",
  ) as unknown as MessageWithProfiles[];
}

export async function listSentMessages(
  client: PortalSupabaseClient,
  limit = 50,
): Promise<MessageWithProfiles[]> {
  const userId = await requireAuthenticatedUserId(client);
  return unwrapData(
    await client
      .from("messages")
      .select(MESSAGE_SELECT)
      .eq("sender_id", userId)
      .order("created_at", { ascending: false })
      .limit(limit),
    "Unable to load sent messages.",
  ) as unknown as MessageWithProfiles[];
}

export async function getUnreadMessageCount(client: PortalSupabaseClient): Promise<number> {
  const userId = await requireAuthenticatedUserId(client);
  const { count, error } = await client
    .from("messages")
    .select("id", { count: "exact", head: true })
    .eq("recipient_id", userId)
    .eq("is_read", false);

  throwIfError(error, "Unable to count unread messages.");
  return count ?? 0;
}

export async function sendMessage(
  client: PortalSupabaseClient,
  input: SendMessageInput,
): Promise<Message> {
  const senderId = await requireAuthenticatedUserId(client);
  const body = input.body.trim();
  if (!body) {
    throw new PortalBackendError("Message body cannot be empty.", "VALIDATION_ERROR", 400);
  }
  if (input.recipientId === senderId) {
    throw new PortalBackendError("You cannot send a message to yourself.", "VALIDATION_ERROR", 400);
  }

  return unwrapData(
    await client
      .from("messages")
      .insert({
        sender_id: senderId,
        recipient_id: input.recipientId,
        assignment_id: input.assignmentId ?? null,
        subject: input.subject?.trim() ?? "",
        body,
        is_read: false,
      })
      .select("*")
      .single(),
    "Unable to send message.",
  );
}

export async function markMessageAsRead(
  client: PortalSupabaseClient,
  messageId: string,
): Promise<void> {
  const userId = await requireAuthenticatedUserId(client);
  const { error } = await client
    .from("messages")
    .update({ is_read: true, read_at: new Date().toISOString() })
    .eq("id", messageId)
    .eq("recipient_id", userId)
    .eq("is_read", false);

  throwIfError(error, "Unable to mark message as read.");
}

export async function markConversationAsRead(
  client: PortalSupabaseClient,
  peerUserId: string,
): Promise<void> {
  const userId = await requireAuthenticatedUserId(client);
  const { error } = await client
    .from("messages")
    .update({ is_read: true, read_at: new Date().toISOString() })
    .eq("recipient_id", userId)
    .eq("sender_id", peerUserId)
    .eq("is_read", false);

  throwIfError(error, "Unable to mark conversation as read.");
}

export async function deleteMessage(
  client: PortalSupabaseClient,
  messageId: string,
): Promise<void> {
  const userId = await requireAuthenticatedUserId(client);
  const { error } = await client
    .from("messages")
    .delete()
    .eq("id", messageId)
    .eq("sender_id", userId);

  throwIfError(error, "Unable to delete message.");
}

export function subscribeToIncomingMessages(
  client: PortalSupabaseClient,
  userId: string,
  onMessage: (message: Message) => void,
): () => void {
  const channel: RealtimeChannel = client
    .channel(`public:messages:recipient:${userId}`)
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "messages",
        filter: `recipient_id=eq.${userId}`,
      },
      (payload) => {
        onMessage(payload.new as Message);
      },
    )
    .subscribe();

  return () => {
    void client.removeChannel(channel);
  };
}
