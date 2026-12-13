
import { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

import {
    MessageCircle,
    Search,
    Users,
    Camera,
    Video,
    FileText,
    X
} from "lucide-react";

import "./Inbox.css";
import socket from "../../socket";

const DEFAULT_AVATAR =
    "https://cdn-icons-png.flaticon.com/512/149/149071.png";

function formatChatTime(dateValue) {
    if (!dateValue) return "";

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) return "";

    const now = new Date();

    const isToday =
        date.toDateString() === now.toDateString();

    const yesterday = new Date();
    yesterday.setDate(now.getDate() - 1);

    const isYesterday =
        date.toDateString() === yesterday.toDateString();

    if (isToday) {
        return date.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit"
        });
    }

    if (isYesterday) return "Yesterday";

    if (date.getFullYear() === now.getFullYear()) {
        return date.toLocaleDateString([], {
            day: "2-digit",
            month: "short"
        });
    }

    return date.toLocaleDateString([], {
        day: "2-digit",
        month: "short",
        year: "2-digit"
    });
}

function Inbox() {
    const navigate = useNavigate();

    const [chats, setChats] = useState([]);
    const [onlineUsers, setOnlineUsers] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);

    const fetchInbox = useCallback(async () => {
        try {
            const response = await axios.get(
                "https://orbit-backend-94nx.onrender.com/api/message/inbox",
                {
                    headers: {
                        Authorization: `Bearer ${localStorage.getItem("token")}`
                    }
                }
            );

            setChats(
                Array.isArray(response.data)
                    ? response.data
                    : []
            );
        } catch (err) {
            console.log(
                "Inbox Error:",
                err.response?.data || err.message
            );
        } finally {
            setLoading(false);
        }
    }, []);

    // SOCKET + LIVE INBOX
    useEffect(() => {
        const userId = localStorage.getItem("userId");

        if (!userId) {
            setLoading(false);
            return;
        }

        const handleOnlineUsers = (users) => {
            setOnlineUsers(
                Array.isArray(users) ? users.map(String) : []
            );
        };

        const handleConnect = () => {
            socket.emit("join", userId);
        };

        // New message received: refresh latest conversations
        const handleNewMessage = () => {
            fetchInbox();
        };

        // Refresh when user returns to the inbox tab
        const handleVisibilityChange = () => {
            if (document.visibilityState === "visible") {
                fetchInbox();
            }
        };

        const handleWindowFocus = () => {
            fetchInbox();
        };

        socket.on("online-users", handleOnlineUsers);
        socket.on("connect", handleConnect);
        socket.on("receive_message", handleNewMessage);

        if (socket.connected) {
            handleConnect();
        }

        fetchInbox();

        document.addEventListener(
            "visibilitychange",
            handleVisibilityChange
        );

        window.addEventListener("focus", handleWindowFocus);

        return () => {
            socket.off("online-users", handleOnlineUsers);
            socket.off("connect", handleConnect);
            socket.off("receive_message", handleNewMessage);

            document.removeEventListener(
                "visibilitychange",
                handleVisibilityChange
            );

            window.removeEventListener("focus", handleWindowFocus);
        };
    }, [fetchInbox]);

    const isOnline = (id) => {
        return onlineUsers.includes(String(id));
    };

    const getPreview = (chat) => {
        const message = chat.lastMessage || "";

        if (message === "This message was deleted") {
            return {
                text: message,
                icon: null
            };
        }

        if (message === "📷 Photo") {
            return {
                text: "Photo",
                icon: <Camera size={15} />
            };
        }

        if (message === "🎥 Video") {
            return {
                text: "Video",
                icon: <Video size={15} />
            };
        }

        if (message === "📎 File") {
            return {
                text: "File attachment",
                icon: <FileText size={15} />
            };
        }

        return {
            text: message || "Start a conversation",
            icon: null
        };
    };

    const filteredChats = chats.filter((chat) =>
        chat.user?.username
            ?.toLowerCase()
            .includes(search.trim().toLowerCase())
    );

    const onlineCount = chats.filter((chat) =>
        chat.user && isOnline(chat.user._id)
    ).length;

    return (
        <main className="inbox-page">
            <section className="inbox-container">

                {/* HEADER */}
                <header className="inbox-header">
                    <div className="inbox-heading">
                        <div className="inbox-heading-icon">
                            <MessageCircle size={23} />
                        </div>

                        <div>
                            <h1>Messages</h1>
                            <p>Stay connected with your people</p>
                        </div>
                    </div>

                    <div className="inbox-online-summary">
                        <span className="online-dot"></span>
                        {onlineCount} online
                    </div>
                </header>

                {/* SEARCH */}
                <div className="inbox-search">
                    <Search size={19} />

                    <input
                        type="text"
                        placeholder="Search people..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />

                    {search && (
                        <button
                            type="button"
                            className="inbox-search-clear"
                            onClick={() => setSearch("")}
                            aria-label="Clear search"
                        >
                            <X size={17} />
                        </button>
                    )}
                </div>

                {/* LIST HEADING */}
                <div className="inbox-list-heading">
                    <h2>All messages</h2>
                    <span>{filteredChats.length}</span>
                </div>

                {/* LOADING */}
                {loading ? (
                    <div className="inbox-loading">
                        <div className="inbox-spinner"></div>
                        <p>Loading conversations...</p>
                    </div>
                ) : filteredChats.length === 0 ? (

                    /* EMPTY STATE */
                    <div className="inbox-empty">
                        <div className="empty-message-icon">
                            {search
                                ? <Search size={30} />
                                : <MessageCircle size={30} />
                            }
                        </div>

                        <h3>
                            {search
                                ? "No conversations found"
                                : "No messages yet"
                            }
                        </h3>

                        <p>
                            {search
                                ? "Try another username."
                                : "Your conversations will appear here when you start chatting."
                            }
                        </p>
                    </div>

                ) : (

                    /* CHAT LIST */
                    <div className="inbox-chat-list">
                        {filteredChats.map((chat) => {
                            const user = chat.user;

                            if (!user?._id) return null;

                            const online = isOnline(user._id);
                            const preview = getPreview(chat);
                            const unread = Number(chat.unreadCount) || 0;

                            return (
                                <article
                                    key={user._id}
                                    className={`inbox-chat-card ${
                                        unread > 0 ? "has-unread" : ""
                                    }`}
                                    onClick={() =>
                                        navigate(`/chat/${user._id}`)
                                    }
                                    role="button"
                                    tabIndex={0}
                                    onKeyDown={(e) => {
                                        if (
                                            e.key === "Enter" ||
                                            e.key === " "
                                        ) {
                                            navigate(`/chat/${user._id}`);
                                        }
                                    }}
                                >
                                    {/* AVATAR */}
                                    <div className="inbox-avatar-wrap">
                                        <img
                                            src={
                                                user.profileImage ||
                                                DEFAULT_AVATAR
                                            }
                                            alt={user.username || "User"}
                                            className="inbox-avatar"
                                            onError={(e) => {
                                                e.currentTarget.onerror = null;
                                                e.currentTarget.src =
                                                    DEFAULT_AVATAR;
                                            }}
                                        />

                                        {online && (
                                            <span className="inbox-status is-online" />
                                        )}
                                    </div>

                                    {/* USER + MESSAGE */}
                                    <div className="inbox-chat-info">
                                        <div className="inbox-user-top">
                                            <h3>
                                                {user.username || "ORBIT User"}
                                            </h3>

                                            <span className="inbox-chat-time">
                                                {formatChatTime(chat.time)}
                                            </span>
                                        </div>

                                        <div className="inbox-message-bottom">
                                            <p className="inbox-last-message">
                                                {preview.icon && (
                                                    <span className="inbox-preview-icon">
                                                        {preview.icon}
                                                    </span>
                                                )}

                                                <span>{preview.text}</span>
                                            </p>

                                            {unread > 0 && (
                                                <span className="inbox-unread-badge">
                                                    {unread > 99 ? "99+" : unread}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}

                {/* FOOTER */}
                <div className="inbox-footer">
                    <Users size={15} />
                    <span>Your ORBIT conversations</span>
                </div>
            </section>
        </main>
    );
}

export default Inbox;
