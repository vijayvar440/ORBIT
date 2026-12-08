
import { Link, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import axios from "axios";

import {
    House,
    Search,
    SquarePlus,
    CircleUserRound,
    MessageCircle,
    Settings,
    Bell
} from "lucide-react";

import "./Navbar.css";

function Navbar() {
    const navigate = useNavigate();

    const [keyword, setKeyword] = useState("");
    const [users, setUsers] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);

    // LOGOUT
    const logout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("userId");
        navigate("/login");
    };

    // SEARCH USERS
    const searchUser = async (value) => {
        setKeyword(value);

        if (!value.trim()) {
            setUsers([]);
            return;
        }

        try {
            const response = await axios.get(
                `https://orbit-backend-94nx.onrender.com/api/Post/search/${encodeURIComponent(value)}`
            );

            setUsers(response.data.users || []);
        } catch (err) {
            console.log(
                "Search Error:",
                err.response?.data || err.message
            );
            setUsers([]);
        }
    };

    // UNREAD NOTIFICATIONS
    const fetchUnreadNotifications = async () => {
        try {
            const response = await axios.get(
                "https://orbit-backend-94nx.onrender.com/api/notification/unread-count",
                {
                    headers: {
                        Authorization: `Bearer ${localStorage.getItem("token")}`
                    }
                }
            );

            setUnreadCount(response.data.count || 0);
        } catch (err) {
            console.log(
                "Notification Error:",
                err.response?.data || err.message
            );
        }
    };

    useEffect(() => {
        if (localStorage.getItem("token")) {
            fetchUnreadNotifications();
        }
    }, []);

    return (
        <nav className="navbar">

            {/* LOGO */}
            <Link to="/" className="logo">
                <span className="logo-text">Orbit</span>
                <span className="logo-dot">.</span>
            </Link>

            {/* SEARCH */}
            <div className="search">
                <Search size={19} className="search-icon" />

                <input
                    type="text"
                    placeholder="Search people..."
                    value={keyword}
                    onChange={(e) => searchUser(e.target.value)}
                />

                {keyword.trim() !== "" && (
                    <div className="search-result">
                        {users.length > 0 ? (
                            users.map((user) => (
                                <div
                                    key={user._id}
                                    className="search-user"
                                    onClick={() => {
                                        navigate(`/user/${user._id}`);
                                        setKeyword("");
                                        setUsers([]);
                                    }}
                                >
                                    <img
                                        src={
                                            user.profileImage ||
                                            "https://cdn-icons-png.flaticon.com/512/149/149071.png"
                                        }
                                        alt="Profile"
                                    />

                                    <div className="search-user-info">
                                        <h4>{user.username}</h4>
                                        <p>{user.bio || "Orbit member"}</p>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="no-search-results">
                                No users found
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* NAVIGATION */}
            <div className="nav-menu">

                <Link to="/" title="Home">
                    <House size={22} />
                    <span className="nav-label">Home</span>
                </Link>

                <Link to="/create-post" title="Create Post">
                    <SquarePlus size={22} />
                    <span className="nav-label">Create</span>
                </Link>

                <Link to="/messages" title="Messages">
                    <MessageCircle size={22} />
                    <span className="nav-label">Messages</span>
                </Link>

                <Link
                    to="/notifications"
                    className="notification-link"
                    title="Notifications"
                >
                    <Bell size={22} />

                    {unreadCount > 0 && (
                        <span className="notification-badge">
                            {unreadCount > 99 ? "99+" : unreadCount}
                        </span>
                    )}

                    <span className="nav-label">Notifications</span>
                </Link>

                <Link to="/profile" title="Profile">
                    <CircleUserRound size={22} />
                    <span className="nav-label">Profile</span>
                </Link>

                <Link to="/setting" title="Settings">
                    <Settings size={22} />
                    <span className="nav-label">Settings</span>
                </Link>

            </div>
        </nav>
    );
}

export default Navbar;
