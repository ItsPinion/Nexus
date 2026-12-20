import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { io, type Socket } from "socket.io-client";
import { MessageCircle } from "lucide-react";
import { useAuth } from "../auth/AuthContext";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import { ApiError, apiRequest } from "../api/client";
import {
  Alert,
  Badge,
  Button,
  Dialog,
  EmptyState,
  PageHeader,
  Panel,
  TextField,
} from "../components/ui";

const API_URL = (
  import.meta.env.VITE_API_URL ??
  (import.meta.env.DEV ? "http://localhost:3000" : "")
).replace(/\/$/, "");
const SOCKET_URL = (
  import.meta.env.VITE_SOCKET_URL ??
  (import.meta.env.DEV ? "http://localhost:3000" : window.location.origin)
).replace(/\/$/, "");
const PAGE_SIZE = 50;

type Message = {
  id: string;
  conversationId: string;
  body: string;
  imageUrl: string | null;
  createdAt: string;
  sender: { id: string; displayName: string };
};
type Member = { id: string; displayName: string; role: "owner" | "member" };
type DirectoryUser = { id: string; displayName: string };
type Conversation = {
  id: string;
  kind: "direct" | "group";
  title: string | null;
  createdAt: string;
  updatedAt: string;
  members: Member[];
  lastMessage: Message | null;
  unreadCount: number;
};
type Receipt = {
  messageId: string;
  recipientId: string;
  deliveredAt: string | null;
  readAt: string | null;
};
type History = {
  messages: Message[];
  nextCursor: string | null;
  hasMore: boolean;
};
type SocketAck =
  | { ok: true; data: Message }
  | { ok: false; error: { code: string; message: string } };

function upsertMessage(current: Message[], next: Message): Message[] {
  if (current.some((message) => message.id === next.id)) return current;
  return [...current, next].sort(
    (a, b) =>
      a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id),
  );
}
function getConversationName(
  conversation: Conversation,
  currentUserId?: string,
) {
  if (conversation.kind === "group")
    return conversation.title || "Untitled group";
  return (
    conversation.members.find((member) => member.id !== currentUserId)
      ?.displayName || "Direct conversation"
  );
}
function getConversationInitial(
  conversation: Conversation,
  currentUserId?: string,
) {
  return getConversationName(conversation, currentUserId)
    .slice(0, 1)
    .toUpperCase();
}

