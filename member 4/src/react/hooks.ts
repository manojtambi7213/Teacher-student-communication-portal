import { useCallback, useEffect, useState } from "react";
import {
  listAnnouncements,
  subscribeToAnnouncements,
  type AnnouncementWithTeacher,
  type ListAnnouncementsOptions,
} from "../services/announcements.service.ts";
import {
  listAssignments,
  type AssignmentWithTeacher,
  type ListAssignmentsOptions,
} from "../services/assignments.service.ts";
import {
  getUnreadMessageCount,
  listConversation,
  markConversationAsRead,
  subscribeToIncomingMessages,
  type MessageWithProfiles,
} from "../services/messages.service.ts";
import {
  listMySubmissions,
  listSubmissionsForAssignment,
  subscribeToAssignmentSubmissions,
  type SubmissionWithStudent,
} from "../services/submissions.service.ts";
import type { Submission } from "../types/database.types.ts";
import { useAuth } from "./AuthProvider.tsx";

interface AsyncQueryResult<T> {
  data: T;
  loading: boolean;
  error: Error | null;
  reload: () => Promise<void>;
}

function useAsyncQuery<T>(
  initialValue: T,
  fetcher: () => Promise<T>,
  enabled = true,
  subscribe?: (onChange: () => void) => () => void,
): AsyncQueryResult<T> {
  const [data, setData] = useState<T>(initialValue);
  const [loading, setLoading] = useState<boolean>(enabled);
  const [error, setError] = useState<Error | null>(null);

  const reload = useCallback(async () => {
    if (!enabled) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const next = await fetcher();
      setData(next);
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Request failed."));
    } finally {
      setLoading(false);
    }
  }, [enabled, fetcher]);

  useEffect(() => {
    void reload();
  }, [reload]);

  useEffect(() => {
    if (!enabled || !subscribe) return;
    return subscribe(() => {
      void reload();
    });
  }, [enabled, subscribe, reload]);

  return { data, loading, error, reload };
}

export function useAnnouncements(options: ListAnnouncementsOptions = {}) {
  const { client, user } = useAuth();
  const { subject, priority, teacherId, limit, offset } = options;

  const fetcher = useCallback(
    () => listAnnouncements(client, { subject, priority, teacherId, limit, offset }),
    [client, subject, priority, teacherId, limit, offset],
  );

  const subscribe = useCallback(
    (onChange: () => void) => subscribeToAnnouncements(client, onChange),
    [client],
  );

  return useAsyncQuery<AnnouncementWithTeacher[]>([], fetcher, Boolean(user), subscribe);
}

export function useAssignments(options: ListAssignmentsOptions = {}) {
  const { client, user } = useAuth();
  const { status, subject, teacherId } = options;

  const fetcher = useCallback(
    () => listAssignments(client, { status, subject, teacherId }),
    [client, status, subject, teacherId],
  );

  return useAsyncQuery<AssignmentWithTeacher[]>([], fetcher, Boolean(user));
}

export function useMySubmissions() {
  const { client, user, isStudent } = useAuth();

  const fetcher = useCallback(() => listMySubmissions(client), [client]);

  return useAsyncQuery<Submission[]>([], fetcher, Boolean(user && isStudent));
}

export function useAssignmentSubmissions(assignmentId: string | null) {
  const { client, user, isTeacher } = useAuth();

  const fetcher = useCallback(
    () =>
      assignmentId
        ? listSubmissionsForAssignment(client, assignmentId)
        : Promise.resolve([]),
    [client, assignmentId],
  );

  const subscribe = useCallback(
    (onChange: () => void) =>
      assignmentId ? subscribeToAssignmentSubmissions(client, assignmentId, onChange) : () => undefined,
    [client, assignmentId],
  );

  return useAsyncQuery<SubmissionWithStudent[]>(
    [],
    fetcher,
    Boolean(user && isTeacher && assignmentId),
    subscribe,
  );
}

export function useConversation(peerUserId: string | null) {
  const { client, user } = useAuth();

  const fetcher = useCallback(async () => {
    if (!peerUserId) return [];
    const thread = await listConversation(client, peerUserId);
    await markConversationAsRead(client, peerUserId).catch(() => undefined);
    return thread;
  }, [client, peerUserId]);

  const subscribe = useCallback(
    (onChange: () => void) =>
      user ? subscribeToIncomingMessages(client, user.id, onChange) : () => undefined,
    [client, user],
  );

  return useAsyncQuery<MessageWithProfiles[]>(
    [],
    fetcher,
    Boolean(user && peerUserId),
    subscribe,
  );
}

export function useUnreadMessageCount() {
  const { client, user } = useAuth();

  const fetcher = useCallback(() => getUnreadMessageCount(client), [client]);

  const subscribe = useCallback(
    (onChange: () => void) =>
      user ? subscribeToIncomingMessages(client, user.id, onChange) : () => undefined,
    [client, user],
  );

  return useAsyncQuery<number>(0, fetcher, Boolean(user), subscribe);
}
