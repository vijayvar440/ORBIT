
import { useState, useEffect, useRef } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "./CreatPost.css";

function CreatePost() {
    const navigate = useNavigate();
    const fileInputRef = useRef(null);

    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [mediaType, setMediaType] = useState("image");
    const [visibility, setVisibility] = useState("public");

    const [media, setMedia] = useState(null);
    const [preview, setPreview] = useState(null);
    const [loading, setLoading] = useState(false);

    // Preview URL cleanup
    useEffect(() => {
        return () => {
            if (preview) {
                URL.revokeObjectURL(preview);
            }
        };
    }, [preview]);

    const handleMediaChange = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setMedia(file);
        setPreview(URL.createObjectURL(file));
    };

    const removeMedia = () => {
        setMedia(null);
        setPreview(null);

        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    };

    const handleMediaTypeChange = (e) => {
        removeMedia();
        setMediaType(e.target.value);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!title.trim() && !description.trim() && !media) {
            alert("Please add title, description, or media.");
            return;
        }

        setLoading(true);

        const formData = new FormData();

        formData.append("title", title.trim());
        formData.append("description", description.trim());
        formData.append("mediaType", mediaType);
        formData.append("visibility", visibility);

        if (media) {
            formData.append("media", media);
        }

        try {
            const response = await axios.post(
                "https://orbit-backend-94nx.onrender.com/api/Post/createPost",
                formData,
                {
                    headers: {
                        Authorization: `Bearer ${localStorage.getItem("token")}`
                    }
                }
            );

            console.log("Post Response:", response.data);

            alert("Post Created Successfully ✅");
            navigate("/");

        } catch (err) {
            console.error(
                "Upload error:",
                err.response?.data || err.message
            );

            alert(
                err.response?.data?.message ||
                "Failed to create post ❌"
            );

        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="create-post-container">

            <section className="create-post-card">

                {/* HEADER */}
                <div className="create-post-heading">

                    <div className="create-post-icon">
                        ✦
                    </div>

                    <div>
                        <h1>Create a post</h1>
                        <p>
                            Share your moments with the Orbit community.
                        </p>
                    </div>

                </div>

                <form
                    className="create-post-form"
                    onSubmit={handleSubmit}
                >

                    {/* TITLE */}
                    <div className="form-group">

                        <label htmlFor="post-title">
                            Post title
                        </label>

                        <input
                            id="post-title"
                            type="text"
                            placeholder="Give your post a title"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                        />

                    </div>

                    {/* DESCRIPTION */}
                    <div className="form-group">

                        <label htmlFor="post-description">
                            Description
                        </label>

                        <textarea
                            id="post-description"
                            placeholder="What's on your mind? Share your story..."
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                        />

                    </div>

                    {/* VISIBILITY */}
                    <div className="form-group">

                        <label htmlFor="post-visibility">
                            Post visibility
                        </label>

                        <select
                            id="post-visibility"
                            value={visibility}
                            onChange={(e) => setVisibility(e.target.value)}
                        >
                            <option value="public">
                                Public
                            </option>

                            <option value="private">
                                Private
                            </option>
                        </select>

                        <small className="visibility-info">
                            {visibility === "public"
                                ? "Anyone can see this post."
                                : "Only you can see this post."}
                        </small>

                    </div>

                    {/* MEDIA TYPE */}
                    <div className="form-group">

                        <label htmlFor="media-type">
                            Media type
                        </label>

                        <select
                            id="media-type"
                            value={mediaType}
                            onChange={handleMediaTypeChange}
                        >
                            <option value="image">Image</option>
                            <option value="video">Video</option>
                            <option value="audio">Audio</option>
                        </select>

                    </div>

                    {/* MEDIA UPLOAD */}
                    <div className="form-group">

                        <label>
                            Attach media
                        </label>

                        <label
                            htmlFor="post-media"
                            className="upload-box"
                        >

                            <span className="upload-icon">
                                ↑
                            </span>

                            <span className="upload-content">

                                <strong>
                                    {media
                                        ? "Change media"
                                        : "Click to upload media"}
                                </strong>

                                <small>
                                    {media
                                        ? media.name
                                        : `Choose an ${mediaType} from your device`}
                                </small>

                            </span>

                        </label>

                        <input
                            ref={fileInputRef}
                            id="post-media"
                            className="hidden-file-input"
                            type="file"
                            accept={
                                mediaType === "image"
                                    ? "image/*"
                                    : mediaType === "video"
                                    ? "video/*"
                                    : "audio/*"
                            }
                            onChange={handleMediaChange}
                        />

                    </div>

                    {/* PREVIEW */}
                    {preview && (

                        <div className="media-preview">

                            <div className="preview-header">

                                <span>Media preview</span>

                                <button
                                    type="button"
                                    onClick={removeMedia}
                                >
                                    Remove
                                </button>

                            </div>

                            {mediaType === "image" && (
                                <img
                                    src={preview}
                                    alt="Selected media preview"
                                />
                            )}

                            {mediaType === "video" && (
                                <video
                                    src={preview}
                                    controls
                                />
                            )}

                            {mediaType === "audio" && (
                                <audio
                                    src={preview}
                                    controls
                                />
                            )}

                        </div>

                    )}

                    {/* PUBLISH */}
                    <button
                        type="submit"
                        className="create-post-btn"
                        disabled={loading}
                    >
                        {loading
                            ? "Publishing..."
                            : "Publish Post →"}
                    </button>

                    <p className="form-footer">
                        Your post will be shared with the Orbit community.
                    </p>

                </form>

            </section>

        </main>
    );
}

export default CreatePost;