export function ChatPage() {
  const { user, accessToken, refreshAccessToken } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [draft, setDraft] = useState("");
  const [messageImageUrl, setMessageImageUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [sending, setSending] = useState(false);
  const [connection, setConnection] = useState<
    "connecting" | "connected" | "disconnected"
  >("connecting");
  const [error, setError] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [conversationKind, setConversationKind] = useState<"direct" | "group">(
    "direct",
  );
  const [participantQuery, setParticipantQuery] = useState("");
  const [participantResults, setParticipantResults] = useState<DirectoryUser[]>(
    [],
  );
  const [selectedParticipants, setSelectedParticipants] = useState<
    DirectoryUser[]
  >([]);
  const [participantSearchLoading, setParticipantSearchLoading] =
    useState(false);
  const [participantSearchError, setParticipantSearchError] = useState("");
  const [groupTitle, setGroupTitle] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");
  const [onlineUserIds, setOnlineUserIds] = useState<string[]>([]);
  const [typingUserIds, setTypingUserIds] = useState<string[]>([]);
  const [receipts, setReceipts] = useState<
    Record<string, Record<string, Receipt>>
  >({});
  const lastTypingSentAt = useRef(0);
  const socketRef = useRef<Socket | null>(null);
  const lastSelectedIdRef = useRef<string | null>(null);
  const selectedIdRef = useRef<string | null>(null);
  selectedIdRef.current = selectedId;

  const authenticatedRequest = useCallback(
    async <T,>(path: string, options: RequestInit = {}) => {
      if (!accessToken) throw new ApiError("Authentication is required.", 401);
      try {
        return await apiRequest<T>(path, options, accessToken);
      } catch (cause) {
        if (!(cause instanceof ApiError) || cause.status !== 401) throw cause;
        const freshToken = await refreshAccessToken();
        if (!freshToken) throw cause;
        return apiRequest<T>(path, options, freshToken);
      }
    },
    [accessToken, refreshAccessToken],
  );

  useEffect(() => {
    const query = participantQuery.trim();
    if (!dialogOpen || query.length < 2) {
      setParticipantResults([]);
      setParticipantSearchLoading(false);
      setParticipantSearchError("");
      return;
    }

    let active = true;
    const timeout = window.setTimeout(() => {
      setParticipantSearchLoading(true);
      setParticipantSearchError("");
      void authenticatedRequest<{ users: DirectoryUser[] }>(
        "/api/v1/users/directory?q=" + encodeURIComponent(query),
      )
        .then((result) => {
          if (active) setParticipantResults(result.users);
        })
        .catch((cause) => {
          if (active) {
            setParticipantSearchError(
              cause instanceof Error ? cause.message : "People search failed.",
            );
          }
        })
        .finally(() => {
          if (active) setParticipantSearchLoading(false);
        });
    }, 250);

    return () => {
      active = false;
      window.clearTimeout(timeout);
    };
  }, [authenticatedRequest, dialogOpen, participantQuery]);

  const loadConversations = useCallback(async () => {
    try {
      const result = await authenticatedRequest<{
        conversations: Conversation[];
      }>("/api/v1/conversations");
      setConversations(result.conversations);
      setSelectedId((current) =>
        current && result.conversations.some((item) => item.id === current)
          ? current
          : (result.conversations[0]?.id ?? null),
      );
      setError("");
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Conversations could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, [authenticatedRequest]);

  const loadHistory = useCallback(
    async (conversationId: string, cursor?: string) => {
      const query = new URLSearchParams({ limit: String(PAGE_SIZE) });
      if (cursor) query.set("cursor", cursor);
      const result = await authenticatedRequest<History>(
        `/api/v1/conversations/${conversationId}/messages?${query.toString()}`,
      );
      if (cursor) setMessages((current) => [...result.messages, ...current]);
      else setMessages(result.messages);
      setNextCursor(result.nextCursor);
      setHasMore(result.hasMore);
      const socket = socketRef.current;
      if (
        !cursor &&
        socket?.connected &&
        selectedIdRef.current === conversationId
      ) {
        const incomingIds = result.messages
          .filter((message) => message.sender.id !== user?.id)
          .map((message) => message.id);
        if (incomingIds.length > 0) {
          socket.emit("messages:delivered", { messageIds: incomingIds });
        }
        const latest = result.messages.at(-1);
        if (latest) {
          socket.emit("message:read", {
            conversationId,
            lastReadMessageId: latest.id,
          });
        }
      }
    },
    [authenticatedRequest, user?.id],
  );

  useEffect(() => {
    void loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    const handleOffline = () => {
      setConnection("disconnected");
      socketRef.current?.disconnect();
    };
    const handleOnline = () => {
      const socket = socketRef.current;
      if (!socket) return;
      setConnection("connecting");
      socket.connect();
    };

    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);
    if (!navigator.onLine) handleOffline();

    return () => {
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online", handleOnline);
    };
  }, []);

  useEffect(() => {
    if (!accessToken) return;
    const socket = io(SOCKET_URL, {
      autoConnect: false,
      auth: { token: accessToken },
      path: "/api/socket-io",
      // Vercel WebSocket sessions have a bounded lifetime; reconnect to any
      // available function instance and reload persisted state on connect.
      transports: ["websocket"],
      reconnection: true,
      reconnectionAttempts: Infinity,
    });
    socketRef.current = socket;

    const onConnect = () => {
      setConnection("connected");
      void loadConversations();
      const selected = selectedIdRef.current;
      if (selected) {
        socket.emit("conversation:join", { conversationId: selected });
        void loadHistory(selected).catch((cause) =>
          setError(
            cause instanceof Error
              ? cause.message
              : "Message history could not be loaded.",
          ),
        );
      }
    };
    const onDisconnect = () => {
      setConnection("disconnected");
      setOnlineUserIds([]);
      setTypingUserIds([]);
    };
    const onConnectError = async (cause: Error) => {
      setConnection("disconnected");
      if (cause.message !== "UNAUTHENTICATED") return;
      const freshToken = await refreshAccessToken();
      if (!freshToken) return;
      socket.auth = { token: freshToken };
      socket.connect();
    };
    const onMessage = (message: Message) => {
      setConversations((current) =>
        current
          .map((item) =>
            item.id === message.conversationId
              ? { ...item, updatedAt: message.createdAt, lastMessage: message }
              : item,
          )
          .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
      );
      if (message.sender.id !== user?.id) {
        socket.emit("messages:delivered", { messageIds: [message.id] });
      }
      if (selectedIdRef.current === message.conversationId) {
        setMessages((current) => upsertMessage(current, message));
        if (message.sender.id !== user?.id) {
          socket.emit("message:read", {
            conversationId: message.conversationId,
            lastReadMessageId: message.id,
          });
        }
      }
    };
    const onPresenceSync = (payload: {
      users: { userId: string; online: boolean }[];
    }) => {
      setOnlineUserIds(
        payload.users.filter((item) => item.online).map((item) => item.userId),
      );
    };
    const onPresenceChanged = (payload: {
      userId: string;
      online: boolean;
    }) => {
      setOnlineUserIds((current) =>
        payload.online
          ? [...new Set([...current, payload.userId])]
          : current.filter((id) => id !== payload.userId),
      );
    };
    const onTyping = (payload: {
      conversationId: string;
      userId: string;
      active: boolean;
    }) => {
      if (selectedIdRef.current !== payload.conversationId) return;
      setTypingUserIds((current) =>
        payload.active
          ? [...new Set([...current, payload.userId])]
          : current.filter((id) => id !== payload.userId),
      );
    };
    const onReceipt = (receipt: Receipt) => {
      setReceipts((current) => ({
        ...current,
        [receipt.messageId]: {
          ...(current[receipt.messageId] ?? {}),
          [receipt.recipientId]: receipt,
        },
      }));
    };
    const onUnread = (payload: {
      conversationId: string;
      unreadCount: number;
    }) => {
      setConversations((current) =>
        current.map((item) =>
          item.id === payload.conversationId
            ? { ...item, unreadCount: payload.unreadCount }
            : item,
        ),
      );
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("connect_error", onConnectError);
    socket.on("message:new", onMessage);
    socket.on("presence:sync", onPresenceSync);
    socket.on("presence:changed", onPresenceChanged);
    socket.on("conversation:typing", onTyping);
    socket.on("message:receipt", onReceipt);
    socket.on("conversation:unread", onUnread);
    socket.connect();

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("connect_error", onConnectError);
      socket.off("message:new", onMessage);
      socket.off("presence:sync", onPresenceSync);
      socket.off("presence:changed", onPresenceChanged);
      socket.off("conversation:typing", onTyping);
      socket.off("message:receipt", onReceipt);
      socket.off("conversation:unread", onUnread);
      socket.disconnect();
      if (socketRef.current === socket) socketRef.current = null;
    };
  }, [accessToken, loadConversations, loadHistory, refreshAccessToken]);

  useEffect(() => {
    const previousId = lastSelectedIdRef.current;
    if (previousId && previousId !== selectedId) {
      socketRef.current?.emit("typing:stop", { conversationId: previousId });
    }
    lastSelectedIdRef.current = selectedId;
    setTypingUserIds([]);
    setMessages([]);
    setNextCursor(null);
    setHasMore(false);
    if (!selectedId) return;
    const socket = socketRef.current;
    if (socket?.connected) {
      socket.emit(
        "conversation:join",
        { conversationId: selectedId },
        (response: SocketAck) => {
          if (!response?.ok) {
            setError(
              response?.error?.message ||
                "Conversation access could not be verified.",
            );
            if (response?.error?.code === "UNAUTHENTICATED") {
              void refreshAccessToken();
            }
          }
        },
      );
    }
    void loadHistory(selectedId).catch((cause) => {
      setError(
        cause instanceof Error
          ? cause.message
          : "Message history could not be loaded.",
      );
    });
  }, [selectedId, loadHistory, refreshAccessToken]);

  async function handleCreateConversation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreateError("");
    const participantIds = [
      ...new Set(selectedParticipants.map((participant) => participant.id)),
    ];
    if (participantIds.length === 0) {
      setCreateError("Search for and select at least one person.");
      return;
    }
    if (conversationKind === "direct" && participantIds.length !== 1) {
      setCreateError("A direct conversation accepts exactly one participant.");
      return;
    }
    setCreating(true);
    try {
      const body =
        conversationKind === "direct"
          ? { kind: "direct" as const, participantId: participantIds[0] }
          : {
              kind: "group" as const,
              title: groupTitle.trim(),
              participantIds,
            };
      const result = await authenticatedRequest<{ conversation: Conversation }>(
        "/api/v1/conversations",
        {
          method: "POST",
          body: JSON.stringify(body),
        },
      );
      setConversations((current) => [
        result.conversation,
        ...current.filter((item) => item.id !== result.conversation.id),
      ]);
      setSelectedId(result.conversation.id);
      setDialogOpen(false);
      setParticipantQuery("");
      setParticipantResults([]);
      setSelectedParticipants([]);
      setParticipantSearchError("");
      setGroupTitle("");
      setError("");
    } catch (cause) {
      setCreateError(
        cause instanceof Error
          ? cause.message
          : "The conversation could not be created.",
      );
    } finally {
      setCreating(false);
    }
  }

  function handleDraftChange(value: string) {
    setDraft(value);
    const socket = socketRef.current;
    if (!selectedId || !socket?.connected) return;
    if (!value.trim()) {
      socket.emit("typing:stop", { conversationId: selectedId });
      return;
    }
    const now = Date.now();
    if (now - lastTypingSentAt.current >= 1800) {
      socket.emit("typing:start", { conversationId: selectedId });
      lastTypingSentAt.current = now;
    }
  }

  async function handleSend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = draft.trim();
    const socket = socketRef.current;
    if (!body || !selectedId || !socket?.connected || sending) return;
    socket.emit("typing:stop", { conversationId: selectedId });
    lastTypingSentAt.current = 0;
    setTypingUserIds([]);
    setSending(true);
    setError("");
    try {
      const ack = await new Promise<SocketAck>((resolve, reject) => {
        const timeout = window.setTimeout(
          () =>
            reject(
              new Error("The message send timed out. Reconnect and retry."),
            ),
          10000,
        );
        socket.emit(
          "message:send",
          {
            conversationId: selectedId,
            clientMessageId: crypto.randomUUID(),
            body,
            imageUrl: messageImageUrl.trim() || null,
          },
          (response: SocketAck) => {
            window.clearTimeout(timeout);
            resolve(response);
          },
        );
      });
      if (!ack.ok) {
        if (ack.error.code === "UNAUTHENTICATED") {
          const refreshed = await refreshAccessToken();
          if (!refreshed) {
            throw new Error("Your session has expired. Sign in again.");
          }
          throw new Error(
            "Your session was refreshed. Retry sending the message.",
          );
        }
        throw new Error(ack.error.message);
      }
      setMessages((current) => upsertMessage(current, ack.data));
      setDraft("");
      setMessageImageUrl("");
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "The message could not be sent.",
      );
    } finally {
      setSending(false);
    }
  }

  async function handleLoadOlder() {
    if (!selectedId || !nextCursor || loadingOlder) return;
    setLoadingOlder(true);
    try {
      await loadHistory(selectedId, nextCursor);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Older messages could not be loaded.",
      );
    } finally {
      setLoadingOlder(false);
    }
  }

  const selected = conversations.find((item) => item.id === selectedId) ?? null;
  const onlineMemberCount =
    selected?.members.filter((member) => onlineUserIds.includes(member.id))
      .length ?? 0;
  const typingNames =
    selected?.members
      .filter((member) => typingUserIds.includes(member.id))
      .map((member) => member.displayName) ?? [];

  return (
    <>
      <PageHeader
        eyebrow="Collaboration"
        title="Team chat"
        description="Persistent direct and group conversations, backed by PostgreSQL and live Socket.IO delivery."
        actions={
          <Button
            variant="primary"
            onClick={() => {
              setCreateError("");
              setParticipantQuery("");
              setParticipantResults([]);
              setSelectedParticipants([]);
              setParticipantSearchError("");
              setDialogOpen(true);
            }}
          >
            New conversation
          </Button>
        }
      />
      {error && <Alert>{error}</Alert>}
      <div className="chat-workspace">
        <Panel className="chat-sidebar">
          <div className="chat-sidebar-heading">
            <div>
              <p className="eyebrow">INBOX</p>
              <h2>Conversations</h2>
            </div>
            <Badge tone={connection === "connected" ? "success" : "warning"}>
              {connection === "connected"
                ? "Live"
                : connection === "connecting"
                  ? "Connecting"
                  : "Offline"}
            </Badge>
          </div>
          <div className="chat-conversation-list">
            {loading ? (
              <p className="muted">Loading conversations…</p>
            ) : conversations.length === 0 ? (
              <div className="chat-list-empty">
                No conversations yet. Start a direct or group chat.
              </div>
            ) : (
              conversations.map((conversation) => (
                <button
                  className={`chat-conversation ${conversation.id === selectedId ? "active" : ""}`}
                  key={conversation.id}
                  type="button"
                  onClick={() => setSelectedId(conversation.id)}
                >
                  <span className="chat-avatar">
                    {getConversationInitial(conversation, user?.id)}
                  </span>
                  <span className="chat-conversation-copy">
                    <strong>
                      {getConversationName(conversation, user?.id)}
                    </strong>
                    <span>
                      {conversation.lastMessage?.body ||
                        (conversation.lastMessage?.imageUrl
                          ? "Shared image link"
                          : null) ||
                        (conversation.kind === "group"
                          ? "Group conversation"
                          : "No messages yet")}
                    </span>
                  </span>
                  <span className="chat-conversation-meta">
                    {conversation.kind === "group" ? "GROUP" : "DIRECT"}
                  </span>
                  {conversation.unreadCount > 0 && (
                    <span
                      className="chat-unread-count"
                      aria-label={
                        String(conversation.unreadCount) + " unread messages"
                      }
                    >
                      {conversation.unreadCount > 99
                        ? "99+"
                        : conversation.unreadCount}
                    </span>
                  )}
                </button>
              ))
            )}
          </div>
        </Panel>

        <Panel className="chat-thread-panel">
          {selected ? (
            <>
              <header className="chat-thread-header">
                <div className="chat-thread-identity">
                  <span className="chat-avatar">
                    {getConversationInitial(selected, user?.id)}
                  </span>
                  <div>
                    <h2>{getConversationName(selected, user?.id)}</h2>
                    <p>
                      {selected.members.length}{" "}
                      {selected.members.length === 1 ? "member" : "members"} ·{" "}
                      {onlineMemberCount} online
                    </p>
                    {typingNames.length > 0 && (
                      <p className="chat-typing-indicator">
                        {typingNames.length === 1
                          ? typingNames[0] + " is typing…"
                          : typingNames.length + " people are typing…"}
                      </p>
                    )}
                  </div>
                </div>
                <Badge tone={selected.kind === "group" ? "accent" : "neutral"}>
                  {selected.kind}
                </Badge>
              </header>
              <div
                className="chat-message-list"
                aria-live="polite"
                aria-relevant="additions"
              >
                {hasMore && (
                  <div className="chat-load-older">
                    <Button
                      size="sm"
                      onClick={handleLoadOlder}
                      disabled={loadingOlder}
                    >
                      {loadingOlder ? "Loading…" : "Load older messages"}
                    </Button>
                  </div>
                )}
                {messages.length === 0 ? (
                  <EmptyState
                    icon="◌"
                    title="Start the conversation"
                    description="Messages are stored before they are acknowledged or delivered."
                  />
                ) : (
                  messages.map((message) => {
                    const own = message.sender.id === user?.id;
                    const receiptEntries = own
                      ? Object.values(receipts[message.id] ?? {})
                      : [];
                    const readCount = receiptEntries.filter(
                      (receipt) => receipt.readAt,
                    ).length;
                    const deliveredCount = receiptEntries.filter(
                      (receipt) => receipt.deliveredAt,
                    ).length;
                    return (
                      <article
                        className={`chat-message-row ${own ? "own" : ""}`}
                        key={message.id}
                      >
                        {!own && (
                          <span className="chat-message-avatar">
                            {message.sender.displayName
                              .slice(0, 1)
                              .toUpperCase()}
                          </span>
                        )}
                        <div className="chat-message-content">
                          {!own && (
                            <strong>{message.sender.displayName}</strong>
                          )}
                          <p>{message.body}</p>
                          {message.imageUrl && (
                            <a
                              className="chat-image-link"
                              href={message.imageUrl}
                              target="_blank"
                              rel="noreferrer"
                            >
                              <img
                                src={message.imageUrl}
                                alt="Message image"
                                loading="lazy"
                                onError={(e) => {
                                  e.currentTarget.style.display = "none";
                                }}
                              />
                              <span>Open image</span>
                            </a>
                          )}
                          <time dateTime={message.createdAt}>
                            {new Date(message.createdAt).toLocaleString()}
                          </time>
                          {own && (
                            <span className="chat-receipt-status">
                              {readCount > 0
                                ? "Read by " + readCount
                                : deliveredCount > 0
                                  ? "Delivered to " + deliveredCount
                                  : "Sent"}
                            </span>
                          )}
                        </div>
                      </article>
                    );
                  })
                )}
              </div>
              <form className="chat-composer" onSubmit={handleSend}>
                <label className="sr-only" htmlFor="chat-message">
                  Write a message
                </label>
                <label className="sr-only" htmlFor="chat-message-image-url">
                  External image URL
                </label>
                <Input
                  id="chat-message-image-url"
                  type="url"
                  maxLength={2048}
                  value={messageImageUrl}
                  onChange={(e) => setMessageImageUrl(e.target.value)}
                  placeholder="Optional image URL (https://…)"
                  disabled={connection !== "connected"}
                />
                <Textarea
                  id="chat-message"
                  value={draft}
                  onChange={(event) => handleDraftChange(event.target.value)}
                  onBlur={() => {
                    if (selectedId) {
                      socketRef.current?.emit("typing:stop", {
                        conversationId: selectedId,
                      });
                      lastTypingSentAt.current = 0;
                    }
                  }}
                  placeholder={
                    connection === "connected"
                      ? "Write a message…"
                      : "Reconnect to send messages"
                  }
                  maxLength={5000}
                  rows={2}
                  disabled={connection !== "connected"}
                />
                <Button
                  type="submit"
                  variant="primary"
                  disabled={
                    !draft.trim() || sending || connection !== "connected"
                  }
                >
                  {sending ? "Sending…" : "Send"}
                </Button>
              </form>
            </>
          ) : (
            <div className="chat-start-state">
              <span className="chat-start-icon" aria-hidden="true">
                <MessageCircle size={22} />
              </span>
              <h2>No conversation selected</h2>
              <p>
                Search registered Nexus users by display name to start a direct
                or group conversation.
              </p>
              <Button
                type="button"
                onClick={() => {
                  setCreateError("");
                  setParticipantQuery("");
                  setParticipantResults([]);
                  setSelectedParticipants([]);
                  setParticipantSearchError("");
                  setDialogOpen(true);
                }}
              >
                Find a teammate
              </Button>
            </div>
          )}
        </Panel>
      </div>

      <Dialog
        open={dialogOpen}
        title="New conversation"
        description="Find people by display name. Email addresses are never shown in search results."
        onClose={() => setDialogOpen(false)}
      >
        <form className="chat-create-form" onSubmit={handleCreateConversation}>
          <div
            className="chat-kind-toggle"
            role="group"
            aria-label="Conversation type"
          >
            <Button
              type="button"
              variant={conversationKind === "direct" ? "primary" : "secondary"}
              onClick={() => {
                setConversationKind("direct");
                setSelectedParticipants((current) => current.slice(0, 1));
              }}
            >
              Direct
            </Button>
            <Button
              type="button"
              variant={conversationKind === "group" ? "primary" : "secondary"}
              onClick={() => setConversationKind("group")}
            >
              Group
            </Button>
          </div>
          {conversationKind === "group" && (
            <TextField
              label="Group name"
              value={groupTitle}
              onChange={(event) => setGroupTitle(event.target.value)}
              minLength={2}
              maxLength={80}
              required
            />
          )}
          <div className="chat-participant-picker">
            <label htmlFor="participant-search">Search teammates</label>
            <Input
              id="participant-search"
              value={participantQuery}
              onChange={(event) => setParticipantQuery(event.target.value)}
              placeholder="Type a display name…"
              autoComplete="off"
            />
            <p className="chat-picker-hint">
              {conversationKind === "direct"
                ? "Choose one person for a direct conversation."
                : "Choose one or more people for a group conversation."}
            </p>
            {selectedParticipants.length > 0 && (
              <div
                className="chat-selected-participants"
                aria-label="Selected participants"
              >
                {selectedParticipants.map((person) => (
                  <button
                    type="button"
                    key={person.id}
                    className="chat-selected-person"
                    aria-label={"Remove " + person.displayName}
                    onClick={() =>
                      setSelectedParticipants((current) =>
                        current.filter((item) => item.id !== person.id),
                      )
                    }
                  >
                    <span>{person.displayName}</span>
                    <span aria-hidden="true">×</span>
                  </button>
                ))}
              </div>
            )}
            {participantQuery.trim().length < 2 ? (
              <p className="chat-directory-message">
                Enter at least two characters to search.
              </p>
            ) : participantSearchLoading ? (
              <p className="chat-directory-message">Searching people…</p>
            ) : participantSearchError ? (
              <p className="chat-directory-message" role="alert">
                {participantSearchError}
              </p>
            ) : participantResults.length === 0 ? (
              <p className="chat-directory-message">
                No matching people found. Only registered Nexus users appear
                here.
              </p>
            ) : (
              <div className="chat-person-results" role="list">
                {participantResults.map((person) => {
                  const selected = selectedParticipants.some(
                    (item) => item.id === person.id,
                  );
                  return (
                    <button
                      type="button"
                      role="listitem"
                      key={person.id}
                      className="chat-person-result"
                      aria-label={
                        (selected ? "Selected " : "Add ") + person.displayName
                      }
                      disabled={
                        selected ||
                        (conversationKind === "direct" &&
                          selectedParticipants.length > 0)
                      }
                      onClick={() => {
                        if (conversationKind === "direct") {
                          setSelectedParticipants([person]);
                        } else {
                          setSelectedParticipants((current) => [
                            ...current,
                            person,
                          ]);
                        }
                      }}
                    >
                      <span className="chat-person-avatar" aria-hidden="true">
                        {person.displayName.slice(0, 1).toUpperCase()}
                      </span>
                      <strong>{person.displayName}</strong>
                      <span>{selected ? "Selected" : "Add"}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          {createError && <Alert>{createError}</Alert>}
          <div className="form-actions">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={creating || selectedParticipants.length === 0}
            >
              {creating ? "Creating…" : "Create conversation"}
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
