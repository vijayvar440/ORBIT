
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
    Heart,
    MessageCircle,
    MoreHorizontal,
    Pencil,
    Trash2,
    Send,
    Users,
    Plus,
    Sparkles
} from "lucide-react";
import "./Home.css";

const API = "https://orbit-backend-94nx.onrender.com";

function Home() {
    const [posts, setPosts] = useState([]);
    const [comments, setComments] = useState({});
    const [showMore, setShowMore] = useState({});
    const [following, setFollowing] = useState([]);
    const [loggedUserId, setLoggedUserId] = useState("");
    const [loadingUser, setLoadingUser] = useState("");
    const [hasFollowedFirstUser, setHasFollowedFirstUser] = useState(false);
    const [hasCreatedFirstPost, setHasCreatedFirstPost] = useState(false);
    const [loadingPosts, setLoadingPosts] = useState(true);
    const [openMenuPostId, setOpenMenuPostId] = useState(null);

    const navigate = useNavigate();
    const userId = localStorage.getItem("userId");

    const authConfig = {
        headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`
        }
    };

    const fetchPosts = async () => {
        try {
            const response = await axios.get(
                `${API}/api/post/all-posts`,
                authConfig
            );

            setPosts(response.data.posts || []);
            setFollowing(response.data.following || []);
            setLoggedUserId(response.data.loggedUserId || "");
            setHasFollowedFirstUser(
                response.data.hasFollowedFirstUser || false
            );
            setHasCreatedFirstPost(
                response.data.hasCreatedFirstPost || false
            );
        } catch (err) {
            console.log(
                "Fetch Posts Error:",
                err.response?.data || err.message
            );
        } finally {
            setLoadingPosts(false);
        }
    };

    useEffect(() => {
        fetchPosts();
    }, []);

    const getMediaUrl = (media) => {
        if (!media) return "";
        if (media.startsWith("http")) return media;
        return `${API}${media.startsWith("/") ? "" : "/"}${media}`;
    };

    const handleLike = async (postId) => {
        try {
            await axios.put(
                `${API}/api/post/like/${postId}`,
                {},
                authConfig
            );
            fetchPosts();
        } catch (err) {
            console.log(
                "Like Error:",
                err.response?.data || err.message
            );
        }
    };

    const handleDelete = async (postId) => {
        const confirmed = window.confirm(
            "Are you sure you want to delete this post?"
        );

        if (!confirmed) return;

        try {
            await axios.delete(
                `${API}/api/post/delete/${postId}`,
                authConfig
            );

            setOpenMenuPostId(null);
            fetchPosts();
        } catch (err) {
            console.log(
                "Delete Error:",
                err.response?.data || err.message
            );
        }
    };

    const handleComment = async (postId) => {
        const text = comments[postId];

        if (!text?.trim()) return;

        try {
            await axios.post(
                `${API}/api/post/comment/${postId}`,
                { text: text.trim() },
                authConfig
            );

            setComments((prev) => ({
                ...prev,
                [postId]: ""
            }));

            fetchPosts();
        } catch (err) {
            console.log(
                "Comment Error:",
                err.response?.data || err.message
            );
        }
    };

    const handleFollow = async (targetUserId) => {
        try {
            setLoadingUser(targetUserId);

            await axios.put(
                `${API}/api/post/follow/${targetUserId}`,
                {},
                authConfig
            );

            await fetchPosts();
        } catch (err) {
            console.log(
                "Follow Error:",
                err.response?.data || err.message
            );
        } finally {
            setLoadingUser("");
        }
    };

    const handleShare = async (post) => {
        const postUrl = `${window.location.origin}/post/${post._id}`;

        try {
            if (navigator.share) {
                await navigator.share({
                    title: post.title || "ORBIT Post",
                    text: post.description || "Check out this post on ORBIT",
                    url: postUrl
                });
            } else {
                await navigator.clipboard.writeText(postUrl);
                alert("Post link copied!");
            }
        } catch (err) {
            if (err.name !== "AbortError") {
                console.log("Share Error:", err);
            }
        }
    };

    const hasOwnPost = posts.some(
        (post) =>
            String(post.uploadedBy?._id) ===
            String(loggedUserId || userId)
    );

    const showWelcomeCard =
        !hasFollowedFirstUser &&
        !hasCreatedFirstPost &&
        following.length === 0 &&
        !hasOwnPost;

    return (
        <main className="home-container">
            <div className="feed">

                {showWelcomeCard && !loadingPosts && (
                    <section className="welcome-card">
                        <div className="welcome-icon">
                            <Sparkles size={25} />
                        </div>

                        <h1>Welcome to ORBIT</h1>
                        <p>
                            Your space to connect, share moments
                            and discover people.
                        </p>

                        <div className="welcome-actions">
                            <button
                                onClick={() => navigate("/create-post")}
                            >
                                <Plus size={17} />
                                Create your first post
                            </button>

                            <button
                                onClick={() => navigate("/users")}
                            >
                                <Users size={17} />
                                Discover people
                            </button>
                        </div>
                    </section>
                )}

                {loadingPosts && (
                    <div className="feed-status">
                        <div className="feed-loader" />
                        <p>Loading your feed...</p>
                    </div>
                )}

                {!loadingPosts && posts.length === 0 && !showWelcomeCard && (
                    <div className="feed-status empty-feed">
                        <Sparkles size={30} />
                        <h3>Your feed is quiet</h3>
                        <p>Follow people or create a post to get started.</p>
                        <button onClick={() => navigate("/create-post")}>
                            <Plus size={17} />
                            Create post
                        </button>
                    </div>
                )}

                {posts.map((post) => {
                    const isOwnPost =
                        String(post.uploadedBy?._id) ===
                        String(loggedUserId || userId);

                    const isFollowing = following.some(
                        (id) =>
                            String(id) ===
                            String(post.uploadedBy?._id)
                    );

                    return (
                        <article className="post" key={post._id}>

                            {/* POST HEADER */}
                            <div className="post-header">
                                <div
                                    className="user"
                                    onClick={() =>
                                        navigate(`/user/${post.uploadedBy?._id}`)
                                    }
                                >
                                    {post.uploadedBy?.profileImage ? (
                                        <img
                                            src={post.uploadedBy.profileImage}
                                            alt="Profile"
                                            className="profile"
                                        />
                                    ) : (
                                        <div className="profile profile-fallback">
                                            {post.uploadedBy?.username
                                                ?.charAt(0)
                                                .toUpperCase() || "U"}
                                        </div>
                                    )}

                                    <div className="user-details">
                                        <h3>
                                            {post.uploadedBy?.username || "ORBIT User"}
                                        </h3>
                                        <span>
                                            {new Date(post.createdAt).toLocaleDateString(
                                                "en-IN",
                                                {
                                                    day: "numeric",
                                                    month: "short",
                                                    year: "numeric"
                                                }
                                            )}
                                        </span>
                                    </div>
                                </div>

                                <div className="post-header-right">
                                    {!isOwnPost && (
                                        <button
                                            className={`follow-btn ${
                                                isFollowing ? "following-btn" : ""
                                            }`}
                                            disabled={
                                                loadingUser === post.uploadedBy?._id
                                            }
                                            onClick={() =>
                                                handleFollow(post.uploadedBy?._id)
                                            }
                                        >
                                            {loadingUser === post.uploadedBy?._id
                                                ? "..."
                                                : isFollowing
                                                ? "Following"
                                                : "Follow"}
                                        </button>
                                    )}

                                    {isOwnPost && (
                                        <div className="post-menu-wrapper">
                                            <button
                                                className="more-btn"
                                                aria-label="Post options"
                                                onClick={() =>
                                                    setOpenMenuPostId(
                                                        openMenuPostId === post._id
                                                            ? null
                                                            : post._id
                                                    )
                                                }
                                            >
                                                <MoreHorizontal size={21} />
                                            </button>

                                            {openMenuPostId === post._id && (
                                                <div className="post-menu">
                                                    <button
                                                        onClick={() => {
                                                            setOpenMenuPostId(null);
                                                            navigate(
                                                                `/edit-post/${post._id}`
                                                            );
                                                        }}
                                                    >
                                                        <Pencil size={15} />
                                                        Edit post
                                                    </button>

                                                    <button
                                                        className="delete-menu-item"
                                                        onClick={() =>
                                                            handleDelete(post._id)
                                                        }
                                                    >
                                                        <Trash2 size={15} />
                                                        Delete post
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* POST TEXT */}
                            {post.title && (
                                <h2 className="post-title">{post.title}</h2>
                            )}

                            {post.description && (
                                <p className="post-description">
                                    {post.description}
                                </p>
                            )}

                            {/* POST IMAGE */}
                            {post.mediaType === "image" && post.media && (
                                <div className="post-media-wrapper">
                                    <img
                                        src={getMediaUrl(post.media)}
                                        alt={post.title || "Post media"}
                                        className="post-image"
                                        onError={(e) => {
                                            e.currentTarget.style.display = "none";
                                        }}
                                        onDoubleClick={() => handleLike(post._id)}
                                    />
                                </div>
                            )}

                            {/* POST VIDEO */}
                            {post.mediaType === "video" && post.media && (
                                <div className="post-media-wrapper">
                                    <video
                                        controls
                                        className="post-video"
                                        onDoubleClick={() => handleLike(post._id)}
                                    >
                                        <source
                                            src={getMediaUrl(post.media)}
                                            type="video/mp4"
                                        />
                                        Your browser does not support video.
                                    </video>
                                </div>
                            )}

                            {/* POST AUDIO */}
                            {post.mediaType === "audio" && post.media && (
                                <div className="post-audio-wrapper">
                                    <audio controls className="post-audio">
                                        <source
                                            src={getMediaUrl(post.media)}
                                            type="audio/mpeg"
                                        />
                                    </audio>
                                </div>
                            )}

                            {/* POST ACTIONS */}
                            <div className="post-actions">
                                <div className="post-action-group">
                                    <button
                                        className="post-action like-action"
                                        onClick={() => handleLike(post._id)}
                                    >
                                        <Heart size={19} />
                                        <span>{post.likes?.length || 0}</span>
                                    </button>

                                    <button
                                        className="post-action"
                                        onClick={() =>
                                            navigate(`/post/${post._id}`)
                                        }
                                    >
                                        <MessageCircle size={19} />
                                        <span>{post.comments?.length || 0}</span>
                                    </button>

                                    <button
                                        className="post-action share-action"
                                        onClick={() => handleShare(post)}
                                    >
                                        <Send size={18} />
                                        <span>Share</span>
                                    </button>
                                </div>

                                <button
                                    className="view-post-btn"
                                    onClick={() => navigate(`/post/${post._id}`)}
                                >
                                    View post
                                </button>
                            </div>

                            {/* COMMENTS */}
                            {post.comments?.length > 0 && (
                                <div className="comments">
                                    {(showMore[post._id]
                                        ? post.comments
                                        : post.comments.slice(0, 1)
                                    ).map((comment, index) => (
                                        <div
                                            key={comment._id || index}
                                            className="comment-box"
                                        >
                                            {comment.text}
                                        </div>
                                    ))}

                                    {post.comments.length > 1 && (
                                        <button
                                            className="show-more-btn"
                                            onClick={() =>
                                                setShowMore((prev) => ({
                                                    ...prev,
                                                    [post._id]: !prev[post._id]
                                                }))
                                            }
                                        >
                                            {showMore[post._id]
                                                ? "Show less"
                                                : `View all ${post.comments.length} comments`}
                                        </button>
                                    )}
                                </div>
                            )}

                            {/* COMMENT INPUT */}
                            <form
                                className="comment-input-area"
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    handleComment(post._id);
                                }}
                            >
                                <input
                                    type="text"
                                    placeholder="Write a comment..."
                                    value={comments[post._id] || ""}
                                    onChange={(e) =>
                                        setComments((prev) => ({
                                            ...prev,
                                            [post._id]: e.target.value
                                        }))
                                    }
                                />

                                <button
                                    type="submit"
                                    disabled={!comments[post._id]?.trim()}
                                    aria-label="Post comment"
                                >
                                    <Send size={17} />
                                </button>
                            </form>
                        </article>
                    );
                })}
            </div>
        </main>
    );
}

export default Home;
