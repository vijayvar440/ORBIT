
const postModel = require("../model/post.model");
const userModel = require("../model/user.model");
const notificationModel = require("../model/notification.model");
const { uploadToCloudinary } = require("../middlewares/upload.middlewares");

// Check whether a user can view a post
function canViewPost(post, loggedUserId) {
    const owner = post.uploadedBy;

    if (!owner) return false;

    const ownerId = owner._id.toString();
    const viewerId = loggedUserId?.toString();

    // Owner can always view their own posts
    if (viewerId && ownerId === viewerId) {
        return true;
    }

    // Private post: only owner can view
    if (post.visibility === "private") {
        return false;
    }

    // Public account: public posts are visible to everyone
    if (!owner.isPrivate) {
        return true;
    }

    // Private account: only approved followers can view public posts
    if (!viewerId) {
        return false;
    }

    return Boolean(
        owner.followers?.some(
            id => id.toString() === viewerId
        )
    );
}

// CREATE POST
async function creatPost(req, res) {
    try {
        const { title, description, mediaType, visibility } = req.body;
        const userId = req.user.id;

        const postVisibility = visibility || "public";

        if (!["public", "private"].includes(postVisibility)) {
            return res.status(400).json({
                message: "Invalid post visibility"
            });
        }

        let media = "";

        if (req.file) {
            const cloudinaryResult = await uploadToCloudinary(
                req.file.buffer,
                req.file.mimetype,
                req.file.originalname
            );

            media = cloudinaryResult.secure_url;
        }

        const post = await postModel.create({
            title,
            description,
            media,
            mediaType: mediaType || "image",
            visibility: postVisibility,
            uploadedBy: userId
        });

        await userModel.findByIdAndUpdate(userId, {
            hasCreatedFirstPost: true
        });

        return res.status(201).json({
            message: "Post Created Successfully",
            post
        });

    } catch (err) {
        console.log(err);
        return res.status(500).json({
            message: err.message
        });
    }
}

// GET MY POSTS
async function getPost(req, res) {
    try {
        const userId = req.user.id;

        const posts = await postModel.find({
            uploadedBy: userId
        }).sort({ createdAt: -1 });

        return res.status(200).json({
            message: "My Posts Fetched Successfully",
            totalPosts: posts.length,
            posts
        });

    } catch (err) {
        return res.status(500).json({
            message: err.message
        });
    }
}

// GET ALL VISIBLE POSTS
async function getAllPost(req, res) {
    try {
        const loggedUserId = req.user.id;

        const loggedUser = await userModel.findById(loggedUserId);

        if (!loggedUser) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        const posts = await postModel
            .find()
            .populate(
                "uploadedBy",
                "username profileImage isPrivate followers"
            )
            .sort({ createdAt: -1 });

        const visiblePosts = posts.filter(post =>
            canViewPost(post, loggedUserId)
        );

        return res.status(200).json({
            message: "Posts fetched successfully",
            totalPosts: visiblePosts.length,
            posts: visiblePosts,
            following: loggedUser.following,
            loggedUserId,
            hasFollowedFirstUser: loggedUser.hasFollowedFirstUser,
            hasCreatedFirstPost: loggedUser.hasCreatedFirstPost
        });

    } catch (err) {
        console.log(err);
        return res.status(500).json({
            message: err.message
        });
    }
}

// LIKE / UNLIKE POST
async function likePost(req, res) {
    try {
        const userId = req.user.id;
        const postId = req.params.id;

        const post = await postModel
            .findById(postId)
            .populate(
                "uploadedBy",
                "username profileImage isPrivate followers"
            );

        if (!post) {
            return res.status(404).json({
                message: "Post not found"
            });
        }

        if (!canViewPost(post, userId)) {
            return res.status(403).json({
                message: "You cannot access this post"
            });
        }

        const alreadyLiked = post.likes.some(
            id => id.toString() === userId.toString()
        );

        if (alreadyLiked) {
            post.likes = post.likes.filter(
                id => id.toString() !== userId.toString()
            );
        } else {
            post.likes.push(userId);
        }

        await post.save();

        return res.status(200).json({
            message: alreadyLiked ? "Post Unliked" : "Post Liked",
            likes: post.likes.length
        });

    } catch (err) {
        console.log(err);
        return res.status(500).json({
            message: err.message
        });
    }
}

