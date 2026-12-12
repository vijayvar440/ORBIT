
import { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

import {
    MessageCircle,
    Search,
    Users,
    ArrowRight
} from "lucide-react";

import "./Inbox.css";
import socket from "../../socket";

const DEFAULT_AVATAR =
    "https://cdn-icons-png.flaticon.com/512/149/149071.png";

function Inbox() {

    const navigate = useNavigate();

    const [chats, setChats] = useState([]);
    const [onlineUsers, setOnlineUsers] = useState([]);
    const [search, setSearch] = useState("");

    // ================= FETCH INBOX =================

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

        }

    }, []);

    // ================= SOCKET & INBOX =================

    useEffect(() => {

        const userId = localStorage.getItem("userId");

        if (!userId) {
            console.log("User ID not found");
            return;
        }

        // Listen BEFORE joining
        const handleOnlineUsers = (users) => {

            setOnlineUsers(
                Array.isArray(users)
                    ? users.map(String)
                    : []
            );

        };

        // Join whenever socket connects or reconnects
        const handleConnect = () => {

            console.log("🟢 Inbox Socket Connected:", socket.id);

            socket.emit("join", userId);

        };

        socket.on("online-users", handleOnlineUsers);
        socket.on("connect", handleConnect);

        // Handle already connected socket
        if (socket.connected) {
            handleConnect();
        }

        fetchInbox();

        return () => {

            socket.off("online-users", handleOnlineUsers);
            socket.off("connect", handleConnect);

        };

    }, [fetchInbox]);

    // ================= ONLINE CHECK =================

    const isOnline = (id) => {

        return onlineUsers.includes(String(id));

    };

    // ================= FILTER CHATS =================

    const filteredChats = chats.filter((chat) => {

        return chat.user?.username
            ?.toLowerCase()
            .includes(search.toLowerCase());

    });

    // ================= ONLINE COUNT =================

    const onlineCount = chats.filter((chat) => {

        return chat.user && isOnline(chat.user._id);

    }).length;

    // ================= UI =================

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
                            <p>Your conversations, all in one place</p>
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
                        placeholder="Search conversations..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />

                </div>

                {/* CONVERSATIONS */}

                <div className="inbox-list-heading">

                    <h2>Recent conversations</h2>

                    <span>{filteredChats.length}</span>

                </div>

                {filteredChats.length === 0 ? (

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
                                : "No chats yet"
                            }
                        </h3>

                        <p>
                            {search
                                ? "Try searching with another username."
                                : "Start a conversation and connect with people on ORBIT."
                            }
                        </p>

                    </div>

                ) : (

                    <div className="inbox-chat-list">

                        {filteredChats.map((chat) => {

                            const user = chat.user;

                            if (!user?._id) return null;

                            const online = isOnline(user._id);

                            return (

                                <article
                                    key={user._id}
                                    className="inbox-chat-card"
                                    onClick={() =>
                                        navigate(`/chat/${user._id}`)
                                    }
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
                                                e.currentTarget.src =
                                                    DEFAULT_AVATAR;
                                            }}
                                        />

                                        <span
                                            className={`inbox-status ${
                                                online
                                                    ? "is-online"
                                                    : "is-offline"
                                            }`}
                                        />

                                    </div>

                                    {/* USER DETAILS */}

                                    <div className="inbox-chat-info">

                                        <div className="inbox-user-top">

                                            <h3>
                                                {user.username || "ORBIT User"}
                                            </h3>

                                            {online && (
                                                <span className="inbox-online-label">
                                                    Online
                                                </span>
                                            )}

                                        </div>

                                        <p className="inbox-last-message">
                                            {chat.lastMessage ||
                                                "Start a conversation"}
                                        </p>

                                    </div>

                                    {/* ARROW */}

                                    <div className="inbox-chat-arrow">
                                        <ArrowRight size={17} />
                                    </div>

                                </article>

                            );

                        })}

                    </div>

                )}

                {/* FOOTER */}

                <div className="inbox-footer">

                    <Users size={15} />

                    <span>
                        Stay connected with your ORBIT community
                    </span>

                </div>

            </section>

        </main>

    );

}

export default Inbox;
