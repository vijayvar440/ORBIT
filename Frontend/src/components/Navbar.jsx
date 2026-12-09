
import { NavLink, useNavigate } from "react-router-dom";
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
            console.log("Search Error:", err.response?.data || err.message);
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
            console.log("Notification Error:", err.message);
        }
    };

    useEffect(() => {
        if (localStorage.getItem("token")) {
            fetchUnreadNotifications();
        }
    }, []);

    const navItems = [
        { to: "/", label: "Home", icon: House },
        { to: "/create-post", label: "Create", icon: SquarePlus },
        { to: "/messages", label: "Messages", icon: MessageCircle },
        { to: "/notifications", label: "Notifications", icon: Bell },
        { to: "/profile", label: "Profile", icon: CircleUserRound },
        { to: "/setting", label: "Settings", icon: Settings }
    ];

    return (
        <nav className="navbar">

            {/* BRAND LOGO */}
            <NavLink to="/" className="logo" aria-label="ORBIT Home">
                <span className="logo-text">ORBIT</span>
                <span className="logo-dot"></span>
            </NavLink>

            {/* SEARCH */}
            <div className="search">
                <Search size={19} />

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
                                        alt=""
                                    />

                                    <div>
                                        <h4>{user.username}</h4>
                                        <p>{user.bio || "ORBIT member"}</p>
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
                {navItems.map((item) => {
                    const Icon = item.icon;

                    return (
                        <NavLink
                            key={item.to}
                            to={item.to}
                            end={item.to === "/"}
                            className={({ isActive }) =>
                                isActive ? "active" : ""
                            }
                            aria-label={item.label}
                            title={item.label}
                        >
                            <Icon size={21} />

                            {item.to === "/notifications" &&
                                unreadCount > 0 && (
                                    <span className="notification-badge">
                                        {unreadCount > 99 ? "99+" : unreadCount}
                                    </span>
                                )}

                            <span className="nav-label">
                                {item.label}
                            </span>
                        </NavLink>
                    );
                })}
            </div>
        </nav>
    );
}

export default Navbar;