// DELETE POST
async function deletPost(req, res) {
    try {
        const postId = req.params.id;
        const userId = req.user.id;

        const post = await postModel.findById(postId);

        if (!post) {
            return res.status(404).json({
                message: "Post Not Found"
            });
        }

        if (post.uploadedBy.toString() !== userId.toString()) {
            return res.status(403).json({
                message: "You can delete only your own post"
            });
        }

        await postModel.findByIdAndDelete(postId);

        return res.status(200).json({
            message: "Post Deleted Successfully"
        });

    } catch (err) {
        console.log(err);
        return res.status(500).json({
            message: err.message
        });
    }
}

// ADD COMMENT
async function addComment(req, res) {
    try {
        const postId = req.params.id;
        const userId = req.user.id;
        const { text } = req.body;

        const post = await postModel
            .findById(postId)
            .populate(
                "uploadedBy",
                "username profileImage isPrivate followers"
            );

        if (!post) {
            return res.status(404).json({
                message: "Post Not Found"
            });
        }

        if (!canViewPost(post, userId)) {
            return res.status(403).json({
                message: "You cannot access this post"
            });
        }

        if (!text || !text.trim()) {
            return res.status(400).json({
                message: "Comment cannot be empty"
            });
        }

        post.comments.push({
            user: userId,
            text: text.trim()
        });

        await post.save();

        if (String(post.uploadedBy._id) !== String(userId)) {
            await notificationModel.create({
                receiver: post.uploadedBy._id,
                sender: userId,
                type: "comment",
                message: "commented on your post",
                post: postId
            });
        }

        return res.status(200).json({
            message: "Comment Added Successfully",
            comments: post.comments
        });

    } catch (err) {
        console.log(err);
        return res.status(500).json({
            message: err.message
        });
    }
}

// UPDATE POST
async function updatePost(req, res) {
    try {
        const postId = req.params.id;
        const userId = req.user.id;

        const { title, description, visibility } = req.body;

        const post = await postModel.findById(postId);

        if (!post) {
            return res.status(404).json({
                message: "Post not found"
            });
        }

        if (post.uploadedBy.toString() !== userId.toString()) {
            return res.status(403).json({
                message: "You can update only your own post"
            });
        }

        if (
            visibility !== undefined &&
            !["public", "private"].includes(visibility)
        ) {
            return res.status(400).json({
                message: "Invalid post visibility"
            });
        }

        if (title !== undefined) {
            post.title = title;
        }

        if (description !== undefined) {
            post.description = description;
        }

        if (visibility !== undefined) {
            post.visibility = visibility;
        }

        if (req.file) {
            const cloudinaryResult = await uploadToCloudinary(
                req.file.buffer,
                req.file.mimetype,
                req.file.originalname
            );

            post.media = cloudinaryResult.secure_url;
        }

        await post.save();

        return res.status(200).json({
            message: "Post update successful",
            post
        });

    } catch (err) {
        console.log(err);
        return res.status(500).json({
            message: err.message
        });
    }
}

// GET SINGLE POST
async function getSinglePost(req, res) {
    try {
        const postId = req.params.postId;
        const loggedUserId = req.user?.id;

        const post = await postModel
            .findById(postId)
            .populate(
                "uploadedBy",
                "username profileImage isPrivate followers"
            )
            .populate(
                "comments.user",
                "username profileImage"
            );

        if (!post) {
            return res.status(404).json({
                message: "Post not found"
            });
        }

        if (!canViewPost(post, loggedUserId)) {
            return res.status(403).json({
                message: "You cannot access this post"
            });
        }

        return res.status(200).json({
            message: "Post fetched successfully",
            post
        });

    } catch (err) {
        console.log(err);
        return res.status(500).json({
            message: err.message
        });
    }
}

module.exports = {
    creatPost,
    getPost,
    getAllPost,
    likePost,
    deletPost,
    addComment,
    updatePost,
    getSinglePost
};
